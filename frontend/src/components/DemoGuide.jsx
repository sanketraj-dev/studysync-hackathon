import React from 'react';
import { ArrowRight, Compass, X } from 'lucide-react';

const guide = {
  summary: [1, 'Understand the chapter', 'Show the summary and open a source excerpt.', 'Start practice quiz', 'quiz'],
  quiz: [2, 'Check understanding', 'Answer the questions and submit. Try missing a topic to reveal the adaptive recommendations.'],
  results: [3, 'Find the learning gaps', 'Review the topic scores and explanations, then try a focused quiz.', 'Start focused quiz', 'focus'],
  progress: [4, 'Track progress', 'Compare your attempts and build a revision schedule.', 'Open study plan', 'planner'],
  planner: [5, 'Plan revision', 'Choose an exam date and daily study time to create a plan.', 'Explore coach & cards', 'lab'],
  lab: [6, 'Review with learning tools', 'Find a concept explanation or practice with flashcards.'],
};

export default function DemoGuide({ view, attempt, busy, onNext, onFocus, onExit }) {
  const item = guide[view];
  if (!item) return null;
  const [step, title, description, action, target] = item;
  return <section className="demo-guide" aria-label="Judge walkthrough">
    <Compass size={22} />
    <div className="guide-copy"><span className="eyebrow">Judge walkthrough · Step {step} of 6</span>
      <h3>{title}</h3><p>{description}</p></div>
    <div className="row">
      {target && <button className="btn btn-primary btn-sm" disabled={busy}
        onClick={() => target === 'focus' ? onFocus() : onNext(target)}>
        {action} <ArrowRight size={15} /></button>}
      {view === 'results' && attempt && <button className="btn btn-secondary btn-sm" onClick={() => onNext('progress')}>View progress</button>}
      <button className="icon-button" aria-label="End walkthrough" onClick={onExit}><X size={17} /></button>
    </div>
  </section>;
}
