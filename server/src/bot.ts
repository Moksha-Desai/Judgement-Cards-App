/** A simple computer player. It only sees what a person in that seat would see. */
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

/** True when the bot's decision really is a close one, so its pauses tell you something. */
export function botDoubts(g: Game, seat: number): boolean {
  const trump = trumpOf(g);
  if (g.phase === 'bidding') {
    const maybe = g.hands[seat].filter((c) => (c.suit === trump ? c.rank >= 8 && c.rank <= 11 : c.rank === 13 || c.rank === 12)).length;
    return maybe >= Math.max(1, Math.ceil(g.hands[seat].length / 3));
  }
  const legal = legalCards(g, seat);
  const need = (g.bids[seat] ?? 0) - g.won[seat];
  const last = g.trick.length === g.players - 1;
  if (legal.length < 2 || need <= 0 || last) return false;
  const card = botCard(g, seat);
  const winning = trickWinner([...g.trick, { seat, card }], trump) === seat;
  return winning && card.rank < 13;
}
