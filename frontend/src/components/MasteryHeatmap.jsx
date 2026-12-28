import React from 'react';

export default function MasteryHeatmap({ topics = [], historical = false }) {
  if (!topics.length) return null;
  return <section className="card">
    <div className="card-header"><div><span className="eyebrow">Learning analytics</span>
      <h3>Topic mastery map</h3><p className="muted small">Accuracy by topic. Select a focused quiz from your results to practice weaker areas.</p>
    </div></div>
    <div className="mastery-grid">{topics.map((t) => {
      const value = Number(historical ? t.latest_accuracy : t.accuracy) || 0;
      const level = value >= 80 ? 'strong' : value >= 60 ? 'review' : 'needs_focus';
      return <div key={t.topic} className={'mastery-cell ' + level}>
        <span>{t.topic}</span><strong>{value}%</strong>
        <small>{historical ? `${t.first_accuracy}% first · ${t.delta > 0 ? '+' : ''}${t.delta} pts` :
          level === 'strong' ? 'Strong' : level === 'review' ? 'Needs review' : 'Needs focus'}</small>
      </div>;
    })}</div>
  </section>;
}
