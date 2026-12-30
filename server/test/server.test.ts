import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import type { AddressInfo } from 'node:net';
import WebSocket from 'ws';
import { startServer } from '../src/server.ts';
import type { ClientMessage, RoomView, ServerMessage } from '../src/protocol.ts';

async function client(url: string) {
  const ws = new WebSocket(url);
  const c = {
    ws, view: null as RoomView | null, code: '', token: '', errors: [] as string[], gone: false,
    send: (m: ClientMessage) => ws.send(JSON.stringify(m)),
  };
  ws.on('message', (d) => {
    const m = JSON.parse(String(d)) as ServerMessage;
    if (m.t === 'state') c.view = m.view;
    if (m.t === 'joined') Object.assign(c, { code: m.code, token: m.token });
    if (m.t === 'error') c.errors.push(m.message);
    if (m.t === 'gone') c.gone = true;
  });
  await new Promise((r) => ws.once('open', r));
  return c;
}

async function until(f: () => boolean, ms = 3000) {
  const end = Date.now() + ms;
  while (!f()) {
    assert.ok(Date.now() < end, 'timed out');
    await sleep(5);
  }
}

test('create, join, drop, stand-in, rejoin, finish, play again', async () => {
  const server = startServer(0, { graceMs: 80, botDelayMs: 5 });
  const url = `ws://127.0.0.1:${(server.http.address() as AddressInfo).port}`;
  try {
    const a = await client(url);
    a.send({ t: 'create', name: 'Asha', avatar: 5 });
    await until(() => !!a.code);
    const b = await client(url);
    b.send({ t: 'join', name: 'Asha', code: a.code });
    const d = await client(url);
    d.send({ t: 'join', name: 'Dev', code: a.code });
    await until(() => a.view?.players.length === 3);
    assert.equal(a.view!.players[1].name, 'Asha 2');
    assert.equal(a.view!.players[0].avatar, 5);
    assert.equal(new Set(a.view!.players.map((p) => p.avatar)).size, 3);

    const settings = { maxCards: 3, order: 'down', dealerRule: true, scoring: 'plus' } as const;
    b.send({ t: 'settings', settings });
    b.send({ t: 'start' });
    await until(() => b.errors.length === 2);
    a.send({ t: 'settings', settings });
    await until(() => d.view?.settings.maxCards === 3);
    a.send({ t: 'start' });
    await until(() => a.view?.phase === 'bidding' && b.view?.phase === 'bidding');
    assert.equal(a.view!.hand.length, 3);

    // Player b drops and a stand-in takes over after the grace period.
    b.ws.terminate();
    await until(() => a.view!.players[1].standIn);
    await until(() => a.view!.turn === 2 || a.view!.turn === 0);

    const b2 = await client(url);
    b2.send({ t: 'resume', code: a.code, token: b.token });
    await until(() => b2.view?.you === 1 && !a.view!.players[1].standIn);

    const all = [a, b2, d];
    const acted = new Set<string>();
    await until(() => {
      for (const p of all) {
        const v = p.view!;
        if (v.turn !== v.you || v.phase === 'over' || v.phase === 'lobby') continue;
        const key = `${v.you}:${v.round}:${v.phase}:${v.hand.length}`;
        if (acted.has(key)) continue;
        acted.add(key);
        if (v.phase === 'bidding') p.send({ t: 'bid', n: v.forbiddenBid === 0 ? 1 : 0 });
        else p.send({ t: 'play', card: v.legal[0] });
      }
      return all.every((p) => p.view!.phase === 'over');
    }, 8000);
    assert.equal(a.view!.history.length, 3);
    assert.deepEqual(a.errors, []);

    // Someone leaving must not take the final ranking away from the others.
    d.send({ t: 'leave' });
    await until(() => a.view!.players[2].standIn);
    assert.equal(a.view!.phase, 'over');

    a.send({ t: 'again' });
    await until(() => b2.view?.phase === 'lobby' && b2.view.players.length === 2);

    const x = await client(url);
    x.send({ t: 'resume', code: a.code, token: 'wrong' });
    await until(() => x.gone);
  } finally {
    server.close();
  }
});

test('bots: solo game finishes and replays; host can add and remove bots', async () => {
  const server = startServer(0, { graceMs: 80, botDelayMs: 1 });
  const url = `ws://127.0.0.1:${(server.http.address() as AddressInfo).port}`;
  try {
    const a = await client(url);
    a.send({ t: 'create', name: 'Asha', solo: true });
    let acted = '';
    await until(() => {
      const v = a.view;
      if (!v || v.phase === 'over') return v?.phase === 'over';
      const key = `${v.round}:${v.phase}:${v.hand.length}`;
      if (v.turn === v.you && key !== acted) {
        acted = key;
        if (v.phase === 'bidding') a.send({ t: 'bid', n: v.forbiddenBid === 0 ? 1 : 0 });
        else a.send({ t: 'play', card: v.legal[0] });
      }
      return false;
    }, 8000);
    assert.equal(a.view!.history.length, 5);
    assert.equal(a.view!.players.filter((p) => p.bot && p.connected && !p.standIn).length, 3);
    a.send({ t: 'again' });
    await until(() => a.view!.phase === 'lobby' && a.view!.players.length === 4);

    const b = await client(url);
    b.send({ t: 'join', name: 'Bina', code: a.code });
    await until(() => a.view!.players.length === 5);
    b.send({ t: 'addBot' });
    await until(() => b.errors.length === 1);
    a.send({ t: 'removeBot', seat: 0 });
    await until(() => a.errors.length === 1);
    a.send({ t: 'removeBot', seat: 1 });
    await until(() => b.view!.you === 3 && a.view!.players.length === 4);
    a.send({ t: 'leave' });
    await until(() => b.view!.players[b.view!.host].name === 'Bina');
    b.send({ t: 'leave' });
    await sleep(50);
    const c = await client(url);
    c.send({ t: 'join', name: 'Cy', code: a.code });
    await until(() => c.errors.length === 1); // a room with only bots is closed
  } finally {
    server.close();
  }
});
