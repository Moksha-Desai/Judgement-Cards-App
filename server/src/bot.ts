/** A simple stand-in for a player who has dropped out. It only sees what that player would see. */
import { type Card, type Game, cardsInRound, forbiddenBid, legalCards, trickWinner, trumpOf } from './game.ts';

export function botBid(g: Game, seat: number): number {
  const trump = trumpOf(g);
  const strong = g.hands[seat].filter((c) => c.rank === 14 || (c.suit === trump && c.rank >= 11)).length;
  let n = Math.min(strong, cardsInRound(g));
  if (n === forbiddenBid(g)) n = n > 0 ? n - 1 : n + 1;
  return n;
}

export function botCard(g: Game, seat: number): Card {
  const legal = [...legalCards(g, seat)].sort((a, b) => a.rank - b.rank);
  const trump = trumpOf(g);
  const wins = (card: Card) => trickWinner([...g.trick, { seat, card }], trump) === seat;
  if (g.won[seat] < (g.bids[seat] ?? 0)) {
    const winners = legal.filter(wins);
    return winners.length ? winners[winners.length - 1] : legal[0];
  }
  const losers = legal.filter((c) => !wins(c));
  return losers.length ? losers[losers.length - 1] : legal[0];
}
