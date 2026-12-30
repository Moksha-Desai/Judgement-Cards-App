import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/game.ts';
import { botBid, botCard } from '../src/bot.ts';

const c = (suit: G.Suit, rank: number) => ({ suit, rank });

test('trick winner: trump beats led suit, off-suit never wins', () => {
  assert.equal(G.trickWinner([{ seat: 0, card: c('D', 14) }, { seat: 1, card: c('S', 2) }], 'S'), 1);
  assert.equal(G.trickWinner([{ seat: 0, card: c('D', 3) }, { seat: 1, card: c('H', 14) }], 'S'), 0);
  assert.equal(G.trickWinner([{ seat: 0, card: c('D', 3) }, { seat: 1, card: c('D', 4) }], 'S'), 1);
});

test('dealer cannot make bids add up', () => {
  const g = G.newGame(3, { ...G.DEFAULT_SETTINGS, maxCards: 5, order: 'down' });
  G.bid(g, 1, 2);
  G.bid(g, 2, 1);
  assert.equal(G.forbiddenBid(g), 2);
  assert.throws(() => G.bid(g, 0, 2));
  G.bid(g, 0, 3);
  assert.equal(g.phase, 'playing');
});

test('must follow suit and play in turn', () => {
  const g = G.newGame(3, { ...G.DEFAULT_SETTINGS, maxCards: 2, order: 'down' });
  g.hands = [[c('H', 2)], [c('D', 5), c('H', 9)], [c('D', 7), c('C', 3)]];
  g.phase = 'playing';
  g.turn = 2;
  assert.throws(() => G.play(g, 0, c('H', 2)));
  G.play(g, 2, c('D', 7));
  g.turn = 1;
  assert.deepEqual(G.legalCards(g, 1), [c('D', 5)]);
  assert.throws(() => G.play(g, 1, c('H', 9)));
});

test('many full games finish with consistent scores', () => {
  for (let players = 3; players <= 7; players++) {
    for (let run = 0; run < 200; run++) {
      const order = (['up', 'down', 'updown'] as const)[run % 3];
      const settings: G.Settings = { maxCards: 13, order, dealerRule: run % 2 === 0, scoring: run % 5 ? 'plus' : 'times', tells: true };
      const g = G.newGame(players, settings);
      let moves = 0;
      while (g.phase !== 'over') {
        assert.ok(moves++ < 2000);
        if (g.phase === 'bidding') G.bid(g, g.turn, botBid(g, g.turn));
        else G.play(g, g.turn, botCard(g, g.turn));
      }
      assert.equal(g.history.length, G.roundPlan(players, settings).length);
      for (const r of g.history) {
        assert.equal(r.won.reduce((a, b) => a + b), r.cards);
        if (settings.dealerRule) assert.notEqual(r.bids.reduce((a, b) => a + b), r.cards);
      }
      g.scores.forEach((s, p) => assert.equal(s, g.history.reduce((a, r) => a + r.points[p], 0)));
    }
  }
});

test('round order and card limits', () => {
  const s = G.DEFAULT_SETTINGS;
  assert.deepEqual(G.roundPlan(4, s), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(G.roundPlan(5, s).at(-1), 10);
  assert.equal(G.roundPlan(6, s).at(-1), 8);
  assert.equal(G.roundPlan(7, s).at(-1), 7);
  assert.deepEqual(G.roundPlan(4, { ...s, maxCards: 3, order: 'updown' }), [1, 2, 3, 2, 1]);
});

test('scoring and settings validation', () => {
  const plus = G.DEFAULT_SETTINGS;
  const times: G.Settings = { ...plus, scoring: 'times' };
  assert.deepEqual([G.pointsFor(plus, 3, 3), G.pointsFor(plus, 0, 0), G.pointsFor(plus, 3, 2)], [13, 10, 0]);
  assert.deepEqual([G.pointsFor(times, 3, 3), G.pointsFor(times, 0, 0), G.pointsFor(times, 3, 4)], [30, 10, 0]);
  assert.throws(() => G.checkSettings({ ...plus, maxCards: 99 }));
  assert.throws(() => G.checkSettings(null as never));
});
