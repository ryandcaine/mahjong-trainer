import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { seededRng, buildTileSet } from '../src/tiles.js';

test('the tile set has 152 tiles', () => {
  assert.equal(buildTileSet().length, 152);
});

function tileTotal(g) {
  return g.wall.length + g.discards.length +
    g.players.reduce((s, p) => s + p.concealed.length + p.exposures.reduce((a, e) => a + e.tiles.length, 0), 0);
}

test('bot-only games play to the end without breaking the rules', () => {
  let wins = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = new Game({ rng: seededRng(seed), allBots: true });
    // Charleston (bots only)
    g.charlestonPass(); g.charlestonPass(); g.charlestonPass();
    g.voteSecondCharleston(true);
    while (g.phase === 'charleston') g.charlestonPass();
    let steps = 0;
    while (g.phase !== 'over') {
      assert.equal(g.phase, 'discard');
      const p = g.current;
      const held = p.concealed.length + p.exposures.reduce((a, e) => a + e.count, 0);
      assert.equal(held, 14, 'current player should hold 14 before discarding');
      g.botTurn();
      assert.equal(tileTotal(g), 152, 'tiles should never appear or vanish');
      assert.ok(++steps < 500);
    }
    if (g.result.type === 'win') {
      wins++;
      assert.equal(g.result.payments.reduce((a, b) => a + b, 0), 0, 'payments balance');
    }
  }
  console.log(`  ${wins}/40 games ended in Mahjong`);
  assert.ok(wins > 0);
});
