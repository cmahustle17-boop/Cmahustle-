import test from 'node:test';
import assert from 'node:assert/strict';
import { REVISION_CARDS } from '../data/revisionCards';
import {
  filterRevisionCards,
  normalizeCardProgress,
  toggleCardId,
} from './revisionCards';

test('REVISION_CARDS dataset covers both Foundation and Intermediate with valid fields', () => {
  assert.ok(REVISION_CARDS.length >= 20);
  const fndCount = REVISION_CARDS.filter((c) => c.level === 'Foundation').length;
  const intCount = REVISION_CARDS.filter((c) => c.level === 'Intermediate').length;
  assert.ok(fndCount >= 10);
  assert.ok(intCount >= 10);

  const ids = new Set<string>();
  for (const card of REVISION_CARDS) {
    assert.ok(card.id && !ids.has(card.id), `Duplicate or empty id: ${card.id}`);
    ids.add(card.id);
    assert.ok(card.title.trim().length > 0);
    assert.ok(card.formulaOrRule.trim().length > 0);
    assert.ok(card.points.length >= 2);
  }
});

test('filterRevisionCards filters accurately by level, category, search query, and savedIds', () => {
  const formulas = filterRevisionCards(REVISION_CARDS, {
    level: 'Intermediate',
    category: 'Formula',
  });
  assert.ok(formulas.length >= 4);
  assert.ok(formulas.every((c) => c.level === 'Intermediate' && c.category === 'Formula'));

  const eoqMatches = filterRevisionCards(REVISION_CARDS, { query: 'EOQ' });
  assert.equal(eoqMatches.length, 1);
  assert.equal(eoqMatches[0].paperCode, 'Paper 8');

  const gstMatches = filterRevisionCards(REVISION_CARDS, { query: '17(5)' });
  assert.equal(gstMatches.length, 1);
  assert.equal(gstMatches[0].paperCode, 'Paper 7');

  const savedOnly = filterRevisionCards(REVISION_CARDS, {
    savedOnly: true,
    savedIds: ['int-p8-eoq-stock-levels', 'fnd-p3-ci-annuity'],
  });
  assert.equal(savedOnly.length, 2);
});

test('toggleCardId and normalizeCardProgress manage bookmarks and revised states cleanly', () => {
  let saved: string[] = [];
  saved = toggleCardId(saved, 'card-a');
  assert.deepEqual(saved, ['card-a']);
  saved = toggleCardId(saved, 'card-b');
  assert.deepEqual(saved, ['card-a', 'card-b']);
  saved = toggleCardId(saved, 'card-a');
  assert.deepEqual(saved, ['card-b']);

  const normalized = normalizeCardProgress({
    savedIds: ['a', 'a', '', 123],
    revisedIds: ['b', 'b'],
  });
  assert.deepEqual(normalized, { savedIds: ['a'], revisedIds: ['b'] });
});
