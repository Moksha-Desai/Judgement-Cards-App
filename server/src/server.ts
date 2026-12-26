import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { createHub, type Conn, type Options } from './rooms.ts';

export function startServer(port: number, options: Partial<Options> = {}) {
  const hub = createHub(options);
  const http = createServer((_req, res) => res.end('kachuful server ok'));
  const wss = new WebSocketServer({ server: http, maxPayload: 1024 });
  const alive = new WeakSet<object>();

  wss.on('connection', (ws) => {
    const conn: Conn = { send: (m) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(m)) };
    let count = 0;
    const window = setInterval(() => (count = 0), 10_000);
    alive.add(ws);
    ws.on('pong', () => alive.add(ws));
    ws.on('error', () => ws.terminate());
    ws.on('message', (data) => {
      if (++count > 60) return ws.terminate(); // flood guard, also slows room-code guessing
      let m: unknown;
      try {
        m = JSON.parse(String(data));
      } catch {
        return;
      }
      if (m && typeof m === 'object') hub.handle(conn, m as never);
    });
    ws.on('close', () => {
      clearInterval(window);
      hub.disconnect(conn);
    });
  });

  // Phones that lose signal often never close the socket, so check for silence.
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!alive.has(ws)) ws.terminate();
      else {
        alive.delete(ws);
        ws.ping();
      }
    }
  }, 10_000);

  http.listen(port);
  return {
    http,
    close() {
      clearInterval(heartbeat);
      wss.clients.forEach((c) => c.terminate());
      wss.close();
      http.close();
      hub.close();
    },
  };
}
