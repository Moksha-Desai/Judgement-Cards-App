/** Messages shared by the server and the app. The app imports types only. */
import type { Card, Play, RoundRow, Settings, Suit } from './game.ts';
export type { Card, Play, RoundRow, Settings, Suit };

export type ClientMessage =
  | { t: 'create'; name: string; avatar?: number; solo?: boolean } // solo: start at once against bots
  | { t: 'join'; name: string; avatar?: number; code: string }
  | { t: 'resume'; code: string; token: string }
  | { t: 'settings'; settings: Settings }
  | { t: 'addBot' }
  | { t: 'removeBot'; seat: number }
  | { t: 'start' }
  | { t: 'bid'; n: number }
  | { t: 'play'; card: Card }
  | { t: 'again' }
  | { t: 'leave' }
  | { t: 'ping' };

export type PlayerView = {
  name: string;
  avatar: number; // which character, 0 to 7
  connected: boolean;
  standIn: boolean; // a bot is covering for a person who dropped out
  bot: boolean; // a bot the host added
  bid: number | null;
  won: number;
  score: number;
};

export type RoomView = {
  code: string;
  you: number;
  host: number;
  phase: 'lobby' | 'bidding' | 'playing' | 'over';
  players: PlayerView[];
  settings: Settings;
  maxCards: number; // most cards possible with this many players
  round: number;
  totalRounds: number;
  cards: number;
  trump: Suit;
  dealer: number;
  turn: number;
  hand: Card[];
  legal: Card[];
  forbiddenBid: number | null;
  trick: Play[];
  lastTrick: { plays: Play[]; winner: number } | null;
  history: RoundRow[];
};

export type ServerMessage =
  | { t: 'joined'; code: string; token: string }
  | { t: 'state'; view: RoomView }
  | { t: 'error'; message: string }
  | { t: 'gone' }
  | { t: 'pong' };
