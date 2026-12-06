import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRACTICE_CARD } from '../src/card.js';
import { TARGETS, findWin, bestDeficiency } from '../src/hands.js';

test('every hand on the practice card has exactly 14 tiles', () => {
  for (const hand of PRACTICE_CARD) {
    const total = hand.groups.reduce((s, g) => s + g.count, 0);
    assert.equal(total, 14, `${hand.id} has ${total} tiles`);
  }
});

test('hand ids are unique', () => {
  const ids = PRACTICE_CARD.map((h) => h.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every hand resolves to at least one target', () => {
  for (const hand of PRACTICE_CARD) {
    assert.ok(TARGETS.some((t) => t.hand === hand), hand.id);
  }
});

test('recognises a natural winning hand', () => {
  // ev1 in Bams: FF 2222 44 6666 88
  const tiles = ['F','F','b2','b2','b2','b2','b4','b4','b6','b6','b6','b6','b8','b8'];
  assert.equal(findWin(tiles).hand.id, 'ev1');
});

test('jokers can fill a kong but not a pair', () => {
  const withJokerInKong = ['F','F','b2','b2','b2','J','b4','b4','b6','b6','J','J','b8','b8'];
  assert.equal(findWin(withJokerInKong).hand.id, 'ev1');
  const withJokerInPair = ['F','F','b2','b2','b2','b2','b4','J','b6','b6','b6','b6','b8','b8'];
  assert.equal(findWin(withJokerInPair), null);
});

test('exposures must match a group on the hand', () => {
  const exposures = [{ tile: 'N', count: 4, tiles: ['N','N','N','J'] }];
  const concealed = ['E','E','E','W','W','W','S','S','S','S'];
  assert.equal(findWin(concealed, exposures).hand.id, 'wd1');
  // Same tiles, but the North group exposed as a pung instead of a kong: no hand fits.
  const wrong = [{ tile: 'N', count: 3, tiles: ['N','N','N'] }];
  assert.equal(findWin(['E','E','E','W','W','W','S','S','S','S','J'], wrong), null);
});

test('concealed hands cannot have exposures', () => {
  // A natural sp2 hand wins concealed...
  const sp2 = ['N','N','E','E','W','W','S','S','b5','b5','c5','c5','d5','d5'];
  assert.equal(findWin(sp2).hand.id, 'sp2');
  // ...but with the Norths "exposed" it is not allowed.
  const exposures = [{ tile: 'N', count: 2, tiles: ['N','N'] }];
  assert.equal(findWin(sp2.slice(2), exposures), null);
});

test('a run hand works for any starting number', () => {
  // cr1 in Dots starting at 4: 44 555 6666 777 88
  const tiles = ['d4','d4','d5','d5','d5','d6','d6','d6','d6','d7','d7','d7','d8','d8'];
  assert.equal(findWin(tiles).hand.id, 'cr1');
});
