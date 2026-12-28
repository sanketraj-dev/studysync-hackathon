import React, { useState } from 'react';
import { findSourcePage } from '../learningTools';

export default function SourceExcerpt({ excerpt, pages }) {
  const [open, setOpen] = useState(false);
  if (!excerpt) return null;
  const match = findSourcePage(pages, excerpt);
  const words = excerpt.trim().split(/\s+/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${words.join('\\s+')})`, 'i');
  const parts = match ? match.text.split(regex) : [];
  return <div className="excerpt-box source-excerpt">
    <div>Source{match ? ` · Page ${match.page}` : ''}: “{excerpt}”</div>
    {match && <><button className="source-link" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide page context' : 'Highlight in page text'}</button>
      {open && <div className="source-context">{parts.map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part)}</div>}</>}
  </div>;
}
