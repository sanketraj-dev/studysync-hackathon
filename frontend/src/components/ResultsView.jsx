import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Info,
  Loader2,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';

const STATUS_META = {
  strong: { label: 'Strong', badge: 'badge-success', color: '#059669' },
  review: { label: 'Needs Review', badge: 'badge-warning', color: '#d97706' },
  needs_focus: { label: 'Needs Focus', badge: 'badge-danger', color: '#dc2626' },
};

const formatPct = (val) => {
  const num = Number(val ?? 0);
  return Number.isInteger(num) ? `${num}%` : `${num.toFixed(1)}%`;
};

export default function ResultsView({
  attempt,
  busyFocusedQuiz,
  onStartFocusedQuiz,
  onViewProgress,
  onOpenPlanner,
}) {
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('all');

  if (!attempt) {
    return (
      <div className="card loading-box">
        <p className="muted">Complete a quiz to view deterministic scoring and topic-level feedback.</p>
      </div>
    );
  }

  const rawPct = Number(attempt.percentage ?? 0);
  const pct = Math.min(100, Math.max(0, rawPct));
  const ringColor = pct >= 80 ? '#059669' : pct >= 60 ? '#d97706' : '#dc2626';
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (circumference * pct) / 100;

  const weakTopicNames = (attempt.weak_topics || []).map((w) => w.topic);
  const allTopics = (attempt.topic_breakdown || []).map((t) => t.topic);

  const toggleTopic = (topic) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
    );
  };

  const filteredResults = (attempt.results || []).filter((r) => {
    if (reviewFilter === 'incorrect') return !r.is_correct;
    if (reviewFilter === 'correct') return r.is_correct;
    return true;
  });

  const handleLaunchFocused = () => {
    const topicsToTarget = selectedTopics.length > 0 ? selectedTopics : weakTopicNames;
    onStartFocusedQuiz(topicsToTarget, attempt.attempt_id);
  };

  return (
    <div className="stack-md">
      {/* Score Hero */}
      <section className="card">
        <div className="results-hero">
          <div className="score-ring" aria-label={`Score ${pct} percent`}>
            <svg width="138" height="138" viewBox="0 0 138 138">
              <circle cx="69" cy="69" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="12" />
              <circle
                cx="69"
                cy="69"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 69 69)"
                style={{ transition: 'stroke-dashoffset 0.6s ease' }}
              />
            </svg>
            <div className="score-ring-center">
              <div className="score-ring-pct" style={{ color: ringColor }}>
                {formatPct(rawPct)}
              </div>
              <div className="score-ring-sub">
                {attempt.score} / {attempt.total}
              </div>
            </div>
          </div>

          <div className="stack-sm">
            <div className="row">
              <span className={`badge ${attempt.quiz_type === 'focused' ? 'badge-warning' : 'badge-primary'}`}>
                {attempt.quiz_type === 'focused' ? 'Focused Re-Quiz Attempt' : 'Practice Quiz Attempt'}
              </span>
              <span className="badge badge-neutral">Deterministic Backend Score</span>
            </div>
            <h2 style={{ fontSize: '1.45rem' }}>
              {pct >= 80
                ? 'Great mastery on this set!'
                : pct >= 60
                  ? 'Solid progress — a few topics to tighten up.'
                  : 'Good baseline — let’s target the gaps next.'}
            </h2>
            <p className="muted">
              You answered <strong>{attempt.score}</strong> correctly out of{' '}
              <strong>{attempt.total}</strong> questions in <em>{attempt.quiz_title}</em>
              {attempt.unanswered_count > 0
                ? ` (${attempt.unanswered_count} left unanswered).`
                : '.'}
            </p>
            <div className="row results-actions" style={{ marginTop: 4 }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onViewProgress}>
                <TrendingUp size={15} />
                Compare Progress
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenPlanner}>
                <Calendar size={15} />
                Build Study Plan
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Core Differentiator: Weakness-Based Adaptive Learning */}
      <section className={weakTopicNames.length > 0 ? 'adaptive-panel' : 'card'}>
        <div className="card-header" style={{ marginBottom: 12 }}>
          <div>
            <div className="row" style={{ marginBottom: 6 }}>
              <span className={`badge ${weakTopicNames.length > 0 ? 'badge-danger' : 'badge-success'}`}>
                <Target size={12} />
                Weakness-Based Adaptive Learning
              </span>
            </div>
            <h3 style={{ fontSize: '1.18rem' }}>
              {weakTopicNames.length > 0
                ? `Recommended focus: ${weakTopicNames.length} topic(s) need extra revision`
                : 'No weak topics flagged in this attempt!'}
            </h3>
          </div>
        </div>

        {weakTopicNames.length > 0 ? (
          <div className="stack-sm">
            {attempt.weak_topics.map((wt) => (
              <div
                key={wt.topic}
                style={{
                  background: '#ffffff',
                  border: '1px solid #fed7aa',
                  borderRadius: 10,
                  padding: '12px 14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div className="row" style={{ gap: 8, marginBottom: 4 }}>
                    <strong>{wt.topic}</strong>
                    <span className={`badge ${wt.priority === 'high' ? 'badge-danger' : 'badge-warning'}`}>
                      {wt.accuracy}% accuracy · {wt.priority === 'high' ? 'High Priority' : 'Review'}
                    </span>
                  </div>
                  <p className="muted small">{wt.guidance}</p>
                </div>
              </div>
            ))}

            <div style={{ marginTop: 6 }}>
              <div className="small muted" style={{ fontWeight: 600, marginBottom: 8 }}>
                Customise topics for your focused re-quiz (optional — defaults to all weak topics):
              </div>
              <div className="row" style={{ marginBottom: 14 }}>
                {allTopics.map((topic) => {
                  const isSelected = selectedTopics.includes(topic);
                  const isWeak = weakTopicNames.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      className={`chip-toggle ${isSelected ? 'selected' : ''}`}
                      onClick={() => toggleTopic(topic)}
                    >
                      {isWeak && <AlertTriangle size={12} color="#dc2626" />}
                      {topic}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                disabled={busyFocusedQuiz}
                onClick={handleLaunchFocused}
              >
                {busyFocusedQuiz ? <Loader2 size={16} className="spin" /> : <Target size={16} />}
                {busyFocusedQuiz
                  ? 'Creating Targeted Re-Quiz...'
                  : `Launch Focused Re-Quiz (${selectedTopics.length > 0 ? selectedTopics.length : weakTopicNames.length} topic${(selectedTopics.length > 0 ? selectedTopics.length : weakTopicNames.length) === 1 ? '' : 's'})`}
                {!busyFocusedQuiz && <ArrowRight size={16} />}
              </button>
            </div>
          </div>
        ) : (
          <div className="stack-sm">
            <p className="muted">
              You scored 80% or higher across every topic in this quiz. Want to push further? Pick
              any topic below for a bonus challenge set.
            </p>
            <div className="row">
              {allTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  className={`chip-toggle ${selectedTopics.includes(topic) ? 'selected' : ''}`}
                  onClick={() => toggleTopic(topic)}
                >
                  {topic}
                </button>
              ))}
            </div>
            <div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={busyFocusedQuiz || allTopics.length === 0}
                onClick={() =>
                  onStartFocusedQuiz(
                    selectedTopics.length > 0 ? selectedTopics : allTopics,
                    attempt.attempt_id,
                  )
                }
              >
                {busyFocusedQuiz ? <Loader2 size={16} className="spin" /> : <Target size={16} />}
                Practice Challenge Re-Quiz
              </button>
            </div>
          </div>
        )}

        <div className="row muted small" style={{ marginTop: 14, gap: 6 }}>
          <Info size={14} />
          <span>{attempt.guidance_note}</span>
        </div>
      </section>

      {/* Topic-Level Performance Breakdown */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 style={{ fontSize: '1.08rem' }}>Topic-Level Performance</h3>
            <p className="muted small">Sorted weakest first so you immediately know what to study next.</p>
          </div>
        </div>
        <div className="stack-md">
          {attempt.topic_breakdown.map((tp) => {
            const meta = STATUS_META[tp.status] || STATUS_META.review;
            return (
              <div key={tp.topic} className="topic-bar-row">
                <div className="topic-bar-head" style={{ alignItems: 'flex-start' }}>
                  <div className="row" style={{ gap: 8, minWidth: 0, flex: 1 }}>
                    <strong>{tp.topic}</strong>
                    <span className={`badge ${meta.badge}`} style={{ whiteSpace: 'nowrap' }}>{meta.label}</span>
                  </div>
                  <span style={{ fontWeight: 700, color: meta.color, whiteSpace: 'nowrap' }}>
                    {tp.correct}/{tp.total} ({formatPct(tp.accuracy)})
                  </span>
                </div>
                <div className="topic-track">
                  <div className={`topic-fill ${tp.status}`} style={{ width: `${tp.accuracy}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Answer Review */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 style={{ fontSize: '1.08rem' }}>Answer Review &amp; Explanations</h3>
            <p className="muted small">Review every question against your uploaded document.</p>
          </div>
          <div className="row">
            <button
              type="button"
              className={`chip-toggle ${reviewFilter === 'all' ? 'selected' : ''}`}
              onClick={() => setReviewFilter('all')}
            >
              All ({attempt.total})
            </button>
            <button
              type="button"
              className={`chip-toggle ${reviewFilter === 'incorrect' ? 'selected' : ''}`}
              onClick={() => setReviewFilter('incorrect')}
            >
              Missed ({attempt.total - attempt.score})
            </button>
            <button
              type="button"
              className={`chip-toggle ${reviewFilter === 'correct' ? 'selected' : ''}`}
              onClick={() => setReviewFilter('correct')}
            >
              Correct ({attempt.score})
            </button>
          </div>
        </div>

        <div className="stack-md">
          {filteredResults.length === 0 ? (
            <p className="muted small">No questions match this filter.</p>
          ) : (
            filteredResults.map((res, idx) => (
              <article
                key={res.question_id}
                className={`review-card ${res.is_correct ? 'correct' : 'incorrect'}`}
              >
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                  <div className="row">
                    {res.is_correct ? (
                      <span className="badge badge-success">
                        <CheckCircle2 size={12} /> Correct
                      </span>
                    ) : (
                      <span className="badge badge-danger">
                        <XCircle size={12} /> {res.is_unanswered ? 'Unanswered' : 'Incorrect'}
                      </span>
                    )}
                    <span className="badge badge-neutral">{res.topic}</span>
                  </div>
                  <span className="small muted">Q{idx + 1}</span>
                </div>

                <p style={{ fontWeight: 600, marginBottom: 12, color: 'var(--navy)' }}>
                  {res.question}
                </p>

                <div className="stack-sm" style={{ marginBottom: 12 }}>
                  {res.options.map((opt, optIdx) => {
                    const isRight = optIdx === res.correct_index;
                    const isChosen = optIdx === res.selected_index;
                    let cls = 'review-option';
                    if (isRight) cls += ' correct';
                    else if (isChosen && !isRight) cls += ' wrong';
                    return (
                      <div key={optIdx} className={cls}>
                        <span>{opt}</span>
                        {isRight && <span className="small">Correct answer</span>}
                        {isChosen && !isRight && <span className="small">Your choice</span>}
                      </div>
                    );
                  })}
                </div>

                <div style={{ fontSize: '0.86rem', color: '#334155' }}>
                  <strong>Explanation:</strong> {res.explanation}
                </div>
                {(() => {
                  const exp = (res.explanation || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                  const exc = (res.source_excerpt || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                  const showExcerpt = Boolean(exc) && !(exc.length > 18 && exp.includes(exc.slice(0, 36)));
                  return showExcerpt ? (
                    <div className="excerpt-box" style={{ marginTop: 8 }}>
                      Source excerpt: &ldquo;{res.source_excerpt}&rdquo;
                    </div>
                  ) : null;
                })()}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
