import React, { useState } from 'react';
import { BookOpen, Lightbulb, RotateCcw, Layers, Sparkles } from 'lucide-react';
import { makeCards, readCardSchedule, saveCardSchedule, scheduleCard } from '../learningTools';
import { api } from '../api';
import SourceExcerpt from './SourceExcerpt';

export default function LearningLab({ documentId, summary, attempt, useGemini, pages }) {
  const [tab, setTab] = useState('coach');
  const [query, setQuery] = useState('');
  const [answer, setAnswer] = useState(null);
  const [schedule, setSchedule] = useState(() => readCardSchedule(documentId));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [notice, setNotice] = useState('');
  const [asking, setAsking] = useState(false);
  const [queue, setQueue] = useState([]);
  const cards = makeCards(summary);
  const card = cards.find((c) => c.id === queue[index]);
  const due = cards.filter((c) => !schedule[c.id] || schedule[c.id].due <= Date.now()).length;

  function startCards(all = false) {
    setQueue(cards.filter((c) => all || !schedule[c.id] || schedule[c.id].due <= Date.now()).map((c) => c.id));
    setIndex(0); setFlipped(false); setNotice(''); setTab('cards');
  }

  async function askCoach(value) {
    setAnswer(null); setNotice('');
    if (useGemini) {
      setAsking(true);
      try {
        const result = await api.askCoach(documentId, value, attempt?.attempt_id);
        setAnswer({ title: value, text: result.explanation, topic: 'Gemini coach',
          practice: result.practice_prompt, excerpt: result.source_excerpt });
        return;
      } catch {
        setNotice('AI coach unavailable. Showing a local explanation when available.');
      } finally { setAsking(false); }
    }
    const words = (value.toLowerCase().match(/[a-z0-9]{3,}/g) || [])
      .filter((w) => !['what', 'the', 'are', 'how', 'explain', 'about', 'why', 'does'].includes(w));
    const candidates = [
      ...(summary?.key_terms || []).map((t) => ({ title: t.term, text: t.definition, topic: t.topic })),
      ...(summary?.sections || []).map((s) => ({ title: s.heading, text: s.overview, topic: s.heading })),
      ...(attempt?.results || []).filter((r) => !r.is_correct).map((r) => ({ title: r.question, text: r.explanation, topic: r.topic })),
    ];
    const ranked = candidates.map((c) => ({ ...c, rank: words.filter((w) =>
      `${c.title} ${c.topic || ''} ${c.text}`.toLowerCase().includes(w)).length +
      (value.toLowerCase().includes(c.title.toLowerCase()) ? 5 : 0) })).sort((a, b) => b.rank - a.rank);
    setAnswer(ranked[0]?.rank > 0 ? ranked[0] : null);
    if (!(ranked[0]?.rank > 0)) setNotice('No matching passage found. Try a topic or term from the summary.');
  }

  function rate(rating) {
    if (!card) return;
    const next = { ...schedule, [card.id]: scheduleCard(schedule[card.id], rating) };
    setSchedule(next);
    setNotice(saveCardSchedule(documentId, next) ? 'Review saved on this device.' : 'Storage unavailable. Review saved for this session only.');
    setIndex((i) => i + 1);
    setFlipped(false);
  }

  return <section className="card learning-lab">
    <div className="lab-heading"><div><span className="eyebrow">Study workspace</span><h2>Learning tools</h2></div><Layers size={22} /></div>
    <div className="lab-tabs" role="tablist" aria-label="Learning tools">
      <button role="tab" aria-selected={tab === 'coach'} onClick={() => { setTab('coach'); setNotice(''); }}><Sparkles size={16} /> Study Coach</button>
      <button role="tab" aria-selected={tab === 'cards'} onClick={() => startCards()}><Layers size={16} /> Flashcards</button>
    </div>
    {tab === 'coach' ? <div className="stack-sm" role="tabpanel">
      <p className="muted">Find a grounded explanation from your summary or missed answers.</p>
      <div className="row">{(attempt?.weak_topics || []).slice(0, 3).map((t) =>
        <button className="chip-toggle" disabled={asking} key={t.topic} onClick={() => { setQuery(t.topic); askCoach(t.topic); }}>{t.topic}</button>)}</div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (query.trim()) askCoach(query.trim()); }}>
        <input className="input-field coach-input" maxLength={300} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ask about a concept" aria-label="Concept to explain" />
        <button className="btn btn-primary" disabled={!query.trim() || asking}>{asking ? 'Preparing explanation…' : 'Find explanation'}</button>
      </form>
      {answer && <div className="coach-answer"><strong><Lightbulb size={16} /> {answer.title}</strong><p>{answer.text}</p>
        {answer.practice && <p><b>Try this:</b> {answer.practice}</p>}
        <SourceExcerpt excerpt={answer.excerpt} pages={pages} />
        <span className="muted small">From your study material · {answer.topic}</span></div>}
    </div> : <div className="stack-sm" role="tabpanel">
      <p className="muted">{cards.length} cards · {due} ready to review</p>
      {card ? <><div className="flash-card"><span className="eyebrow">{card.topic} · Card {index + 1} of {queue.length}</span>
        <h3>{card.front}</h3>{flipped && <p>{card.back}</p>}</div>
        {!flipped ? <button className="btn btn-primary" onClick={() => setFlipped(true)}><RotateCcw size={16} /> Reveal definition</button> :
          <div className="row">{[['again', 'Again'], ['hard', 'Hard'], ['good', 'Good']].map(([v, label]) =>
            <button className="btn btn-secondary" key={v} onClick={() => rate(v)}>{label}</button>)}</div>}</> :
        cards.length ? <div className="stack-sm"><p>Review session complete.</p>
          <div><button className="btn btn-secondary" onClick={() => startCards(true)}>Practice all cards</button></div></div> :
        <p><BookOpen size={16} /> Generate a summary with key terms to create cards.</p>}
    </div>}
    {notice && <p className="small muted" role="status">{notice}</p>}
  </section>;
}
