// Match excerpts against extracted pages before displaying a page reference.
export function findSourcePage(pages, excerpt) {
  const normalize = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const needle = normalize(excerpt);
  if (needle.length < 12) return null;
  const page = (pages || []).find((p) => normalize(p.text).includes(needle));
  return page ? { page: page.page, text: page.text } : null;
}

export function makeCards(summary) {
  const seen = new Set();
  return (summary?.key_terms || []).filter((term) => {
    const key = String(term.term || '').trim().toLowerCase();
    if (!key || !term.definition?.trim() || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((term) => ({ id: term.term.toLowerCase().trim(), front: term.term,
    back: term.definition, topic: term.topic || 'General' }));
}

export function scheduleCard(previous, rating, now = Date.now()) {
  const day = 86400000;
  const interval = rating === 'again' ? 0 : rating === 'hard' ? 1 :
    Math.min(30, Math.max(3, (previous?.interval || 1) * 2));
  return { interval, due: now + (interval ? interval * day : 10 * 60000),
    reviews: (previous?.reviews || 0) + 1 };
}

export function readCardSchedule(docId) {
  try { return JSON.parse(localStorage.getItem(`studysync_cards_${docId}`) || '{}'); }
  catch { return {}; }
}

export function saveCardSchedule(docId, data) {
  try { localStorage.setItem(`studysync_cards_${docId}`, JSON.stringify(data)); return true; }
  catch { return false; }
}
