import React, { useMemo, useState } from 'react';
import { AlertCircle, Calendar, Clock, Info, Loader2, Sparkles } from 'lucide-react';
import PlanOverview, { sessionKey } from './PlanOverview';
import StudyIllustration from './StudyIllustration';

function defaultExamDate(daysAhead = 5) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function formatReadableDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function StudyPlannerView({
  documentId,
  studyPlan,
  busyPlan,
  error,
  onGeneratePlan,
}) {
  const minDate = useMemo(() => defaultExamDate(1), []);
  const [examDate, setExamDate] = useState(defaultExamDate(5));
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [completed, setCompleted] = useState(() => {
    try { return JSON.parse(localStorage.getItem('studysync_plan_done_' + documentId) || '{}'); }
    catch { return {}; }
  });
  const [saveWarning, setSaveWarning] = useState(false);
  const toggleSession = (key) => {
    const next = { ...completed, [key]: !completed[key] };
    setCompleted(next);
    try { localStorage.setItem('studysync_plan_done_' + documentId, JSON.stringify(next)); setSaveWarning(false); }
    catch { setSaveWarning(true); }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onGeneratePlan({ examDate, dailyMinutes: Number(dailyMinutes) });
  };

  return (
    <div className="stack-md">
      <section className="card">
        <div className="card-header visual-study-header">
          <div>
            <div className="row" style={{ marginBottom: 6 }}>
              <span className="badge badge-primary">
                <Calendar size={12} />
                Adaptive Study Planner
              </span>
            </div>
            <h2 style={{ fontSize: '1.35rem' }}>Build a weakness-weighted revision schedule</h2>
            <p className="muted small">
              Enter your exam date and daily study time. Lower-scoring topics from your quiz history
              are automatically scheduled first.
            </p>
          </div>
          <StudyIllustration type="plan" />
        </div>

        <form onSubmit={handleSubmit} className="row" style={{ alignItems: 'flex-end', gap: 16 }}>
          <div style={{ flex: '1 1 200px' }}>
            <label className="small" style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>
              Exam Date
            </label>
            <input
              type="date"
              className="input-field"
              min={minDate}
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              required
            />
          </div>

          <div style={{ flex: '1 1 240px' }}>
            <label className="small" style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>
              Daily Study Time: <strong>{dailyMinutes} min</strong>
            </label>
            <input
              type="range"
              min={15}
              max={180}
              step={15}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value))}
              style={{ width: '100%' }}
            />
            <div className="row" style={{ marginTop: 6, gap: 6 }}>
              {[30, 60, 90, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`chip-toggle ${dailyMinutes === m ? 'selected' : ''}`}
                  style={{ padding: '3px 9px', fontSize: '0.74rem' }}
                  onClick={() => setDailyMinutes(m)}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={busyPlan}>
            {busyPlan ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
            {busyPlan ? 'Generating...' : 'Generate Revision Plan'}
          </button>
        </form>

        {error && (
          <div className="alert alert-danger" style={{ marginTop: 14 }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
      </section>

      {studyPlan && (
        <>
          <div className="alert alert-info">
            <Info size={18} />
            <div>
              <strong>{studyPlan.focus_summary}</strong>
              <div className="small" style={{ marginTop: 2 }}>
                {studyPlan.days_until_exam} day(s) until exam ({formatReadableDate(studyPlan.exam_date)}) ·{' '}
                {studyPlan.total_planned_minutes} total minutes planned across {studyPlan.days.length}{' '}
                scheduled day(s).
              </div>
            </div>
          </div>

          <PlanOverview plan={studyPlan} completed={completed} />
          {saveWarning && <p role="status" className="muted small">Storage unavailable. Completion changes will last for this session.</p>}
          <div className="planner-grid">
            {studyPlan.days.map((day) => (
              <article key={day.day_number} id={'plan-day-' + day.day_number} className="day-card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <div className="small muted" style={{ fontWeight: 700 }}>
                      DAY {day.day_number} · {formatReadableDate(day.date)}
                    </div>
                    <h4 style={{ fontSize: '0.98rem', marginTop: 2 }}>{day.label}</h4>
                  </div>
                  <span className="badge badge-neutral">
                    <Clock size={12} /> {day.total_minutes}m
                  </span>
                </div>

                <div className="stack-sm">
                  {day.sessions.map((sess, idx) => (
                    <div key={`${day.day_number}-${idx}`} className={`session-item ${sess.priority}`}>
                      <label className="session-check">
                        <input type="checkbox" checked={Boolean(completed[sessionKey(studyPlan, day, idx)])}
                          onChange={() => toggleSession(sessionKey(studyPlan, day, idx))}/>
                        Mark session complete
                      </label>
                      <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
                        <strong style={{ fontSize: '0.86rem' }}>{sess.topic}</strong>
                        <span className="small" style={{ fontWeight: 700, color: 'var(--navy)' }}>
                          {sess.duration_minutes}m
                        </span>
                      </div>
                      <p className="small muted">{sess.activity}</p>
                      <div className="row" style={{ gap: 6, marginTop: 2 }}>
                        <span
                          className={`badge ${
                            sess.priority === 'high'
                              ? 'badge-danger'
                              : sess.priority === 'medium'
                                ? 'badge-warning'
                                : 'badge-success'
                          }`}
                          style={{ fontSize: '0.68rem', padding: '2px 7px', textTransform: 'capitalize' }}
                        >
                          {sess.priority} priority
                        </span>
                        {sess.current_accuracy !== null && sess.current_accuracy !== undefined && (
                          <span className="small muted">Latest: {sess.current_accuracy}%</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <div className="alert alert-info">
            <Info size={16} />
            <span className="small">{studyPlan.disclaimer}</span>
          </div>
        </>
      )}
    </div>
  );
}
