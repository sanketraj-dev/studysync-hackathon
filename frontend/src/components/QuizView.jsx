import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  Loader2,
  RefreshCw,
  Send,
  Target,
} from 'lucide-react';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export default function QuizView({
  quiz,
  busySubmit,
  busyRegenerate,
  onSubmitQuiz,
  onGenerateNewQuiz,
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showUnansweredPrompt, setShowUnansweredPrompt] = useState(false);

  useEffect(() => {
    setCurrentIdx(0);
    setAnswers({});
    setShowUnansweredPrompt(false);
  }, [quiz?.id]);

  // Keyboard shortcuts: A-D / 1-4 select an option, ArrowLeft / ArrowRight navigate
  useEffect(() => {
    if (!quiz?.questions?.length) return;
    const onKeyDown = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const cur = quiz.questions[currentIdx];
      if (!cur) return;
      const key = e.key.toLowerCase();
      const map = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
      if (key in map && map[key] < cur.options.length) {
        e.preventDefault();
        setAnswers((prev) => ({ ...prev, [cur.id]: map[key] }));
        setShowUnansweredPrompt(false);
      } else if (e.key === 'ArrowRight' && currentIdx < quiz.questions.length - 1) {
        e.preventDefault();
        setCurrentIdx((i) => Math.min(quiz.questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
        e.preventDefault();
        setCurrentIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quiz, currentIdx]);

  if (!quiz) {
    return (
      <div className="card loading-box">
        <Loader2 size={28} className="spin" color="#2563eb" />
        <p className="muted">Loading quiz...</p>
      </div>
    );
  }

  const questions = quiz.questions || [];
  const current = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const totalCount = questions.length;
  const unansweredCount = totalCount - answeredCount;
  const progressPct = totalCount ? Math.round((answeredCount / totalCount) * 100) : 0;

  const selectOption = (qId, optIdx) => {
    setAnswers((prev) => ({ ...prev, [qId]: optIdx }));
    setShowUnansweredPrompt(false);
  };

  const handleSubmit = (force = false) => {
    if (!force && unansweredCount > 0) {
      setShowUnansweredPrompt(true);
      return;
    }
    onSubmitQuiz(quiz.id, answers);
  };

  return (
    <div className="stack-md">
      {/* Quiz Header */}
      <section className="card card-compact">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          <div className="row">
            <span className={`badge ${quiz.quiz_type === 'focused' ? 'badge-warning' : 'badge-primary'}`}>
              {quiz.quiz_type === 'focused' ? <Target size={12} /> : <CheckCircle2 size={12} />}
              {quiz.quiz_type === 'focused' ? 'Focused Adaptive Re-Quiz' : 'Full Practice Quiz'}
            </span>
            <span className="badge badge-neutral">
              {quiz.engine_mode === 'gemini' ? 'Gemini AI' : 'Local Grounded Engine'}
            </span>
          </div>
          {quiz.quiz_type === 'full' && onGenerateNewQuiz && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busyRegenerate || busySubmit}
              onClick={onGenerateNewQuiz}
            >
              {busyRegenerate ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
              New Question Set
            </button>
          )}
        </div>

        <h2 style={{ fontSize: '1.25rem', marginBottom: 6 }}>{quiz.title}</h2>
        {quiz.quiz_type === 'focused' && quiz.target_topics?.length > 0 && (
          <div className="row" style={{ marginBottom: 12 }}>
            <span className="small muted" style={{ fontWeight: 600 }}>Targeting weak topic(s):</span>
            {quiz.target_topics.map((topic) => (
              <span key={topic} className="badge badge-danger">{topic}</span>
            ))}
          </div>
        )}

        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <span className="small muted" style={{ fontWeight: 600 }}>
            Answered {answeredCount} of {totalCount}
          </span>
          <span className="small" style={{ fontWeight: 700, color: 'var(--primary)' }}>
            {progressPct}% complete
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="quiz-nav-dots" style={{ marginTop: 12 }} aria-label="Question navigator">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIdx;
            const isAnswered = answers[q.id] !== undefined;
            return (
              <button
                key={q.id}
                type="button"
                className={`quiz-dot ${isCurrent ? 'current' : isAnswered ? 'answered' : ''}`}
                onClick={() => setCurrentIdx(idx)}
                aria-label={`Go to question ${idx + 1}${isAnswered ? ' (answered)' : ''}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </section>

      {quiz.fallback_note && (
        <div className="alert alert-warning">
          <Info size={16} />
          <span className="small">{quiz.fallback_note}</span>
        </div>
      )}

      {/* Question Card */}
      {current && (
        <section className="card card-compact">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="small muted" style={{ fontWeight: 700 }}>
              QUESTION {currentIdx + 1} OF {totalCount}
            </span>
            <div className="row">
              <span className="kbd-hint">
                <span className="kbd-key">1-4</span> Select
                <span className="kbd-key">← →</span> Move
              </span>
              <span className="badge badge-neutral">{current.topic}</span>
              <span
                className={`badge ${
                  current.difficulty === 'hard'
                    ? 'badge-danger'
                    : current.difficulty === 'easy'
                      ? 'badge-success'
                      : 'badge-primary'
                }`}
                style={{ textTransform: 'capitalize' }}
              >
                {current.difficulty}
              </span>
            </div>
          </div>

          <div className="question-prompt">{current.question}</div>

          <div className="options-list" role="radiogroup" aria-label={current.question}>
            {current.options.map((opt, optIdx) => {
              const selected = answers[current.id] === optIdx;
              return (
                <button
                  key={optIdx}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`option-btn ${selected ? 'selected' : ''}`}
                  onClick={() => selectOption(current.id, optIdx)}
                >
                  <span className="option-key">{OPTION_KEYS[optIdx]}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {showUnansweredPrompt && unansweredCount > 0 && (
            <div className="alert alert-warning" style={{ marginTop: 18 }}>
              <Info size={18} />
              <div style={{ flex: 1 }}>
                You have <strong>{unansweredCount}</strong> unanswered question(s). Unanswered items
                will be scored as incorrect.
              </div>
              <button
                type="button"
                className="btn btn-navy btn-sm"
                disabled={busySubmit}
                onClick={() => handleSubmit(true)}
              >
                Submit Anyway
              </button>
            </div>
          )}

          <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft size={16} />
              Previous
            </button>

            <div className="row">
              {currentIdx < totalCount - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setCurrentIdx((i) => Math.min(totalCount - 1, i + 1))}
                >
                  Next Question
                  <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busySubmit}
                  onClick={() => handleSubmit(false)}
                >
                  {busySubmit ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
                  {busySubmit ? 'Scoring...' : 'Submit Quiz'}
                </button>
              )}
              {currentIdx < totalCount - 1 && answeredCount === totalCount && (
                <button
                  type="button"
                  className="btn btn-navy"
                  disabled={busySubmit}
                  onClick={() => handleSubmit(true)}
                >
                  {busySubmit ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
                  Submit All
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
