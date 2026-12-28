import React from 'react';
import MasteryHeatmap from './MasteryHeatmap';
import {
  ArrowRight,
  Award,
  BarChart3,
  Clock,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

const formatPct = (val) => {
  const num = Number(val ?? 0);
  return Number.isInteger(num) ? `${num}%` : `${num.toFixed(1)}%`;
};

export default function ProgressView({
  progress,
  busyFocusedQuiz,
  onOpenAttempt,
  onStartFocusedQuiz,
  onStartQuiz,
}) {
  if (!progress || progress.total_attempts === 0) {
    return (
      <div className="card loading-box">
        <BarChart3 size={34} color="#64748b" />
        <h3>No quiz attempts recorded yet</h3>
        <p className="muted">
          Complete your first practice quiz to unlock attempt comparisons, topic mastery tracking,
          and weakness-based progress insights.
        </p>
        <button type="button" className="btn btn-primary" onClick={onStartQuiz}>
          Start Practice Quiz
          <ArrowRight size={16} />
        </button>
      </div>
    );
  }

  const chronological = [...(progress.attempts || [])].reverse();
  const delta = progress.improvement_delta;

  return (
    <div className="stack-md">
      <MasteryHeatmap topics={progress.topic_mastery || []} historical />
      {/* KPI Summary */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Attempts</div>
          <div className="stat-value">{progress.total_attempts}</div>
          <div className="stat-sub">Full &amp; focused sets</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Latest Score</div>
          <div className="stat-value">{progress.latest_percentage ?? 0}%</div>
          <div className="stat-sub">Most recent attempt</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Best Score</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {progress.best_percentage}%
          </div>
          <div className="stat-sub">Average: {progress.average_percentage}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Improvement</div>
          <div
            className="stat-value"
            style={{
              color:
                delta === null
                  ? 'var(--text-muted)'
                  : delta >= 0
                    ? 'var(--success)'
                    : 'var(--danger)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {delta === null ? (
              '—'
            ) : (
              <>
                {delta >= 0 ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
                {delta >= 0 ? `+${delta}%` : `${delta}%`}
              </>
            )}
          </div>
          <div className="stat-sub">First vs latest attempt</div>
        </div>
      </div>

      {/* Attempt Trend Chart (Pure CSS/SVG — crisp & dependency-free) */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 style={{ fontSize: '1.08rem' }}>Score Trend Across Attempts</h3>
            <p className="muted small">Compare how your performance evolves after focused revision.</p>
          </div>
          {progress.recommended_focus_topics?.length > 0 && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busyFocusedQuiz}
              onClick={() => onStartFocusedQuiz(progress.recommended_focus_topics)}
            >
              <Target size={14} />
              Re-Quiz Weak Topics ({progress.recommended_focus_topics.length})
            </button>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(1, chronological.length)}, minmax(64px, 1fr))`,
            gap: 14,
            alignItems: 'end',
            height: 190,
            padding: '16px 8px 4px',
            borderBottom: '1px solid var(--border)',
          }}
        >
          {chronological.map((att, idx) => {
            const pct = Number(att.percentage ?? 0);
            const color = pct >= 80 ? '#059669' : pct >= 60 ? '#d97706' : '#dc2626';
            return (
              <div
                key={att.attempt_id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  height: '100%',
                  justifyContent: 'flex-end',
                  gap: 6,
                }}
              >
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color }}>{formatPct(pct)}</span>
                <div
                  title={`${att.quiz_title}: ${att.score}/${att.total} (${formatPct(pct)})`}
                  onClick={() => onOpenAttempt(att.attempt_id)}
                  style={{
                    width: '100%',
                    maxWidth: 58,
                    height: `${Math.max(8, pct)}%`,
                    background: color,
                    borderRadius: '8px 8px 0 0',
                    cursor: 'pointer',
                    transition: 'opacity 0.15s ease',
                  }}
                />
                <span className="small muted" style={{ fontSize: '0.72rem', fontWeight: 600 }}>
                  #{idx + 1} {att.quiz_type === 'focused' ? 'Focus' : 'Full'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Topic Mastery Before → After */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 style={{ fontSize: '1.08rem' }}>Topic Mastery Tracker</h3>
            <p className="muted small">Compare first accuracy vs most recent accuracy for every topic.</p>
          </div>
        </div>
        <div className="table-wrap desktop-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Topic</th>
                <th>First Attempt</th>
                <th>Latest Attempt</th>
                <th>Change</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {progress.topic_mastery.map((tm) => {
                const badgeClass =
                  tm.status === 'strong'
                    ? 'badge-success'
                    : tm.status === 'review'
                      ? 'badge-warning'
                      : 'badge-danger';
                const statusLabel =
                  tm.status === 'strong'
                    ? 'Strong'
                    : tm.status === 'review'
                      ? 'Review'
                      : 'Needs Focus';
                return (
                  <tr key={tm.topic}>
                    <td>
                      <strong>{tm.topic}</strong>
                      <div className="small muted">Seen in {tm.attempts_seen} attempt(s)</div>
                    </td>
                    <td>{formatPct(tm.first_accuracy)}</td>
                    <td>
                      <strong>{formatPct(tm.latest_accuracy)}</strong>
                    </td>
                    <td>
                      {tm.attempts_seen > 1 ? (
                        <span
                          style={{
                            fontWeight: 700,
                            color: tm.delta >= 0 ? 'var(--success)' : 'var(--danger)',
                          }}
                        >
                          {tm.delta >= 0 ? `+${formatPct(tm.delta)}` : formatPct(tm.delta)}
                        </span>
                      ) : (
                        <span className="muted small">Baseline</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${badgeClass}`} style={{ whiteSpace: 'nowrap' }}>{statusLabel}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mobile-card-list">
          {progress.topic_mastery.map((tm) => {
            const badgeClass =
              tm.status === 'strong'
                ? 'badge-success'
                : tm.status === 'review'
                  ? 'badge-warning'
                  : 'badge-danger';
            const statusLabel =
              tm.status === 'strong'
                ? 'Strong'
                : tm.status === 'review'
                  ? 'Review'
                  : 'Needs Focus';
            return (
              <div key={tm.topic} className="mobile-data-card">
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong style={{ fontSize: '0.88rem' }}>{tm.topic}</strong>
                    <div className="small muted">Seen in {tm.attempts_seen} attempt(s)</div>
                  </div>
                  <span className={`badge ${badgeClass}`} style={{ whiteSpace: 'nowrap' }}>{statusLabel}</span>
                </div>
                <div className="mobile-data-grid">
                  <div>
                    <div className="mobile-data-label">First</div>
                    <div className="small" style={{ fontWeight: 600 }}>{formatPct(tm.first_accuracy)}</div>
                  </div>
                  <div>
                    <div className="mobile-data-label">Latest</div>
                    <div className="small" style={{ fontWeight: 700 }}>{formatPct(tm.latest_accuracy)}</div>
                  </div>
                  <div>
                    <div className="mobile-data-label">Change</div>
                    <div
                      className="small"
                      style={{
                        fontWeight: 700,
                        color:
                          tm.attempts_seen <= 1
                            ? 'var(--text-muted)'
                            : tm.delta >= 0
                              ? 'var(--success)'
                              : 'var(--danger)',
                      }}
                    >
                      {tm.attempts_seen > 1
                        ? tm.delta >= 0
                          ? `+${formatPct(tm.delta)}`
                          : formatPct(tm.delta)
                        : 'Baseline'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Attempt History Table */}
      <section className="card">
        <div className="card-header">
          <h3 style={{ fontSize: '1.08rem' }}>Attempt History</h3>
        </div>
        <div className="table-wrap desktop-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Quiz</th>
                <th>Type</th>
                <th>Score</th>
                <th>When</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {progress.attempts.map((att) => (
                <tr key={att.attempt_id}>
                  <td>
                    <strong>{att.quiz_title}</strong>
                    {att.weak_topic_names?.length > 0 && (
                      <div className="small muted">
                        Flagged: {att.weak_topic_names.slice(0, 2).join(', ')}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${att.quiz_type === 'focused' ? 'badge-warning' : 'badge-primary'}`}>
                      {att.quiz_type === 'focused' ? 'Focused' : 'Full'}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <strong>
                      {att.score}/{att.total}
                    </strong>{' '}
                    <span className="muted">({formatPct(att.percentage)})</span>
                  </td>
                  <td className="small muted">
                    <span className="timestamp-inline">
                      <Clock size={13} />
                      {new Date(att.created_at).toLocaleString()}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenAttempt(att.attempt_id)}
                    >
                      <Award size={14} />
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mobile-card-list">
          {progress.attempts.map((att) => (
            <div key={att.attempt_id} className="mobile-data-card">
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <strong style={{ fontSize: '0.88rem', flex: 1, minWidth: 0 }}>{att.quiz_title}</strong>
                <span className={`badge ${att.quiz_type === 'focused' ? 'badge-warning' : 'badge-primary'}`}>
                  {att.quiz_type === 'focused' ? 'Focused' : 'Full'}
                </span>
              </div>
              {att.weak_topic_names?.length > 0 && (
                <div className="small muted">
                  Flagged: {att.weak_topic_names.slice(0, 2).join(', ')}
                </div>
              )}
              <div className="row" style={{ justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                <div>
                  <strong style={{ fontSize: '0.9rem' }}>
                    {att.score}/{att.total}
                  </strong>{' '}
                  <span className="small muted">({formatPct(att.percentage)})</span>
                  <div className="small muted timestamp-inline" style={{ display: 'flex', marginTop: 2 }}>
                    <Clock size={12} />
                    {new Date(att.created_at).toLocaleDateString()}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onOpenAttempt(att.attempt_id)}
                >
                  <Award size={14} />
                  Review
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
