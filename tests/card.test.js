import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRACTICE_CARD, PRACTICE_CARD_TEXT, parseCard } from '../src/card.js';
import { buildTargets, findWin, bestDeficiency } from '../src/hands.js';

const T = buildTargets(PRACTICE_CARD);
const hand = (id) => PRACTICE_CARD.find((h) => h.id === id);
const winId = (tiles, exp = []) => findWin(tiles, exp, T)?.hand.text ?? null;

test('the practice card parses with no errors', () => {
  const { errors } = parseCard(PRACTICE_CARD_TEXT);
  assert.deepEqual(errors, []);
  assert.ok(PRACTICE_CARD.length >= 20);
});

test('every practice hand can actually be won', () => {
  for (const h of PRACTICE_CARD) assert.ok(T.some((t) => t.hand === h), h.text);
});

test('recognises a natural winning hand', () => {
  assert.equal(winId(['F','F','b2','b2','b2','b2','b4','b4','b6','b6','b6','b6','b8','b8']), 'FF 2222g 44g 6666g 88g');
});

test('jokers can fill a kong but not a pair', () => {
  assert.equal(winId(['F','F','b2','b2','b2','J','b4','b4','b6','b6','J','J','b8','b8']), 'FF 2222g 44g 6666g 88g');
  assert.equal(winId(['F','F','b2','b2','b2','b2','b4','J','b6','b6','b6','b6','b8','b8']), null);
});

test('year hand: 2026 uses Soap as zero and repeats the 2', () => {
  // FF 2026g 2026r 2222b  ->  Bams 2,0,2,6 + Craks 2,0,2,6 + kong of Dot 2s
  const tiles = ['F','F','b2','b2','WD','b6','c2','c2','WD','c6','d2','d2','d2','d2'];
  assert.equal(winId(tiles), 'FF 2026g 2026r 2222b');
  // a joker can't replace a single
  const withJoker = tiles.slice(); withJoker[4] = 'J';
  assert.equal(winId(withJoker), null);
});

test('singles: NEWS + dragons', () => {
  const tiles = ['N','E','W','S','GD','GD','GD','RD','RD','RD','WD','WD','WD','WD'];
  assert.equal(winId(tiles), 'NEWS DDDg DDDr DDDDb');
});

test('shift: a run works for any starting number', () => {
  const tiles = ['d4','d4','d5','d5','d5','d6','d6','d6','d6','d7','d7','d7','d8','d8'];
  assert.equal(winId(tiles), '11g 222g 3333g 444g 55g');
});

test('one-suit-ok: two colors may be the same suit', () => {
  const twoSuits = ['F','F','b2','b2','b4','b4','b4','c6','c6','c6','c6','c8','c8','c8'];
  const oneSuit = ['F','F','b2','b2','b4','b4','b4','b6','b6','b6','b6','b8','b8','b8'];
  assert.equal(winId(twoSuits), 'FF 22g 444g 6666r 888r');
  assert.equal(winId(oneSuit), 'FF 22g 444g 6666r 888r');
});

test('x/y variables are different numbers', () => {
  // FF xxxxg xxxxr yyyyb  (x odd, y even)
  assert.equal(winId(['F','F','b3','b3','b3','b3','c3','c3','c3','c3','d8','d8','d8','d8']), 'FF xxxxg xxxxr yyyyb');
  assert.equal(winId(['F','F','b3','b3','b3','b3','c3','c3','c3','c3','d7','d7','d7','d7']), null); // 7 isn't even
  const { hands } = parseCard('FF xxxxg xxxxr yyyyg | | X30');
  const t = buildTargets(hands);
  assert.equal(findWin(['F','F','b3','b3','b3','b3','c3','c3','c3','c3','b3','J','J','J'], [], t), null);
});

test('matching dragon follows the color', () => {
  const { hands } = parseCard('FFFFF 11111g DDDDg | | X40 | shift');
  const t = buildTargets(hands);
  // Bams go with the Green Dragon...
  assert.ok(findWin(['F','F','F','F','F','b5','b5','b5','b5','J','GD','GD','GD','GD'], [], t));
  // ...not the Red one
  assert.equal(findWin(['F','F','F','F','F','b5','b5','b5','b5','J','RD','RD','RD','RD'], [], t), null);
  // A dragon in a DIFFERENT color than the numbers is an "opposite" dragon
  const opp = buildTargets(parseCard('FFFFF 11111g DDDDr | | X40 | shift').hands);
  assert.ok(findWin(['F','F','F','F','F','b5','b5','b5','b5','J','RD','RD','RD','RD'], [], opp));
  assert.equal(findWin(['F','F','F','F','F','b5','b5','b5','b5','J','GD','GD','GD','GD'], [], opp), null);
});

test('exposures must match a group on the hand', () => {
  const exposures = [{ tile: 'N', count: 4, tiles: ['N','N','N','J'] }];
  assert.equal(winId(['E','E','E','W','W','W','S','S','S','S'], exposures), 'NNNN EEE WWW SSSS');
  const wrong = [{ tile: 'N', count: 3, tiles: ['N','N','N'] }];
  assert.equal(winId(['E','E','E','W','W','W','S','S','S','S','J'], wrong), null);
});

test('concealed hands cannot have exposures', () => {
  const sp = ['N','N','E','E','W','W','S','S','b5','b5','c5','c5','d5','d5'];
  assert.equal(winId(sp), 'NN EE WW SS 11g 11r 11b');
  assert.equal(bestDeficiency(sp.slice(3), [{ tile: 'b5', count: 3, tiles: ['b5','b5','b5'] }], T.filter((t) => t.hand.concealed)), Infinity);
});

test('the checker explains mistakes with line numbers', () => {
  const { hands, errors } = parseCard([
    '[Test]',
    'FF 2222g 44g 6666g 88g | Any 1 Suit | X25',  // fine
    'FF 2222g 44g 6666g 8g | Any 1 Suit | X25',   // 13 tiles
    'FF 2222 44g 6666g 88g | Any 1 Suit | X25',   // no color
    'FF 2222g 44g 6666g 88g | Any 1 Suit | 25',   // bad value
    'NNNNg EEE WWW SSSS | | X25',                 // colored wind
    'FF 2222g 44g 6666g 88g | Any 1 Suit',        // missing value
    '11g 222g 3333g 444g 55g | x | X25 | slide',  // unknown rule
  ].join('\n'));
  assert.equal(hands.length, 1);
  assert.deepEqual(errors.map((e) => e.line), [3, 4, 5, 6, 7, 8]);
  assert.match(errors[0].message, /13 tiles/);
  assert.match(errors[1].message, /color/);
  assert.match(errors[2].message, /X25 or C30/);
  assert.match(errors[3].message, /don't have a color/);
  assert.match(errors[5].message, /Unknown rule/);
});
