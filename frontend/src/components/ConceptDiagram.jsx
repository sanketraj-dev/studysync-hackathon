import React, { useState } from 'react';
import { Network } from 'lucide-react';
import StudyIllustration from './StudyIllustration';
import SourceExcerpt from './SourceExcerpt';

export default function ConceptDiagram({ summary, pages }) {
  const sections = summary?.sections || [];
  const [sectionIndex, setSectionIndex] = useState(0);
  const [selected, setSelected] = useState(0);
  const section = sections[sectionIndex] || sections[0];
  if (!section) return null;
  const points = (section.key_points || []).filter(Boolean).slice(0, 5);
  const terms = (summary.key_terms || []).filter(t =>
    t.topic?.trim().toLowerCase() === section.heading.trim().toLowerCase()).slice(0, 5);
  const nodes = terms.length ? terms.map(t => ({ label: t.term, detail: t.definition })) :
    points.map((p, i) => ({ label: 'Key point ' + (i + 1), detail: p }));
  const active = nodes[selected] || nodes[0];
  return <section className="card visual-study">
    <div className="visual-study-header">
      <div><span className="eyebrow">Visual study guide</span><h2><Network size={20}/> Concept map</h2>
        <p className="muted small">Explore the chapter’s topics and their related terms or takeaways.</p></div>
      <StudyIllustration />
    </div>
    <label className="visual-select">Chapter section
      <select className="input-field" value={sectionIndex} onChange={e => { setSectionIndex(Number(e.target.value)); setSelected(0); }}>
        {sections.map((s, i) => <option key={i} value={i}>{s.heading}</option>)}
      </select>
    </label>
    {nodes.length > 0 && <>
      <div className="concept-map" aria-label="Section concept map">
        <div className="map-root">{section.heading}</div>
        <div className="map-connector" aria-hidden="true"/>
        <div className="map-nodes">{nodes.map((n, i) =>
          <button key={i} className={'map-node' + (selected === i ? ' is-selected' : '')}
            aria-pressed={selected === i} onClick={() => setSelected(i)}>{n.label}</button>)}</div>
      </div>
      <div className="map-detail" aria-live="polite"><strong>{active.label}</strong><p>{active.detail}</p></div>
    </>}
    <SourceExcerpt excerpt={section.source_excerpt} pages={pages} />
  </section>;
}
