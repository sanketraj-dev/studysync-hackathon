/**
 * Full Client-Side Browser Engine for StudySync on GitHub Pages (no Python server required).
 * - Uploads ANY real text-based PDF using Mozilla pdf.js (browserPdf.js)
 * - Generates real grounded summaries, key terms, full quizzes & focused re-quizzes (browserNlp.js)
 * - Keeps the instant pre-extracted Computer Networks sample chapter (demoSampleData.js)
 * - Scores deterministically, tracks mastery deltas & generates exact-minute study plans in localStorage
 */

import { generateLocalQuiz, generateLocalSummary } from './browserNlp';
import { validateAndExtractPdfInBrowser } from './browserPdf';
import { DEMO_QUESTION_BANK, DEMO_SAMPLE_DOC, DEMO_SUMMARY_DATA } from './demoSampleData';

const STORAGE_KEY = 'studysync_static_demo_v2';

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return { documents: {}, summaries: {}, quizzes: {}, attempts: {} };
}

function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // If localStorage is full, prune extracted_text from oldest non-sample docs or ignore gracefully
    try {
      const compact = { ...store, documents: { ...store.documents } };
      for (const [id, doc] of Object.entries(compact.documents)) {
        if (doc.extracted_text && doc.extracted_text.length > 18000) {
          compact.documents[id] = { ...doc, extracted_text: doc.extracted_text.slice(0, 18000) };
        }
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore quota errors
    }
  }
}

function classifyAccuracy(accuracy) {
  if (accuracy < 60) return 'needs_focus';
  if (accuracy < 80) return 'review';
  return 'strong';
}

function toPublicQuiz(quiz) {
  return {
    id: quiz.id,
    document_id: quiz.document_id,
    title: quiz.title,
    quiz_type: quiz.quiz_type,
    target_topics: quiz.target_topics,
    question_count: quiz.questions.length,
    engine_mode: 'local',
    model_name: quiz.model_name || 'StudySync Browser Engine (PDF.js)',
    fallback_note: null,
    questions: quiz.questions.map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
      topic: q.topic,
      difficulty: q.difficulty || 'medium',
    })),
    created_at: quiz.created_at,
  };
}

function stripDocForApi(store, doc) {
  const { extracted_text: _omit, ...publicDoc } = doc;
  return { ...publicDoc, ...computeDocStats(store, doc.id) };
}

function computeDocStats(store, docId) {
  const quizzes = Object.values(store.quizzes).filter((q) => q.document_id === docId);
  const attempts = Object.values(store.attempts)
    .filter((a) => a.document_id === docId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  return {
    has_summary: Boolean(store.summaries[docId]),
    quiz_count: quizzes.length,
    attempt_count: attempts.length,
    latest_percentage: attempts.length ? attempts[attempts.length - 1].percentage : null,
  };
}

function computeProgress(store, docId) {
  const attempts = Object.values(store.attempts)
    .filter((a) => a.document_id === docId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  if (attempts.length === 0) {
    return {
      document_id: docId,
      total_attempts: 0,
      average_percentage: 0,
      best_percentage: 0,
      latest_percentage: null,
      improvement_delta: null,
      attempts: [],
      topic_mastery: [],
      recommended_focus_topics: [],
    };
  }

  const pcts = attempts.map((a) => Number(a.percentage));
  const avg = Math.round((pcts.reduce((s, v) => s + v, 0) / pcts.length) * 10) / 10;
  const best = Math.round(Math.max(...pcts) * 10) / 10;
  const latest = Math.round(pcts[pcts.length - 1] * 10) / 10;
  const improvement = pcts.length >= 2 ? Math.round((pcts[pcts.length - 1] - pcts[0]) * 10) / 10 : null;

  const topicHistory = {};
  const summaries = attempts.map((att) => {
    const quiz = store.quizzes[att.quiz_id];
    for (const tb of att.topic_breakdown || []) {
      if (!topicHistory[tb.topic]) topicHistory[tb.topic] = [];
      topicHistory[tb.topic].push(Number(tb.accuracy));
    }
    return {
      attempt_id: att.attempt_id,
      quiz_id: att.quiz_id,
      quiz_title: quiz?.title || 'Quiz',
      quiz_type: quiz?.quiz_type || 'full',
      score: att.score,
      total: att.total,
      percentage: att.percentage,
      weak_topic_names: (att.weak_topics || []).map((w) => w.topic),
      created_at: att.created_at,
    };
  });

  const topicMastery = Object.entries(topicHistory)
    .map(([topic, accs]) => {
      const first = Math.round(accs[0] * 10) / 10;
      const last = Math.round(accs[accs.length - 1] * 10) / 10;
      const delta = Math.round((last - first) * 10) / 10;
      return {
        topic,
        first_accuracy: first,
        latest_accuracy: last,
        delta,
        attempts_seen: accs.length,
        status: classifyAccuracy(last),
      };
    })
    .sort((a, b) => a.latest_accuracy - b.latest_accuracy || a.topic.localeCompare(b.topic));

  return {
    document_id: docId,
    total_attempts: attempts.length,
    average_percentage: avg,
    best_percentage: best,
    latest_percentage: latest,
    improvement_delta: improvement,
    attempts: summaries.reverse(),
    topic_mastery: topicMastery,
    recommended_focus_topics: topicMastery
      .filter((t) => t.status === 'needs_focus' || t.status === 'review')
      .map((t) => t.topic),
  };
}

function makeError(message, status = 400, code = undefined) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function pickSampleQuestionsRoundRobin(numQuestions, targetTopics, excludePrompts) {
  const exclude = new Set((excludePrompts || []).map((p) => p.trim().toLowerCase()));
  const topics =
    targetTopics && targetTopics.length > 0
      ? [...new Set(targetTopics.map((t) => t.trim()).filter(Boolean))]
      : DEMO_SAMPLE_DOC.topics_detected;

  const queues = topics
    .map((topic) => {
      const matches = DEMO_QUESTION_BANK.filter(
        (q) => q.topic.toLowerCase() === topic.toLowerCase(),
      );
      const fresh = matches.filter((q) => !exclude.has(q.question.trim().toLowerCase()));
      const seen = matches.filter((q) => exclude.has(q.question.trim().toLowerCase()));
      return [...fresh, ...seen];
    })
    .filter((q) => q.length > 0);

  const ordered = [];
  const maxLen = queues.reduce((m, q) => Math.max(m, q.length), 0);
  for (let r = 0; r < maxLen; r++) {
    for (const q of queues) {
      if (r < q.length) ordered.push(q[r]);
    }
  }
  return ordered.slice(0, numQuestions).map((q) => ({ ...q, id: uid('q') }));
}

function formatIsoDate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const demoApi = {
  getHealth: async () => ({
    status: 'ok',
    service: 'StudySync Browser Engine (PDF.js)',
    ai_mode: 'browser',
    gemini_model: null,
    max_upload_mb: 15,
    min_extracted_chars: 200,
    samples_available: ['computer-networks', 'scanned-demo'],
  }),

  listDocuments: async () => {
    const store = loadStore();
    return Object.values(store.documents)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((doc) => ({
        id: doc.id,
        filename: doc.filename,
        title: doc.title,
        file_size: doc.file_size,
        page_count: doc.page_count,
        word_count: doc.word_count,
        char_count: doc.char_count,
        is_sample: doc.is_sample,
        created_at: doc.created_at,
        ...computeDocStats(store, doc.id),
      }));
  },

  getDocument: async (docId) => {
    const store = loadStore();
    const doc = store.documents[docId];
    if (!doc) throw makeError('Document not found.', 404);
    return stripDocForApi(store, doc);
  },

  uploadPdf: async (file) => {
    const extracted = await validateAndExtractPdfInBrowser(file);
    const store = loadStore();
    const docId = uid('doc');
    const record = {
      id: docId,
      ...extracted,
      created_at: nowIso(),
    };
    store.documents[docId] = record;
    saveStore(store);
    return stripDocForApi(store, record);
  },

  loadSample: async (sampleId) => {
    if (sampleId === 'scanned-demo') {
      throw makeError(
        'This looks like a scanned or image-only PDF (no selectable text was found). StudySync MVP currently supports text-based PDFs. OCR for scanned notes is planned as a future enhancement.',
        422,
        'SCANNED_PDF',
      );
    }
    if (sampleId !== 'computer-networks') {
      throw makeError(`Unknown sample document '${sampleId}'.`, 404);
    }
    const store = loadStore();
    const docId = uid('doc');
    const record = {
      id: docId,
      ...DEMO_SAMPLE_DOC,
      created_at: nowIso(),
    };
    store.documents[docId] = record;
    saveStore(store);
    return stripDocForApi(store, record);
  },

  deleteDocument: async (docId) => {
    const store = loadStore();
    if (!store.documents[docId]) throw makeError('Document not found.', 404);
    delete store.documents[docId];
    delete store.summaries[docId];
    for (const [qid, q] of Object.entries(store.quizzes)) {
      if (q.document_id === docId) delete store.quizzes[qid];
    }
    for (const [aid, a] of Object.entries(store.attempts)) {
      if (a.document_id === docId) delete store.attempts[aid];
    }
    saveStore(store);
    return { deleted: true, document_id: docId };
  },

  generateSummary: async (docId, forceRegenerate = false) => {
    const store = loadStore();
    const doc = store.documents[docId];
    if (!doc) throw makeError('Document not found.', 404);
    if (!forceRegenerate && store.summaries[docId]) {
      return store.summaries[docId];
    }

    const summaryCore =
      doc.is_sample && !doc.extracted_text
        ? DEMO_SUMMARY_DATA
        : generateLocalSummary(doc.title, doc.extracted_text, doc.topics_detected || doc.headings);

    const summary = {
      document_id: docId,
      ...summaryCore,
      engine_mode: 'local',
      model_name: doc.is_sample
        ? 'StudySync Pre-Extracted Demo (PyMuPDF)'
        : 'StudySync Browser Grounded Engine (PDF.js)',
      fallback_note: null,
      disclaimer:
        'Summary generated locally in your browser from the uploaded PDF. Always verify critical academic facts against your source notes.',
      created_at: nowIso(),
    };
    store.summaries[docId] = summary;
    saveStore(store);
    return summary;
  },

  getSummary: async (docId) => {
    const store = loadStore();
    if (!store.documents[docId]) throw makeError('Document not found.', 404);
    if (!store.summaries[docId]) throw makeError('Summary not generated yet.', 404);
    return store.summaries[docId];
  },

  generateQuiz: async (docId, { numQuestions = 8, forceRegenerate = false } = {}) => {
    const store = loadStore();
    const doc = store.documents[docId];
    if (!doc) throw makeError('Document not found.', 404);

    const existingFull = Object.values(store.quizzes)
      .filter((q) => q.document_id === docId && q.quiz_type === 'full')
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    if (!forceRegenerate && existingFull.length > 0 && existingFull[0].questions.length === numQuestions) {
      return toPublicQuiz(existingFull[0]);
    }

    const prevPrompts = forceRegenerate
      ? Object.values(store.quizzes)
          .filter((q) => q.document_id === docId)
          .flatMap((q) => q.questions.map((item) => item.question))
      : [];

    const questions =
      doc.is_sample && !doc.extracted_text
        ? pickSampleQuestionsRoundRobin(numQuestions, doc.topics_detected, prevPrompts)
        : generateLocalQuiz(
            doc.title,
            doc.extracted_text,
            doc.topics_detected || doc.headings,
            numQuestions,
            null,
            prevPrompts,
            forceRegenerate ? uid('s') : '',
          );

    if (!questions.length) {
      throw makeError(
        'Could not generate valid quiz questions from this document’s extracted text. Try a longer chapter with clear definitions or sections.',
        422,
      );
    }

    const num = existingFull.length + 1;
    const quiz = {
      id: uid('quiz'),
      document_id: docId,
      title: num > 1 ? `${doc.title} — Practice Quiz #${num}` : `${doc.title} — Practice Quiz`,
      quiz_type: 'full',
      target_topics: [...new Set(questions.map((q) => q.topic))],
      model_name: 'StudySync Browser Grounded Engine (PDF.js)',
      questions,
      created_at: nowIso(),
    };
    store.quizzes[quiz.id] = quiz;
    saveStore(store);
    return toPublicQuiz(quiz);
  },

  generateFocusedQuiz: async (docId, { topics = null, numQuestions = 6, attemptId = null } = {}) => {
    const store = loadStore();
    const doc = store.documents[docId];
    if (!doc) throw makeError('Document not found.', 404);

    let targetTopics = (topics || []).map((t) => t.trim()).filter(Boolean);
    if (targetTopics.length === 0 && attemptId && store.attempts[attemptId]) {
      targetTopics = (store.attempts[attemptId].weak_topics || []).map((w) => w.topic);
    }
    if (targetTopics.length === 0) {
      const progress = computeProgress(store, docId);
      targetTopics = progress.recommended_focus_topics || [];
    }
    if (targetTopics.length === 0) {
      throw makeError(
        'No weak topics detected yet. Complete a practice quiz first or select specific topics to focus on.',
        400,
      );
    }

    const prevPrompts = Object.values(store.quizzes)
      .filter((q) => q.document_id === docId)
      .flatMap((q) => q.questions.map((item) => item.question));

    const questions =
      doc.is_sample && !doc.extracted_text
        ? pickSampleQuestionsRoundRobin(numQuestions, targetTopics, prevPrompts)
        : generateLocalQuiz(
            doc.title,
            doc.extracted_text,
            doc.topics_detected || doc.headings,
            numQuestions,
            targetTopics,
            prevPrompts,
            uid('f'),
          );

    if (!questions.length) {
      throw makeError('Could not generate focused questions for the selected topics.', 422);
    }

    const label =
      targetTopics.slice(0, 2).join(', ') +
      (targetTopics.length > 2 ? ` +${targetTopics.length - 2} more` : '');

    const quiz = {
      id: uid('quiz'),
      document_id: docId,
      title: `Focused Re-Quiz: ${label}`,
      quiz_type: 'focused',
      target_topics: targetTopics,
      model_name: 'StudySync Browser Grounded Engine (PDF.js)',
      questions,
      created_at: nowIso(),
    };
    store.quizzes[quiz.id] = quiz;
    saveStore(store);
    return toPublicQuiz(quiz);
  },

  listQuizzes: async (docId) => {
    const store = loadStore();
    if (!store.documents[docId]) throw makeError('Document not found.', 404);
    return Object.values(store.quizzes)
      .filter((q) => q.document_id === docId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((q) => {
        const atts = Object.values(store.attempts).filter((a) => a.quiz_id === q.id);
        return {
          id: q.id,
          document_id: q.document_id,
          title: q.title,
          quiz_type: q.quiz_type,
          target_topics: q.target_topics,
          question_count: q.questions.length,
          engine_mode: 'local',
          attempt_count: atts.length,
          best_percentage: atts.length ? Math.max(...atts.map((a) => a.percentage)) : null,
          created_at: q.created_at,
        };
      });
  },

  getQuiz: async (quizId) => {
    const store = loadStore();
    const quiz = store.quizzes[quizId];
    if (!quiz) throw makeError('Quiz not found.', 404);
    return toPublicQuiz(quiz);
  },

  submitQuiz: async (quizId, answers) => {
    const store = loadStore();
    const quiz = store.quizzes[quizId];
    if (!quiz) throw makeError('Quiz not found.', 404);

    for (const [qid, val] of Object.entries(answers || {})) {
      if (!Number.isInteger(val) || val < 0 || val > 3) {
        throw makeError(`Answer index for '${qid}' must be between 0 and 3.`, 422);
      }
    }

    let score = 0;
    let answeredCount = 0;
    const topicStats = {};
    const results = quiz.questions.map((q) => {
      const raw = answers?.[q.id];
      const hasAnswer = Number.isInteger(raw) && raw >= 0 && raw <= 3;
      const selectedIdx = hasAnswer ? raw : null;
      if (hasAnswer) answeredCount++;
      const isCorrect = selectedIdx !== null && selectedIdx === q.correct_index;
      if (isCorrect) score++;

      if (!topicStats[q.topic]) topicStats[q.topic] = { correct: 0, total: 0 };
      topicStats[q.topic].total++;
      if (isCorrect) topicStats[q.topic].correct++;

      return {
        question_id: q.id,
        question: q.question,
        options: q.options,
        selected_index: selectedIdx,
        correct_index: q.correct_index,
        is_correct: isCorrect,
        is_unanswered: !hasAnswer,
        topic: q.topic,
        difficulty: q.difficulty || 'medium',
        explanation: q.explanation,
        source_excerpt: q.source_excerpt || '',
      };
    });

    const total = quiz.questions.length;
    const percentage = total ? Math.round((score / total) * 1000) / 10 : 0;

    const topicBreakdown = [];
    const weakTopics = [];
    for (const [topic, st] of Object.entries(topicStats)) {
      const acc = Math.round((st.correct / st.total) * 1000) / 10;
      const status = classifyAccuracy(acc);
      topicBreakdown.push({ topic, correct: st.correct, total: st.total, accuracy: acc, status });
      if (status === 'needs_focus' || status === 'review') {
        const missed = st.total - st.correct;
        const priority = status === 'needs_focus' ? 'high' : 'medium';
        weakTopics.push({
          topic,
          accuracy: acc,
          priority,
          missed_count: missed,
          total_count: st.total,
          guidance:
            status === 'needs_focus'
              ? `Missed ${missed} of ${st.total} question(s) on ${topic} (${Math.round(acc)}% accuracy). Re-read this section in the summary and attempt a focused re-quiz.`
              : `Solid start on ${topic} (${Math.round(acc)}% accuracy), with ${missed} question(s) missed. A quick review and targeted check will help lock this topic in.`,
        });
      }
    }

    topicBreakdown.sort((a, b) => a.accuracy - b.accuracy || b.total - a.total || a.topic.localeCompare(b.topic));
    weakTopics.sort((a, b) => (a.priority === b.priority ? a.accuracy - b.accuracy : a.priority === 'high' ? -1 : 1));

    const attempt = {
      attempt_id: uid('att'),
      quiz_id: quiz.id,
      quiz_title: quiz.title,
      quiz_type: quiz.quiz_type,
      document_id: quiz.document_id,
      score,
      total,
      percentage,
      answered_count: answeredCount,
      unanswered_count: total - answeredCount,
      results,
      topic_breakdown: topicBreakdown,
      weak_topics: weakTopics,
      guidance_note:
        'These topic recommendations are study guidance based on this quiz attempt — not a formal diagnosis of ability.',
      created_at: nowIso(),
    };
    store.attempts[attempt.attempt_id] = attempt;
    saveStore(store);
    return attempt;
  },

  getAttempt: async (attemptId) => {
    const store = loadStore();
    const att = store.attempts[attemptId];
    if (!att) throw makeError('Attempt not found.', 404);
    return att;
  },

  getProgress: async (docId) => {
    const store = loadStore();
    if (!store.documents[docId]) throw makeError('Document not found.', 404);
    return computeProgress(store, docId);
  },

  generateStudyPlan: async (docId, { examDate, dailyMinutes }) => {
    const store = loadStore();
    const doc = store.documents[docId];
    if (!doc) throw makeError('Document not found.', 404);

    const [y, m, d] = String(examDate || '').split('-').map(Number);
    if (!y || !m || !d) throw makeError('exam_date must be a valid YYYY-MM-DD date.', 400);
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const target = new Date(y, m - 1, d);
    const rawDays = Math.round((target - todayStart) / 86400000);
    if (rawDays < 1) throw makeError('Please pick an exam date at least 1 day in the future.', 400);

    const planDaysCount = Math.min(rawDays, 14);
    const progress = computeProgress(store, docId);
    const masteryMap = Object.fromEntries(
      (progress.topic_mastery || []).map((tm) => [tm.topic, Number(tm.latest_accuracy)]),
    );

    const summaryTopics = store.summaries[docId]?.topics;
    const topicsList = summaryTopics?.length
      ? summaryTopics
      : doc.topics_detected?.length
        ? doc.topics_detected
        : ['Full Document Review'];

    const weighted = topicsList.map((topic) => {
      const acc = topic in masteryMap ? masteryMap[topic] : null;
      const priority = acc === null ? 'medium' : acc < 60 ? 'high' : acc < 80 ? 'medium' : 'low';
      const weight = priority === 'high' ? 2.6 : priority === 'medium' ? 1.5 : 0.9;
      return { topic, acc, priority, weight };
    });
    weighted.sort((a, b) => (a.acc ?? 65) - (b.acc ?? 65) || b.weight - a.weight || a.topic.localeCompare(b.topic));

    const queue = [];
    for (const w of weighted) {
      if (w.priority === 'high') {
        queue.push({ topic: w.topic, activity: 'Deep summary review & key term notes', priority: 'high', current_accuracy: w.acc });
        queue.push({ topic: w.topic, activity: 'Focused re-quiz & mistake review', priority: 'high', current_accuracy: w.acc });
      } else if (w.priority === 'medium') {
        queue.push({ topic: w.topic, activity: 'Active recall review & practice questions', priority: 'medium', current_accuracy: w.acc });
      } else {
        queue.push({ topic: w.topic, activity: 'Quick confidence check & recap', priority: 'low', current_accuracy: w.acc });
      }
    }

    const days = [];
    let qIdx = 0;
    let totalPlanned = 0;
    for (let offset = 0; offset < planDaysCount; offset++) {
      const curDate = new Date(todayStart);
      curDate.setDate(curDate.getDate() + offset);
      const isFinalDay = offset === planDaysCount - 1 && planDaysCount >= 2;
      const sessions = [];
      let label = '';

      if (isFinalDay) {
        label = 'Final Revision & Mock Check';
        if (dailyMinutes < 25) {
          sessions.push({
            topic: weighted.some((w) => w.priority === 'high') ? 'All High-Priority Topics' : 'Key Terms & Highlights',
            duration_minutes: dailyMinutes,
            activity: 'Review weak-topic takeaways, key terms, and missed quiz explanations',
            priority: 'high',
            current_accuracy: null,
          });
        } else {
          const first = Math.round(dailyMinutes * 0.45);
          sessions.push({
            topic: weighted.some((w) => w.priority === 'high') ? 'All High-Priority Topics' : 'Key Terms & Highlights',
            duration_minutes: first,
            activity: 'Skim key terms, weak-topic takeaways, and missed quiz explanations',
            priority: 'high',
            current_accuracy: null,
          });
          sessions.push({
            topic: 'Full Practice Quiz',
            duration_minutes: dailyMinutes - first,
            activity: 'Attempt a timed full quiz to verify retention before exam day',
            priority: 'medium',
            current_accuracy: null,
          });
        }
      } else {
        label = offset < Math.ceil(planDaysCount / 2) ? 'Foundation & Gap Repair' : 'Practice & Reinforcement';
        const slots = dailyMinutes < 35 ? 1 : dailyMinutes < 95 ? 2 : 3;
        const base = Math.floor(dailyMinutes / slots);
        const rem = dailyMinutes - base * slots;
        for (let s = 0; s < slots; s++) {
          const next = queue[qIdx % queue.length];
          qIdx++;
          sessions.push({
            ...next,
            duration_minutes: base + (s === 0 ? rem : 0),
          });
        }
      }

      const dayTotal = sessions.reduce((sum, s) => sum + s.duration_minutes, 0);
      totalPlanned += dayTotal;
      days.push({
        day_number: offset + 1,
        date: formatIsoDate(curDate),
        label,
        total_minutes: dayTotal,
        sessions,
      });
    }

    const weakCount = weighted.filter((w) => w.priority === 'high').length;
    const focusSummary =
      weakCount > 0
        ? `Prioritizes ${weakCount} lower-scoring topic(s) early across your ${planDaysCount}-day schedule, ending with a full review session.`
        : Object.keys(masteryMap).length > 0
          ? `Balanced ${planDaysCount}-day maintenance schedule reinforcing all topics based on your latest quiz scores.`
          : `Initial ${planDaysCount}-day study schedule across ${weighted.length} document topics. Take a quiz to unlock weakness-weighted prioritization!`;

    return {
      document_id: docId,
      exam_date: examDate,
      days_until_exam: rawDays,
      daily_minutes: dailyMinutes,
      total_planned_minutes: totalPlanned,
      focus_summary: focusSummary,
      disclaimer:
        'Generated as practical revision guidance prioritizing lower-scoring topics from your quiz history.',
      days,
    };
  },
};
