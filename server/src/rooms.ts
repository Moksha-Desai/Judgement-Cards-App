/** Rooms, seats, rejoining and stand-in bots. Independent of the network layer so it can be tested. */
import { randomInt, randomUUID } from 'node:crypto';
import * as G from './game.ts';
import { botBid, botCard } from './bot.ts';
import type { ClientMessage, RoomView, ServerMessage } from './protocol.ts';

export type Conn = { send: (m: ServerMessage) => void };
type Seat = { name: string; avatar: number; token: string; conn: Conn | null; standIn: boolean; left: boolean; bot: boolean; timer?: NodeJS.Timeout };
type Room = { code: string; seats: Seat[]; host: Seat; settings: G.Settings; game: G.Game | null; botTimer?: NodeJS.Timeout; expiry?: NodeJS.Timeout };

export type Options = { graceMs: number; botDelayMs: number; emptyRoomMs: number; maxRooms: number };
const AVATARS = 8; // one more than the seats, so everyone can look different
const BOT_NAMES = ['Ace', 'Pip', 'Duke', 'Queenie', 'Dot', 'Rook'];
const DEFAULTS: Options = { graceMs: 60_000, botDelayMs: 1_000, emptyRoomMs: 30 * 60_000, maxRooms: 2_000 };

export function createHub(options: Partial<Options> = {}) {
  const opt = { ...DEFAULTS, ...options };
  const rooms = new Map<string, Room>();
  const where = new Map<Conn, { room: Room; seat: Seat }>();

  function view(room: Room, seat: Seat): RoomView {
    const i = room.seats.indexOf(seat);
    const g = room.game;
    return {
      code: room.code,
      you: i,
      host: room.seats.indexOf(room.host),
      phase: g ? g.phase : 'lobby',
      players: room.seats.map((s, p) => ({
        name: s.name, avatar: s.avatar, connected: !!s.conn || s.bot, standIn: s.standIn && !s.bot, bot: s.bot,
        bid: g?.bids[p] ?? null, won: g?.won[p] ?? 0, score: g?.scores[p] ?? 0,
      })),
      settings: room.settings,
      maxCards: G.maxCardsFor(Math.max(G.MIN_PLAYERS, room.seats.length)),
      round: g?.round ?? 0,
      totalRounds: g?.rounds.length ?? 0,
      cards: g ? G.cardsInRound(g) : 0,
      trump: g ? G.trumpOf(g) : 'S',
      dealer: g?.dealer ?? 0,
      turn: g?.turn ?? 0,
      hand: g?.hands[i] ?? [],
      legal: g ? G.legalCards(g, i) : [],
      forbiddenBid: g && g.turn === i ? G.forbiddenBid(g) : null,
      trick: g?.trick ?? [],
      lastTrick: g?.lastTrick ?? null,
      history: g?.history ?? [],
    };
  }

  function broadcast(room: Room) {
    for (const s of room.seats) s.conn?.send({ t: 'state', view: view(room, s) });
    scheduleBot(room);
  }

  /** Play for a stand-in, but only while at least one real person is watching. */
  function scheduleBot(room: Room) {
    clearTimeout(room.botTimer);
    const g = room.game;
    if (!g || g.phase === 'over' || !room.seats[g.turn].standIn || !room.seats.some((s) => s.conn)) return;
    // Pause after a finished trick or round, so people can see what happened.
    const trickDone = g.phase === 'playing' && g.trick.length === 0 && g.won.some((w) => w > 0);
    const roundDone = g.phase === 'bidding' && g.round > 0 && g.bids.every((b) => b === null);
    room.botTimer = setTimeout(() => {
      const seat = g.turn;
      if (g.phase === 'bidding') G.bid(g, seat, botBid(g, seat));
      else G.play(g, seat, botCard(g, seat));
      broadcast(room);
    }, opt.botDelayMs * (roundDone ? 4 : trickDone ? 2.6 : 1));
  }

  function destroy(room: Room) {
    clearTimeout(room.botTimer);
    clearTimeout(room.expiry);
    room.seats.forEach((s) => clearTimeout(s.timer));
    rooms.delete(room.code);
  }

  function pickHost(room: Room) {
    if (room.host.conn && room.seats.includes(room.host)) return;
    room.host = room.seats.find((s) => s.conn) ?? room.seats.find((s) => !s.left && !s.bot) ?? room.seats[0];
  }

  function removeFromLobby(room: Room, seat: Seat) {
    clearTimeout(seat.timer);
    room.seats.splice(room.seats.indexOf(seat), 1);
    if (!room.seats.some((s) => !s.bot)) return destroy(room);
    pickHost(room);
    broadcast(room);
  }

  function watchEmpty(room: Room) {
    clearTimeout(room.expiry);
    if (!room.seats.some((s) => s.conn)) room.expiry = setTimeout(() => destroy(room), opt.emptyRoomMs);
  }

  function attach(conn: Conn, room: Room, seat: Seat) {
    if (seat.conn) where.delete(seat.conn);
    clearTimeout(seat.timer);
    clearTimeout(room.expiry);
    seat.conn = conn;
    seat.standIn = false;
    where.set(conn, { room, seat });
    pickHost(room);
    conn.send({ t: 'joined', code: room.code, token: seat.token });
    broadcast(room);
  }

  function disconnect(conn: Conn) {
    const at = where.get(conn);
    if (!at) return;
    where.delete(conn);
    const { room, seat } = at;
    seat.conn = null;
    seat.timer = setTimeout(() => {
      if (!room.game) return removeFromLobby(room, seat);
      seat.standIn = true;
      pickHost(room);
      broadcast(room);
    }, opt.graceMs);
    pickHost(room);
    watchEmpty(room);
    broadcast(room);
  }

  function leave(conn: Conn) {
    const at = where.get(conn);
    if (!at) return;
    where.delete(conn);
    const { room, seat } = at;
    seat.conn = null;
    seat.token = '';
    if (!room.game) {
      removeFromLobby(room, seat);
    } else {
      seat.left = true;
      if (room.seats.every((s) => s.left || s.bot)) return destroy(room);
      seat.standIn = true;
      pickHost(room);
      broadcast(room);
    }
    if (rooms.has(room.code)) watchEmpty(room);
  }

  const cleanName = (name: unknown) => (typeof name === 'string' ? name.trim().slice(0, 14) : '');

  function newSeat(room: Room | null, rawName: unknown, wanted?: unknown): Seat {
    let name = cleanName(rawName);
    if (!name) throw new Error('Enter your name');
    const taken = new Set(room?.seats.map((s) => s.name));
    for (let n = 2, base = name; taken.has(name); n++) name = `${base} ${n}`;
    const used = new Set(room?.seats.map((s) => s.avatar));
    const free = Array.from({ length: AVATARS }, (_, i) => i).filter((i) => !used.has(i));
    const pick = Number.isInteger(wanted) && free.includes(wanted as number) ? (wanted as number) : free[randomInt(free.length)];
    return { name, avatar: pick, token: randomUUID(), conn: null, standIn: false, left: false, bot: false };
  }

  function addBot(room: Room) {
    if (room.seats.length >= G.MAX_PLAYERS) throw new Error('The table is full');
    const taken = new Set(room.seats.map((s) => s.name));
    const seat = newSeat(room, BOT_NAMES.find((n) => !taken.has(n)) ?? 'Bot');
    room.seats.push({ ...seat, token: '', standIn: true, bot: true });
  }

  function handle(conn: Conn, m: ClientMessage) {
    if (m.t === 'ping') return conn.send({ t: 'pong' });
    if (m.t === 'create' || m.t === 'join' || m.t === 'resume') {
      if (where.has(conn)) throw new Error('You are already in a room');
      if (m.t === 'create') {
        if (rooms.size >= opt.maxRooms) throw new Error('Server is full, try later');
        const seat = newSeat(null, m.name, m.avatar);
        let code = '';
        do code = String(randomInt(100000, 1000000));
        while (rooms.has(code));
        const room: Room = { code, seats: [seat], host: seat, settings: G.DEFAULT_SETTINGS, game: null };
        rooms.set(code, room);
        if (m.solo) {
          for (let i = 0; i < 3; i++) addBot(room);
          room.settings = { ...G.DEFAULT_SETTINGS, maxCards: 5 };
          room.game = G.newGame(room.seats.length, room.settings);
        }
        return attach(conn, room, seat);
      }
      const room = rooms.get(String(m.code));
      if (m.t === 'resume') {
        const seat = room?.seats.find((s) => s.token !== '' && s.token === m.token);
        if (!room || !seat) return conn.send({ t: 'gone' });
        return attach(conn, room, seat);
      }
      if (!room) throw new Error('No room with that code');
      if (room.game) throw new Error('That game has already started');
      if (room.seats.length >= G.MAX_PLAYERS) throw new Error('Room is full');
      const seat = newSeat(room, m.name, m.avatar);
      room.seats.push(seat);
      return attach(conn, room, seat);
    }

    const at = where.get(conn);
    if (!at) throw new Error('You are not in a room');
    const { room, seat } = at;
    const i = room.seats.indexOf(seat);
    switch (m.t) {
      case 'settings':
        if (seat !== room.host) throw new Error('Only the host can change the rules');
        if (room.game) throw new Error('Game already started');
        room.settings = G.checkSettings(m.settings);
        break;
      case 'addBot':
        if (seat !== room.host) throw new Error('Only the host can add bots');
        if (room.game) throw new Error('Game already started');
        addBot(room);
        break;
      case 'removeBot':
        if (seat !== room.host) throw new Error('Only the host can remove bots');
        if (room.game) throw new Error('Game already started');
        if (!room.seats[m.seat]?.bot) throw new Error('That seat is not a bot');
        room.seats.splice(m.seat, 1);
        break;
      case 'start':
        if (seat !== room.host) throw new Error('Only the host can start');
        if (room.game) throw new Error('Game already started');
        room.game = G.newGame(room.seats.length, room.settings);
        break;
      case 'bid':
        if (!room.game) throw new Error('Game not started');
        G.bid(room.game, i, m.n);
        break;
      case 'play':
        if (!room.game) throw new Error('Game not started');
        G.play(room.game, i, m.card);
        break;
      case 'again':
        if (seat !== room.host) throw new Error('Only the host can restart');
        if (room.game?.phase !== 'over') throw new Error('The game is not over');
        room.game = null;
        for (const s of [...room.seats]) if (s.left || (!s.conn && !s.bot)) removeFromLobby(room, s);
        break;
      case 'leave':
        return leave(conn);
      default:
        throw new Error('Unknown message');
    }
    broadcast(room);
  }

  return {
    handle(conn: Conn, m: ClientMessage) {
      try {
        handle(conn, m);
      } catch (e) {
        conn.send({ t: 'error', message: e instanceof Error ? e.message : 'Something went wrong' });
      }
    },
    disconnect,
    close: () => [...rooms.values()].forEach(destroy),
    size: () => rooms.size,
  };
}
