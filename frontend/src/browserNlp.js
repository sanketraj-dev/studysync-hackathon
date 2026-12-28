/**
 * Pure-JavaScript Grounded NLP Engine for StudySync (Browser / Static Hosting Mode).
 * Mirrors the exact logic of backend/app/ai_service.py so ANY text-based PDF uploaded
 * on GitHub Pages produces real grounded summaries, headings, key terms, and varied MCQs
 * with 4 distinct options, explanations, source excerpts, and topic tags — zero server needed.
 */

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'between', 'both',
  'but', 'by', 'can', 'could', 'did', 'do', 'does', 'during', 'each', 'either',
  'for', 'from', 'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here',
  'hers', 'him', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'just',
  'may', 'might', 'more', 'most', 'must', 'my', 'no', 'nor', 'not', 'of', 'on',
  'once', 'only', 'or', 'other', 'our', 'out', 'over', 'own', 'same', 'shall',
  'should', 'since', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'them',
  'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too',
  'under', 'until', 'up', 'upon', 'very', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'within',
  'without', 'would', 'you', 'your', 'also', 'often', 'used', 'using', 'use',
  'many', 'much', 'well', 'like', 'example', 'examples', 'called', 'known',
]);

const VERB_IN_TERM = new Set([
  'ensures', 'guarantees', 'requires', 'handles', 'uses', 'provides', 'adds',
  'removes', 'translates', 'stores', 'runs', 'gives', 'manages', 'transmits',
  'establishes', 'assigns', 'divides', 'describes', 'expresses', 'transforms',
  'monitors', 'prevents', 'achieves', 'skips', 'sends', 'relies', 'floods',
  'consists', 'include', 'includes', 'makes', 'allows', 'keeps', 'turns',
  'takes', 'performs', 'creates', 'protects', 'blocks', 'checks', 'reads',
]);

const NOISE_ACRONYMS = new Set([
  'THE', 'AND', 'FOR', 'NOT', 'BUT', 'PDF', 'MVP', 'API', 'BCA', 'MCA', 'OK',
  'ETC', 'ISO', 'USA', 'UK', 'ALL', 'NEW', 'OLD', 'MAX', 'MIN', 'HOW', 'WHY',
  'YES', 'OFF', 'ONE', 'TWO', 'GET', 'SET', 'PUT', 'FAQ', 'DIY', 'FYI', 'PAGE',
]);

const DEF_PATTERNS = [
  /^((?:An?\s+|The\s+)?[A-Z][A-Za-z0-9\-/]*(?:\s+[A-Za-z0-9\-/]+){0,3}?)\s+(?:is|are|refers to|means|represents|stands for)\s+(.{20,240}?)\.?$/,
  /^([A-Z][A-Za-z0-9\s/\-]{2,32}):\s+(.{20,220}?)\.?$/,
];

const IGNORED_TERMS = new Set([
  'it', 'this', 'they', 'these', 'those', 'which', 'both', 'each',
  'many', 'some', 'however', 'therefore', 'common', 'note', 'table', 'figure',
]);

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle(arr, seedStr) {
  const out = [...arr];
  let s = hashSeed(seedStr);
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenize(text) {
  const matches = text.match(/[A-Za-z][A-Za-z0-9\-/]{2,}/g) || [];
  return matches.map((w) => w.toLowerCase()).filter((w) => !STOPWORDS.has(w));
}

function isCleanTerm(rawTerm) {
  const words = rawTerm.split(/\s+/).filter(Boolean);
  if (words.length < 1 || words.length > 4) return false;
  if (rawTerm.length < 2 || rawTerm.length > 36) return false;
  if (rawTerm.startsWith('/')) return false;
  for (const w of words) {
    const lw = w.toLowerCase().replace(/[.,:;()]/g, '');
    if (VERB_IN_TERM.has(lw) || IGNORED_TERMS.has(lw)) return false;
  }
  return /[A-Za-z]/.test(rawTerm);
}

function stripNoiseLines(text, headings = []) {
  const headingSet = new Set(
    headings.map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()).filter(Boolean),
  );
  const kept = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) {
      kept.push('');
      continue;
    }
    if (/\bpage\s+\d+\s+of\s+\d+\b/i.test(line)) continue;
    if (line.includes('|') && /\bpage\s+\d+\b/i.test(line)) continue;
    if (line.toLowerCase().includes('demo chapter') && line.includes('•')) continue;
    const stripped = line
      .replace(/^(?:chapter|unit|section|module)\s+\d+[:.\-\s]*/i, '')
      .replace(/^\d+(?:\.\d+){0,2}[.)]?\s+/, '');
    const norm = stripped.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (headingSet.size && line.length <= 85 && headingSet.has(norm)) continue;
    kept.push(line);
  }
  return kept.join('\n');
}

function splitIntoSentences(text) {
  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const sentences = [];
  for (const para of paragraphs) {
    const joined = para.replace(/\s*\n\s*/g, ' ');
    const parts = joined.split(/(?<=[.!?])\s+(?=[A-Z0-9("'“])/);
    for (const part of parts) {
      const cleaned = part.replace(/\s+/g, ' ').trim();
      const letters = (cleaned.match(/[A-Za-z]/g) || []).length;
      if (cleaned.length >= 28 && cleaned.length <= 380 && letters >= 20) {
        if (cleaned.toLowerCase().includes('page ') && cleaned.toLowerCase().includes(' of ') && cleaned.includes('|')) {
          continue;
        }
        sentences.push(cleaned);
      }
    }
  }
  return sentences;
}

function scoreSentences(sentences, extraKeywords = new Set()) {
  if (!sentences.length) return [];
  const docFreq = new Map();
  const termFreq = new Map();
  const tokenized = sentences.map((s) => {
    const toks = tokenize(s);
    for (const t of toks) termFreq.set(t, (termFreq.get(t) || 0) + 1);
    for (const t of new Set(toks)) docFreq.set(t, (docFreq.get(t) || 0) + 1);
    return toks;
  });
  const total = Math.max(1, sentences.length);
  return sentences
    .map((sent, idx) => {
      const toks = tokenized[idx];
      if (!toks.length) return { score: 0, idx, sent };
      const uniq = new Set(toks);
      let score = 0;
      for (const tok of uniq) {
        const tf = termFreq.get(tok) || 1;
        const idf = Math.log((total + 1) / ((docFreq.get(tok) || 1) + 1)) + 1;
        score += (1 + Math.log(tf)) * idf;
      }
      score /= Math.sqrt(toks.length + 3);
      const lower = sent.toLowerCase();
      if (/( is a | is an | is the | refers to | stands for | ensures | enables | prevents | divides )/.test(lower)) {
        score *= 1.25;
      }
      if (/\b\d+\b/.test(sent)) score *= 1.08;
      if (extraKeywords.size) {
        let overlap = 0;
        for (const tok of uniq) if (extraKeywords.has(tok)) overlap++;
        score *= 1 + Math.min(0.6, overlap * 0.15);
      }
      if (idx === 0) score *= 1.1;
      if (sent.length > 260) score *= 0.85;
      return { score, idx, sent };
    })
    .sort((a, b) => b.score - a.score);
}

function segmentDocument(text, headings, fallbackTitle) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const normHeadings = new Map();
  for (const h of headings || []) {
    const cleanH = h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (cleanH.length >= 3) normHeadings.set(cleanH, h);
  }

  let sections = [];
  let currentHeading = fallbackTitle;
  let currentLines = [];

  for (const line of lines) {
    if (/\bpage\s+\d+\s+of\s+\d+\b/i.test(line)) continue;
    if (line.includes('|') && /\bpage\s+\d+\b/i.test(line)) continue;
    if (line.toLowerCase().includes('demo chapter') && line.includes('•')) continue;

    const strippedPrefix = line
      .replace(/^(?:chapter|unit|section|module)\s+\d+[:.\-\s]*/i, '')
      .replace(/^\d+(?:\.\d+){0,2}[.)]?\s+/, '');
    const cleanLine = strippedPrefix.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const rawClean = line.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

    let matched = null;
    if (line.length <= 85 && normHeadings.has(cleanLine)) matched = normHeadings.get(cleanLine);
    else if (line.length <= 85 && normHeadings.has(rawClean)) matched = normHeadings.get(rawClean);

    if (matched) {
      if (currentLines.length) {
        const body = currentLines.join('\n').trim();
        if (body.length >= 40) sections.push({ heading: currentHeading, body });
      }
      currentHeading = matched;
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  if (currentLines.length) {
    const body = currentLines.join('\n').trim();
    if (body.length >= 40) sections.push({ heading: currentHeading, body });
  }

  if (
    sections.length > 1 &&
    (sections[0].heading.trim().toLowerCase() === fallbackTitle.trim().toLowerCase() ||
      sections[0].body.length < 240)
  ) {
    sections = sections.slice(1);
  }

  if (sections.length <= 1 && text.length > 900) {
    const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter((p) => p.length > 60);
    if (paras.length >= 3) {
      sections = [];
      const chunkSize = Math.max(1, Math.ceil(paras.length / Math.min(5, paras.length)));
      for (let i = 0; i < paras.length; i += chunkSize) {
        const chunk = paras.slice(i, i + chunkSize).join('\n\n');
        const freq = new Map();
        for (const t of tokenize(chunk)) freq.set(t, (freq.get(t) || 0) + 1);
        const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
        const heading = top.length
          ? top.map(([w]) => w[0].toUpperCase() + w.slice(1)).join(' & ')
          : `Section ${sections.length + 1}`;
        sections.push({ heading, body: chunk });
      }
    }
  }

  if (!sections.length) {
    sections = [{ heading: fallbackTitle, body: text }];
  }
  return sections.slice(0, 8);
}

function shortenOption(text, maxLen = 125) {
  const cleaned = text.replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[,;:]+$/, '') + '...';
}

function extractKeyTerms(sections) {
  const terms = [];
  const seen = new Set();
  for (const sec of sections) {
    for (const sent of splitIntoSentences(sec.body)) {
      for (const pat of DEF_PATTERNS) {
        const m = pat.exec(sent);
        if (!m) continue;
        const rawTerm = m[1].trim().replace(/^(?:the|a|an)\s+/i, '').replace(/^[ \-–—:]+|[ \-–—:]+$/g, '');
        let defn = m[2].trim();
        if (!isCleanTerm(rawTerm)) continue;
        if (seen.has(rawTerm.toLowerCase()) || defn.length < 18) continue;
        seen.add(rawTerm.toLowerCase());
        if (!defn.endsWith('.')) defn += '.';
        terms.push({
          term: rawTerm,
          definition: defn[0].toUpperCase() + defn.slice(1),
          topic: sec.heading,
        });
        break;
      }
      if (terms.length >= 12) break;
    }
    if (terms.length >= 12) break;
  }
  return terms;
}

function pickDistractors(correct, pool, seedKey, count = 3) {
  const correctLow = correct.toLowerCase().trim();
  const seen = new Set([correctLow]);
  const candidates = [];
  for (const item of pool) {
    const cleaned = shortenOption(item);
    const low = cleaned.toLowerCase().trim();
    if (!cleaned || seen.has(low)) continue;
    if (correctLow.includes(low) || low.includes(correctLow)) continue;
    seen.add(low);
    candidates.push(cleaned);
  }
  return seededShuffle(candidates, seedKey).slice(0, count);
}

function extractCandidateFacts(sections) {
  const facts = [];
  const seenQ = new Set();
  const allTerms = [];
  const allDefs = [];

  for (const sec of sections) {
    for (const sent of splitIntoSentences(sec.body)) {
      for (const pat of DEF_PATTERNS) {
        const m = pat.exec(sent);
        if (!m) continue;
        const term = m[1].trim().replace(/^(?:the|a|an)\s+/i, '').replace(/^[ .,;:\-–—()]+|[ .,;:\-–—()]+$/g, '');
        const defn = m[2].trim().replace(/\.$/, '');
        if (isCleanTerm(term) && defn.length >= 20 && defn.length <= 220) {
          allTerms.push(term);
          allDefs.push({ topic: sec.heading, term, defn });
          break;
        }
      }
    }
  }

  const seenT = new Set();
  const uniqueTerms = [];
  for (const t of allTerms) {
    if (!seenT.has(t.toLowerCase())) {
      seenT.add(t.toLowerCase());
      uniqueTerms.push(t);
    }
  }

  const acronyms = [];
  for (const sec of sections) {
    const matches = sec.body.match(/\b[A-Z]{2,6}\b/g) || [];
    for (const ac of matches) {
      if (!NOISE_ACRONYMS.has(ac) && !seenT.has(ac.toLowerCase())) {
        seenT.add(ac.toLowerCase());
        acronyms.push(ac);
      }
    }
  }
  const termPool = uniqueTerms.length >= 6 ? uniqueTerms : [...uniqueTerms, ...acronyms];

  // Type 1: Definition → Term
  for (const { topic, term, defn } of allDefs) {
    const qText = `In the context of ${topic}, which concept is described as: "${shortenOption(defn, 145)}"?`;
    if (seenQ.has(qText.toLowerCase())) continue;
    const distractors = pickDistractors(term, termPool, `def_term:${topic}:${term}`);
    if (distractors.length === 3) {
      seenQ.add(qText.toLowerCase());
      facts.push({
        question: qText,
        correct: shortenOption(term, 80),
        distractors,
        explanation: `Your notes define ${term} directly as: "${defn}."`,
        topic,
        difficulty: 'easy',
        source_excerpt: `${term}: ${defn}.`,
        qtype: 'def_to_term',
        priority: 3,
      });
    }
  }

  // Type 2: Term → Definition
  const defTexts = allDefs.map((d) => d.defn);
  for (const { topic, term, defn } of allDefs) {
    const qText = `According to the uploaded notes, which statement best describes ${term}?`;
    if (seenQ.has(qText.toLowerCase())) continue;
    const shortCorrect = shortenOption(defn[0].toUpperCase() + defn.slice(1), 125);
    const distractors = pickDistractors(shortCorrect, defTexts, `term_def:${topic}:${term}`);
    if (distractors.length === 3) {
      seenQ.add(qText.toLowerCase());
      facts.push({
        question: qText,
        correct: shortCorrect,
        distractors: distractors.map((d) => (d ? d[0].toUpperCase() + d.slice(1) : d)),
        explanation: `In "${topic}", ${term} is explained as: ${defn}.`,
        topic,
        difficulty: 'medium',
        source_excerpt: `${term} — ${defn}.`,
        qtype: 'term_to_def',
        priority: 3,
      });
    }
  }

  // Type 3: Numeric fact & cloze questions
  for (const sec of sections) {
    const topic = sec.heading;
    for (const sent of splitIntoSentences(sec.body)) {
      if (sent.length < 45 || sent.length > 220) continue;

      const numMatch = /\b(\d+(?:\.\d+)?)\s*(bits?|bytes?|layers?|ports?|minutes?|seconds?|ms|percent|%|kbps|mbps|gbps|versions?)\b/i.exec(sent);
      if (numMatch) {
        const rawNum = numMatch[1];
        const unit = numMatch[2];
        const correctOpt = `${rawNum} ${unit}`;
        let altNums = [];
        if (rawNum.includes('.')) {
          const b = parseFloat(rawNum);
          altNums = [(b * 2).toFixed(1), Math.max(0.5, b / 2).toFixed(1), (b + 1).toFixed(1)];
        } else {
          const n = parseInt(rawNum, 10);
          if ([8, 16, 32, 64, 128, 256, 512, 1024].includes(n)) {
            altNums = [4, 8, 16, 32, 64, 128, 256, 512, 1024].filter((x) => x !== n).slice(0, 3).map(String);
          } else if (n <= 12) {
            altNums = [n + 1, n + 2, n > 1 ? n - 1 : n + 3].filter((x) => x !== n).slice(0, 3).map(String);
          } else {
            altNums = [n * 2, Math.max(1, Math.floor(n / 2)), n + 10].map(String);
          }
        }
        const distractors = altNums.map((a) => `${a} ${unit}`).filter((o) => o.toLowerCase() !== correctOpt.toLowerCase()).slice(0, 3);
        if (distractors.length === 3) {
          const masked = sent.slice(0, numMatch.index) + '________' + sent.slice(numMatch.index + numMatch[0].length);
          const qText = `Complete this statement from ${topic}: "${masked}"`;
          if (!seenQ.has(qText.toLowerCase())) {
            seenQ.add(qText.toLowerCase());
            facts.push({
              question: qText,
              correct: correctOpt,
              distractors,
              explanation: `The document states: "${sent}"`,
              topic,
              difficulty: 'medium',
              source_excerpt: sent,
              qtype: 'numeric',
              priority: 2,
            });
          }
        }
      }

      for (const term of uniqueTerms) {
        if (term.length < 3) continue;
        const re = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'i');
        if (!re.test(sent)) continue;
        const masked = sent.replace(re, '________');
        if (masked === sent) continue;
        const distractors = pickDistractors(term, termPool, `cloze:${topic}:${term}:${sent.slice(0, 25)}`);
        if (distractors.length !== 3) continue;
        const qText = `Fill in the blank based on ${topic}: "${masked}"`;
        if (!seenQ.has(qText.toLowerCase())) {
          seenQ.add(qText.toLowerCase());
          facts.push({
            question: qText,
            correct: shortenOption(term, 80),
            distractors,
            explanation: `The missing term is ${term}. Source text: "${sent}"`,
            topic,
            difficulty: 'hard',
            source_excerpt: sent,
            qtype: 'cloze',
            priority: 2,
          });
          break;
        }
      }
    }
  }

  // Type 4: Fallback factual statements (ensures ANY text PDF yields valid MCQs)
  const allSecSents = sections.flatMap((sec) =>
    splitIntoSentences(sec.body)
      .filter((s) => s.length >= 45 && s.length <= 210)
      .map((s) => ({ topic: sec.heading, s })),
  );
  const allSentTexts = allSecSents.map((x) => x.s);

  for (const sec of sections) {
    const topic = sec.heading;
    const secSents = splitIntoSentences(sec.body).filter((s) => s.length >= 45 && s.length <= 210);
    let otherSents = allSecSents.filter((x) => x.topic.toLowerCase() !== topic.toLowerCase()).map((x) => x.s);
    if (otherSents.length < 3) otherSents = allSentTexts.filter((s) => !secSents.includes(s));

    for (const sent of secSents.slice(0, 4)) {
      const shortCorrect = shortenOption(sent, 125);
      const distractors = pickDistractors(shortCorrect, otherSents, `sec_fact:${topic}:${sent.slice(0, 30)}`);
      if (distractors.length !== 3) continue;
      const baseQ = `Which of the following statements accurately reflects "${topic}" in your study material?`;
      const altQ = `Based on the section "${topic}", which fact is supported by the uploaded PDF?`;
      const chosenQ = !seenQ.has(baseQ.toLowerCase()) ? baseQ : !seenQ.has(altQ.toLowerCase()) ? altQ : null;
      if (!chosenQ) continue;
      seenQ.add(chosenQ.toLowerCase());
      facts.push({
        question: chosenQ,
        correct: shortCorrect,
        distractors,
        explanation: `Directly supported by "${topic}" in your PDF: "${sent}"`,
        topic,
        difficulty: 'medium',
        source_excerpt: sent,
        qtype: 'fact',
        priority: 1,
      });
    }
  }

  return facts;
}

export function generateLocalSummary(title, text, headings = []) {
  const sectionsRaw = segmentDocument(text, headings, title);
  const cleanBody = sectionsRaw.map((s) => s.body).join('\n\n');
  const allSents = splitIntoSentences(stripNoiseLines(cleanBody, headings));
  const topOverall = scoreSentences(allSents);
  const execParts = topOverall.slice(0, 3).sort((a, b) => a.idx - b.idx).map((x) => x.sent);
  const executive_summary = execParts.length ? execParts.join(' ') : cleanBody.slice(0, 400);

  const sections = [];
  for (const sec of sectionsRaw) {
    const sents = splitIntoSentences(sec.body);
    if (!sents.length) continue;
    const kw = new Set(tokenize(sec.heading));
    const ranked = scoreSentences(sents, kw);
    const topRanked = ranked.slice(0, 5).sort((a, b) => a.idx - b.idx);
    const overview = topRanked[0]?.sent || sents[0];
    let remaining = topRanked.map((x) => x.sent).filter((s) => s !== overview);
    if (!remaining.length && sents.length > 1) remaining = sents.filter((s) => s !== overview);
    const key_points = remaining.length ? remaining.slice(0, 4) : [overview];
    const shownSet = new Set([overview, ...key_points]);
    const excerptCand = sents.find((s) => !shownSet.has(s));
    sections.push({
      heading: sec.heading,
      overview,
      key_points,
      source_excerpt: excerptCand ? excerptCand.slice(0, 240) : '',
    });
  }

  const key_terms = extractKeyTerms(sectionsRaw);
  const topics = sections.length ? sections.map((s) => s.heading) : headings.length ? headings : [title];

  return {
    title,
    executive_summary,
    sections,
    key_terms,
    topics,
  };
}

export function generateLocalQuiz(
  title,
  text,
  headings = [],
  numQuestions = 8,
  targetTopics = null,
  excludePrompts = [],
  seedSuffix = '',
) {
  const sectionsRaw = segmentDocument(text, headings, title);
  const candidates = extractCandidateFacts(sectionsRaw);
  const exclude = new Set((excludePrompts || []).map((p) => p.trim().toLowerCase()));

  let ordered = [];
  if (targetTopics && targetTopics.length > 0) {
    const targetOrder = [];
    const seenTarget = new Set();
    for (const t of targetTopics) {
      const clean = String(t || '').trim();
      const tl = clean.toLowerCase();
      if (clean && !seenTarget.has(tl)) {
        seenTarget.add(tl);
        targetOrder.push(clean);
      }
    }
    const freshMap = new Map(targetOrder.map((t) => [t, []]));
    const seenMap = new Map(targetOrder.map((t) => [t, []]));
    for (const c of candidates) {
      const ct = c.topic.trim().toLowerCase();
      let matched = targetOrder.find((t) => t.toLowerCase() === ct) ||
        targetOrder.find((t) => ct.includes(t.toLowerCase()) || t.toLowerCase().includes(ct));
      if (!matched) continue;
      if (!exclude.has(c.question.trim().toLowerCase())) freshMap.get(matched).push(c);
      else seenMap.get(matched).push(c);
    }
    const queues = targetOrder
      .map((t) => [
        ...freshMap.get(t).sort((a, b) => b.priority - a.priority),
        ...seenMap.get(t).sort((a, b) => b.priority - a.priority),
      ])
      .filter((q) => q.length > 0);

    if (queues.length) {
      const maxLen = Math.max(...queues.map((q) => q.length));
      for (let r = 0; r < maxLen; r++) {
        for (const q of queues) if (r < q.length) ordered.push(q[r]);
      }
    } else {
      ordered = [...candidates].sort((a, b) => b.priority - a.priority);
    }
  } else {
    const byTopic = new Map();
    for (const c of candidates) {
      if (exclude.has(c.question.trim().toLowerCase()) && seedSuffix) continue;
      if (!byTopic.has(c.topic)) byTopic.set(c.topic, []);
      byTopic.get(c.topic).push(c);
    }
    if (!byTopic.size) {
      for (const c of candidates) {
        if (!byTopic.has(c.topic)) byTopic.set(c.topic, []);
        byTopic.get(c.topic).push(c);
      }
    }
    const desiredOrder = ['def_to_term', 'term_to_def', 'numeric', 'cloze', 'fact'];
    for (const [tk, list] of byTopic.entries()) {
      list.sort((a, b) => b.priority - a.priority);
      const buckets = new Map();
      for (const item of list) {
        const qt = item.qtype || 'fact';
        if (!buckets.has(qt)) buckets.set(qt, []);
        buckets.get(qt).push(item);
      }
      const interleaved = [];
      const maxLen = Math.max(0, ...[...buckets.values()].map((v) => v.length));
      for (let r = 0; r < maxLen; r++) {
        for (const k of desiredOrder) {
          const b = buckets.get(k);
          if (b && r < b.length) interleaved.push(b[r]);
        }
      }
      byTopic.set(tk, interleaved);
    }
    const keys = [...byTopic.keys()];
    let r = 0;
    while (ordered.length < candidates.length) {
      let added = false;
      for (const k of keys) {
        const list = byTopic.get(k);
        if (r < list.length) {
          ordered.push(list[r]);
          added = true;
        }
      }
      if (!added) break;
      r++;
    }
  }

  // Deduplicate underlying source sentence fingerprints & balance question types
  const selected = [];
  const deferred = [];
  const usedFingerprints = new Set();
  const usedTypes = new Map();
  const typeCap = Math.max(2, Math.ceil(numQuestions / 3));

  for (const c of ordered) {
    const sig = [...new Set(tokenize(c.source_excerpt || ''))].sort().slice(0, 5).join('|');
    const qt = c.qtype || 'fact';
    if (sig && usedFingerprints.has(sig)) {
      deferred.push(c);
    } else if (!targetTopics?.length && (usedTypes.get(qt) || 0) >= typeCap && ordered.length > numQuestions) {
      deferred.push(c);
    } else {
      selected.push(c);
      usedTypes.set(qt, (usedTypes.get(qt) || 0) + 1);
      if (sig) usedFingerprints.add(sig);
    }
  }
  const finalPool = [...selected, ...deferred];

  const questions = [];
  for (let i = 0; i < finalPool.length && questions.length < numQuestions; i++) {
    const cand = finalPool[i];
    const options = seededShuffle(
      [cand.correct, ...cand.distractors.slice(0, 3)],
      `${title}:${seedSuffix}:${exclude.size}:${i}`,
    );
    const uniqOpts = new Set(options.map((o) => o.trim().toLowerCase()));
    if (options.length !== 4 || uniqOpts.size !== 4) continue;
    const correctIndex = options.indexOf(cand.correct);
    if (correctIndex < 0) continue;
    questions.push({
      id: uid('q'),
      question: cand.question,
      options,
      correct_index: correctIndex,
      explanation: cand.explanation,
      topic: cand.topic,
      difficulty: cand.difficulty || 'medium',
      source_excerpt: (cand.source_excerpt || '').slice(0, 260),
    });
  }
  return questions;
}
