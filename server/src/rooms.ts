/** Rooms, seats, rejoining and stand-in bots. Independent of the network layer so it can be tested. */
import { randomInt, randomUUID } from 'node:crypto';
import * as G from './game.ts';
import { botBid, botCard, botDoubts } from './bot.ts';
import type { ClientMessage, RoomView, ServerMessage } from './protocol.ts';

export type Conn = { send: (m: ServerMessage) => void };
type Seat = { name: string; avatar: number; token: string; conn: Conn | null; standIn: boolean; left: boolean; bot: boolean; spoke: number; awayUntil: number; timer?: NodeJS.Timeout };
type Room = { code: string; seats: Seat[]; host: Seat; settings: G.Settings; game: G.Game | null; bidMoods: (G.Mood | null)[]; since: number; doubts: boolean; botTimer?: NodeJS.Timeout; expiry?: NodeJS.Timeout };

export type Options = { graceMs: number; botDelayMs: number; emptyRoomMs: number; maxRooms: number; quickMs: number; slowMs: number; reactMs: number };
const AVATARS = 8; // one more than the seats, so everyone can look different
const REACTIONS = 8; // must match TALK in the app
const BOT_NAMES = ['Ace', 'Pip', 'Duke', 'Queenie', 'Dot', 'Rook'];
const DEFAULTS: Options = { graceMs: 60_000, botDelayMs: 1_000, emptyRoomMs: 30 * 60_000, maxRooms: 2_000, quickMs: 2_500, slowMs: 8_000, reactMs: 1_500 };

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
        name: s.name, avatar: s.avatar, connected: !!s.conn || s.bot, standIn: s.standIn && !s.bot, left: s.left, bot: s.bot,
        botIn: !s.conn && !s.standIn && g ? Math.max(0, s.awayUntil - Date.now()) : null,
        bid: g?.bids[p] ?? null, bidMood: room.bidMoods[p] ?? null, won: g?.won[p] ?? 0, score: g?.scores[p] ?? 0,
      })),
      settings: room.settings,
      maxCards: G.maxCardsFor(Math.max(G.MIN_PLAYERS, room.seats.length)),
      round: g?.round ?? 0,
      totalRounds: g?.rounds.length ?? 0,
      cards: g ? G.cardsInRound(g) : 0,
      trump: g ? G.trumpOf(g) : 'S',
      dealer: g?.dealer ?? 0,
      turn: g?.turn ?? 0,
      hesitatesIn: hesitatesIn(room),
      hand: g?.hands[i] ?? [],
      legal: g ? G.legalCards(g, i) : [],
      forbiddenBid: g && g.turn === i ? G.forbiddenBid(g) : null,
      trick: g?.trick ?? [],
      lastTrick: g?.lastTrick ?? null,
      history: g?.history ?? [],
    };
  }

  /** Bids need a look at the whole hand, so they get more time than playing a card. */
  const patience = (g: G.Game) => (g.phase === 'bidding' ? 1.6 : 1);
  const hasChoice = (g: G.Game) => g.phase === 'bidding' || G.legalCards(g, g.turn).length > 1;

  function hesitatesIn(room: Room): number | null {
    const g = room.game;
    if (!g || g.phase === 'over' || !room.settings.tells || !hasChoice(g)) return null;
    const seat = room.seats[g.turn];
    if (seat.standIn) return seat.bot && room.doubts ? Math.max(0, room.since - Date.now() + opt.botDelayMs * 1.2) : null;
    return seat.conn ? Math.max(0, room.since - Date.now() + opt.slowMs * patience(g)) : null;
  }

  /** Call after the turn passes to someone. Time spent showing the last trick or round does not count as thinking. */
  function nextTurn(room: Room) {
    const g = room.game;
    if (!g || g.phase === 'over') return;
    const roundDone = g.phase === 'bidding' && g.round > 0 && g.bids.every((b) => b === null);
    const trickDone = g.phase === 'playing' && g.trick.length === 0 && g.won.some((w) => w > 0);
    if (g.phase === 'bidding' && g.bids.every((b) => b === null)) room.bidMoods = [];
    room.since = Date.now() + opt.botDelayMs * (roundDone ? 3.8 : trickDone ? 2.5 : 0);
    room.doubts = room.seats[g.turn].standIn && botDoubts(g, g.turn);
  }

  /** Make a move for a seat and note how it looked. `bot` says whether a bot was in two minds. */
  function act(room: Room, i: number, move: { bid: number } | { card: G.Card }, bot?: boolean) {
    const g = room.game!;
    const took = Date.now() - room.since;
    const rounds = g.history.length;
    const bidding = 'bid' in move;
    const choice = i === g.turn && hasChoice(g);
    const slow = bot ?? took > opt.slowMs * patience(g);
    const quick = bot === undefined ? took < opt.quickMs * patience(g) : !bot;
    if (bidding) G.bid(g, i, move.bid);
    else G.play(g, i, move.card);
    const plays = bidding ? [] : g.trick.length ? g.trick : (g.lastTrick?.plays ?? []);
    const mine = plays.find((p) => p.seat === i);
    // Quick only looks confident when it is also strong: a bid above a fair share, or a card that takes the lead.
    const bold = bidding ? move.bid > G.cardsInRound(g) / g.players : !!mine && G.trickWinner(plays, g.trick.length || g.phase === 'playing' ? G.trumpOf(g) : g.history[g.history.length - 1].trump) === i;
    const mood: G.Mood | null = !room.settings.tells || !choice ? null : slow ? 'hesitant' : quick && bold ? 'confident' : null;
    if (bidding) room.bidMoods[i] = mood;
    else if (mine && mood) mine.mood = mood;
    nextTurn(room);
    if (g.history.length > rounds) botTalk(room);
  }

  function react(room: Room, seat: Seat, id: number) {
    if (!Number.isInteger(id) || id < 0 || id >= REACTIONS) throw new Error('Unknown reaction');
    if (Date.now() - seat.spoke < opt.reactMs) return; // no spamming
    seat.spoke = Date.now();
    for (const s of room.seats) s.conn?.send({ t: 'reaction', seat: room.seats.indexOf(seat), id });
  }

  /** Bots say something now and then when a round ends, about their own result. */
  function botTalk(room: Room) {
    const g = room.game!;
    const last = g.history[g.history.length - 1];
    const bots = room.seats.filter((s) => s.bot);
    if (!last || !bots.length || Math.random() > 0.6) return;
    const seat = bots[Math.floor(Math.random() * bots.length)];
    const made = last.points[room.seats.indexOf(seat)] > 0;
    setTimeout(() => rooms.has(room.code) && room.seats.includes(seat) && react(room, seat, made ? 1 : 3), opt.botDelayMs * (0.8 + Math.random())).unref();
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
    if (room.seats[g.turn].standIn && !room.seats[g.turn].bot) room.doubts = false; // covering for a person: no tells
    const covering = !room.seats[g.turn].bot;
    const think = opt.botDelayMs * (room.doubts ? 2.6 + Math.random() * 1.4 : 0.8 + Math.random() * 0.5);
    room.botTimer = setTimeout(() => {
      const seat = g.turn;
      const move = g.phase === 'bidding' ? { bid: botBid(g, seat) } : { card: botCard(g, seat) };
      const { tells } = room.settings;
      if (covering) room.settings = { ...room.settings, tells: false };
      act(room, seat, move, room.doubts);
      room.settings = { ...room.settings, tells };
      broadcast(room);
    }, Math.max(0, room.since - Date.now()) + think);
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
    // Coming back from a dropped connection is not hesitation.
    if (room.game && room.game.turn === room.seats.indexOf(seat)) room.since = Math.max(room.since, Date.now());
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
    if (rooms.get(room.code) !== room) return; // the room has already closed
    seat.awayUntil = Date.now() + opt.graceMs;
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
    return { name, avatar: pick, token: randomUUID(), conn: null, standIn: false, left: false, bot: false, spoke: 0, awayUntil: 0 };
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
        const room: Room = { code, seats: [seat], host: seat, settings: G.DEFAULT_SETTINGS, game: null, bidMoods: [], since: 0, doubts: false };
        rooms.set(code, room);
        if (m.solo) {
          for (let i = 0; i < 3; i++) addBot(room);
          room.settings = { ...G.DEFAULT_SETTINGS, maxCards: 5 };
          room.game = G.newGame(room.seats.length, room.settings);
          nextTurn(room);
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
        nextTurn(room);
        break;
      case 'bid':
        if (!room.game) throw new Error('Game not started');
        act(room, i, { bid: m.n });
        break;
      case 'play':
        if (!room.game) throw new Error('Game not started');
        act(room, i, { card: m.card });
        break;
      case 'again':
        if (seat !== room.host) throw new Error('Only the host can restart');
        if (room.game?.phase !== 'over') throw new Error('The game is not over');
        room.game = null;
        for (const s of [...room.seats]) if (s.left || (!s.conn && !s.bot)) removeFromLobby(room, s);
        break;
      case 'react':
        return react(room, seat, m.id);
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
