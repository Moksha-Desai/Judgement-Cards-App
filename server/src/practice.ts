/** Fills a room with practice players, for testing alone: npm run practice -- <room code> [how many] */
import WebSocket from 'ws';
import type { ClientMessage, ServerMessage } from './protocol.ts';

const [code, count = '2'] = process.argv.slice(2);
const url = process.env.SERVER_URL ?? 'ws://localhost:8787';
if (!/^\d{6}$/.test(code ?? '')) {
  console.error('Usage: npm run practice -- <6-digit room code> [how many players]');
  process.exit(1);
}

for (const name of ['Ravi', 'Meera', 'Kabir', 'Tara', 'Dev', 'Isha'].slice(0, Number(count))) {
  const ws = new WebSocket(url);
  const send = (m: ClientMessage) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(m));
  let timer: NodeJS.Timeout | undefined;
  ws.on('open', () => send({ t: 'join', name, code }));
  ws.on('error', (e) => console.error(`${name}: ${e.message || 'cannot reach the server'}`));
  ws.on('close', () => clearTimeout(timer));
  ws.on('message', (data) => {
    const m = JSON.parse(String(data)) as ServerMessage;
    if (m.t === 'joined') console.log(`${name} joined room ${code}`);
    if (m.t === 'error') console.error(`${name}: ${m.message}`);
    if (m.t !== 'state') return;
    clearTimeout(timer);
    const v = m.view;
    if (v.turn !== v.you || (v.phase !== 'bidding' && v.phase !== 'playing')) return;
    timer = setTimeout(() => {
      if (v.phase === 'playing') return send({ t: 'play', card: v.legal[Math.floor(Math.random() * v.legal.length)] });
      const bids = [0, 1, 2].filter((n) => n <= v.cards && n !== v.forbiddenBid);
      send({ t: 'bid', n: bids[Math.floor(Math.random() * bids.length)] });
    }, 1800);
  });
}
