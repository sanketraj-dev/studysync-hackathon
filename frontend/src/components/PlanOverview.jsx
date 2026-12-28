import React from 'react';
import { CalendarDays, CheckCircle2 } from 'lucide-react';

export function sessionKey(plan, day, index) {
  return [plan.exam_date, day.date, index, day.sessions[index]?.topic].join('|');
}

export default function PlanOverview({ plan, completed }) {
  const total = plan.days.reduce((n, day) => n + day.sessions.length, 0);
  const done = plan.days.reduce((n, day) => n + day.sessions.filter((_, i) =>
    completed[sessionKey(plan, day, i)]).length, 0);
  const percent = total ? Math.round(done / total * 100) : 0;
  return <section className="card plan-overview">
    <div className="visual-study-header">
      <div><span className="eyebrow">Revision at a glance</span><h2><CalendarDays size={20}/> Study timeline</h2>
        <p className="muted small">Select a day to jump to its sessions. Bar segments show planned study time by priority.</p></div>
    </div>
    <div className="plan-completion">
      <span><CheckCircle2 size={17}/> {done} of {total} sessions completed</span><strong>{percent}%</strong>
    </div>
    <div className="plan-progress" role="progressbar" aria-label="Study sessions completed" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div style={{ width: percent + '%' }}/>
    </div>
    <div className="plan-legend">
      {['high', 'medium', 'low'].map(p => <span key={p}><i className={'priority-dot ' + p}/>{p} priority</span>)}
    </div>
    <div className="timeline-days">{plan.days.map(day => <button key={day.day_number} className="timeline-day"
      onClick={() => document.getElementById('plan-day-' + day.day_number)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      aria-label={'Go to day ' + day.day_number + ', ' + day.total_minutes + ' minutes'}>
      <span>Day {day.day_number}</span>
      <div className="timeline-bar" aria-hidden="true">{day.sessions.map((s, i) =>
        <i key={i} className={s.priority} style={{ flexGrow: s.duration_minutes || 1 }}/>)}</div>
      <small>{day.total_minutes} min</small>
    </button>)}</div>
  </section>;
}
