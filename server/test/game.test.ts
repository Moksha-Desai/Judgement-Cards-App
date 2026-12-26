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
  const g = G.newGame(3, 5);
  G.bid(g, 1, 2);
  G.bid(g, 2, 1);
  assert.equal(G.forbiddenBid(g), 2);
  assert.throws(() => G.bid(g, 0, 2));
  G.bid(g, 0, 3);
  assert.equal(g.phase, 'playing');
});

test('must follow suit and play in turn', () => {
  const g = G.newGame(3, 2);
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
      const start = G.maxStartCards(players);
      const g = G.newGame(players, start);
      let moves = 0;
      while (g.phase !== 'over') {
        assert.ok(moves++ < 2000);
        if (g.phase === 'bidding') G.bid(g, g.turn, botBid(g, g.turn));
        else G.play(g, g.turn, botCard(g, g.turn));
      }
      assert.equal(g.history.length, start);
      for (const r of g.history) {
        assert.equal(r.won.reduce((a, b) => a + b), r.cards);
        assert.notEqual(r.bids.reduce((a, b) => a + b), r.cards);
      }
      g.scores.forEach((s, p) => assert.equal(s, g.history.reduce((a, r) => a + r.points[p], 0)));
    }
  }
});
