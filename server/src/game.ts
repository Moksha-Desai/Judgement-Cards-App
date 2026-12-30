/** Kachuful rules. Pure logic: no network, no timers. */
export type Suit = 'S' | 'D' | 'C' | 'H';
export type Card = { suit: Suit; rank: number }; // rank 2..14 (14 = ace)
/** How a move looked to the others, from how long a real choice took. */
export type Mood = 'confident' | 'hesitant';
export type Play = { seat: number; card: Card; mood?: Mood };
export type Settings = {
  maxCards: number; // biggest round, lowered automatically when there are too many players
  order: 'up' | 'down' | 'updown';
  dealerRule: boolean; // the dealer may not make the bids add up to the number of tricks
  scoring: 'plus' | 'times'; // exact bid scores 10 + bid, or 10 x bid (a made zero scores 10)
  tells: boolean; // show when players hesitate or act with confidence
};
export type RoundRow = { cards: number; trump: Suit; bids: number[]; won: number[]; points: number[] };

export const TRUMPS: Suit[] = ['S', 'D', 'C', 'H'];
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 7;
export const DEFAULT_SETTINGS: Settings = { maxCards: 10, order: 'up', dealerRule: true, scoring: 'plus', tells: true };

export type Game = {
  players: number;
  settings: Settings;
  rounds: number[]; // cards dealt in each round
  round: number; // 0-based
  dealer: number;
  turn: number;
  phase: 'bidding' | 'playing' | 'over';
  hands: Card[][];
  bids: (number | null)[];
  won: number[];
  scores: number[];
  trick: Play[];
  lastTrick: { plays: Play[]; winner: number } | null;
  history: RoundRow[];
  rng: () => number;
};

export const maxCardsFor = (players: number) => Math.min(13, Math.floor(52 / players));
export const cardsInRound = (g: Game) => g.rounds[g.round];

export function checkSettings(s: Settings): Settings {
  const ok =
    s && Number.isInteger(s.maxCards) && s.maxCards >= 1 && s.maxCards <= 13 &&
    ['up', 'down', 'updown'].includes(s.order) && typeof s.dealerRule === 'boolean' && typeof s.tells === 'boolean' && ['plus', 'times'].includes(s.scoring);
  if (!ok) throw new Error('Invalid settings');
  return { maxCards: s.maxCards, order: s.order, dealerRule: s.dealerRule, scoring: s.scoring, tells: s.tells };
}

export function roundPlan(players: number, s: Settings): number[] {
  const top = Math.min(s.maxCards, maxCardsFor(players));
  const up = Array.from({ length: top }, (_, i) => i + 1);
  const down = [...up].reverse();
  return s.order === 'up' ? up : s.order === 'down' ? down : [...up, ...down.slice(1)];
}

export const pointsFor = (s: Settings, bid: number, won: number) =>
  won !== bid ? 0 : s.scoring === 'plus' || bid === 0 ? 10 + bid : 10 * bid;
export const trumpOf = (g: Game) => TRUMPS[g.round % 4];
export const sameCard = (a: Card, b: Card) => a.suit === b.suit && a.rank === b.rank;

function deal(g: Game) {
  const deck: Card[] = [];
  for (const suit of TRUMPS) for (let rank = 2; rank <= 14; rank++) deck.push({ suit, rank });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(g.rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const n = cardsInRound(g);
  g.hands = Array.from({ length: g.players }, (_, p) =>
    deck.slice(p * n, (p + 1) * n).sort((a, b) => TRUMPS.indexOf(a.suit) - TRUMPS.indexOf(b.suit) || b.rank - a.rank),
  );
  g.bids = Array(g.players).fill(null);
  g.won = Array(g.players).fill(0);
  g.trick = [];
  g.phase = 'bidding';
  g.turn = (g.dealer + 1) % g.players;
}

export function newGame(players: number, settings: Settings = DEFAULT_SETTINGS, rng: () => number = Math.random): Game {
  if (!Number.isInteger(players) || players < MIN_PLAYERS || players > MAX_PLAYERS) throw new Error('Need 3 to 7 players');
  const g: Game = {
    players, settings: checkSettings(settings), rounds: roundPlan(players, settings), round: 0, dealer: 0, turn: 0, phase: 'bidding',
    hands: [], bids: [], won: [], scores: Array(players).fill(0),
    trick: [], lastTrick: null, history: [], rng,
  };
  deal(g);
  return g;
}

/** The bid the dealer may not make, so that bids can never add up to the number of tricks. */
export function forbiddenBid(g: Game): number | null {
  if (!g.settings.dealerRule || g.phase !== 'bidding' || g.turn !== g.dealer) return null;
  const rest = cardsInRound(g) - g.bids.reduce<number>((s, b) => s + (b ?? 0), 0);
  return rest >= 0 ? rest : null;
}

export function bid(g: Game, seat: number, n: number) {
  if (g.phase !== 'bidding') throw new Error('Not bidding now');
  if (seat !== g.turn) throw new Error('Not your turn');
  if (!Number.isInteger(n) || n < 0 || n > cardsInRound(g)) throw new Error('Invalid bid');
  if (n === forbiddenBid(g)) throw new Error('Dealer cannot make the bids add up');
  g.bids[seat] = n;
  g.turn = (seat + 1) % g.players;
  if (g.bids.every((b) => b !== null)) g.phase = 'playing';
}

export function legalCards(g: Game, seat: number): Card[] {
  if (g.phase !== 'playing' || seat !== g.turn) return [];
  const hand = g.hands[seat];
  const lead = g.trick[0]?.card.suit;
  const follow = hand.filter((c) => c.suit === lead);
  return follow.length ? follow : hand;
}

export function trickWinner(plays: Play[], trump: Suit): number {
  let best = plays[0];
  for (const p of plays.slice(1)) {
    const higher = p.card.suit === best.card.suit && p.card.rank > best.card.rank;
    const trumps = p.card.suit === trump && best.card.suit !== trump;
    if (higher || trumps) best = p;
  }
  return best.seat;
}

export function play(g: Game, seat: number, card: Card) {
  if (g.phase !== 'playing') throw new Error('Not playing now');
  if (seat !== g.turn) throw new Error('Not your turn');
  const legal = legalCards(g, seat).find((c) => sameCard(c, card));
  if (!legal) throw new Error('You cannot play that card');
  g.hands[seat] = g.hands[seat].filter((c) => c !== legal);
  g.trick.push({ seat, card: legal });
  g.lastTrick = null;
  if (g.trick.length < g.players) {
    g.turn = (seat + 1) % g.players;
    return;
  }
  const winner = trickWinner(g.trick, trumpOf(g));
  g.won[winner]++;
  g.lastTrick = { plays: g.trick, winner };
  g.trick = [];
  g.turn = winner;
  if (g.hands[winner].length === 0) endRound(g);
}

function endRound(g: Game) {
  const bids = g.bids as number[];
  const points = bids.map((b, p) => pointsFor(g.settings, b, g.won[p]));
  points.forEach((pts, p) => (g.scores[p] += pts));
  g.history.push({ cards: cardsInRound(g), trump: trumpOf(g), bids: [...bids], won: [...g.won], points });
  if (g.round === g.rounds.length - 1) {
    g.phase = 'over';
    return;
  }
  g.round++;
  g.dealer = (g.dealer + 1) % g.players;
  deal(g);
}
