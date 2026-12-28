import test from 'node:test';
import assert from 'node:assert/strict';
import { findSourcePage, makeCards, scheduleCard } from '../src/learningTools.js';

test('page references require an actual normalized excerpt match', () => {
  const pages = [{ page: 2, text: 'A primary key\nidentifies a record.' }];
  assert.equal(findSourcePage(pages, 'primary key identifies a record').page, 2);
  assert.equal(findSourcePage(pages, 'An invented statement'), null);
  assert.equal(findSourcePage(pages, 'key'), null);
});

test('cards deduplicate terms and skip empty definitions', () => {
  const cards = makeCards({ key_terms: [
    { term: 'TCP', definition: 'Reliable transport' },
    { term: 'tcp', definition: 'Duplicate' }, { term: 'UDP', definition: '' },
  ] });
  assert.equal(cards.length, 1);
  assert.equal(cards[0].id, 'tcp');
});

test('review ratings schedule future reviews', () => {
  assert.equal(scheduleCard(null, 'again', 0).due, 600000);
  assert.equal(scheduleCard(null, 'hard', 0).due, 86400000);
  assert.equal(scheduleCard({ interval: 20, reviews: 2 }, 'good', 0).interval, 30);
});
