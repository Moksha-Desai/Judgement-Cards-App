import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { ClientMessage, RoomView, ServerMessage } from '../../server/src/protocol';

// Set EXPO_PUBLIC_SERVER_URL for a hosted server. In development, use the computer running Expo.
const SERVER_URL =
  process.env.EXPO_PUBLIC_SERVER_URL ?? `ws://${Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost'}:8787`;

type Session = { code: string; token: string };
const SESSION = 'kachuful.session';

export type Said = { id: number; key: number };

export function useRoom() {
  const [view, setView] = useState<RoomView | null>(null);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState('');
  const [said, setSaid] = useState<Record<number, Said>>({}); // latest table talk, by seat
  const socket = useRef<WebSocket | null>(null);
  const session = useRef<Session | null>(null);

  useEffect(() => {
    let stopped = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let lastHeard = 0;

    const connect = () => {
      clearTimeout(retry);
      const ws = new WebSocket(SERVER_URL);
      socket.current = ws;
      ws.onopen = () => {
        if (socket.current !== ws) return;
        lastHeard = Date.now();
        setOnline(true);
        if (session.current) ws.send(JSON.stringify({ t: 'resume', ...session.current }));
      };
      ws.onmessage = (event) => {
        if (socket.current !== ws) return;
        lastHeard = Date.now();
        const m = JSON.parse(String(event.data)) as ServerMessage;
        if (m.t === 'state') setView(m.view);
        if (m.t === 'error') setError(m.message);
        if (m.t === 'reaction') setSaid((now) => ({ ...now, [m.seat]: { id: m.id, key: Date.now() } }));
        if (m.t === 'joined') setSaid({});
        if (m.t === 'joined') {
          session.current = { code: m.code, token: m.token };
          AsyncStorage.setItem(SESSION, JSON.stringify(session.current)).catch(() => {});
        }
        if (m.t === 'gone') {
          session.current = null;
          AsyncStorage.removeItem(SESSION).catch(() => {});
          setView(null);
          setError('That room has closed.');
        }
      };
      ws.onclose = () => {
        if (socket.current !== ws || stopped) return;
        setOnline(false);
        retry = setTimeout(connect, 1500);
      };
    };

    // A dead mobile connection can look open for minutes, so ping and give up on silence.
    const beat = setInterval(() => {
      const ws = socket.current;
      if (ws?.readyState !== WebSocket.OPEN) return;
      if (Date.now() - lastHeard > 20_000) {
        socket.current = null;
        ws.close();
        setOnline(false);
        connect();
      } else ws.send(JSON.stringify({ t: 'ping' }));
    }, 7_000);

    // Coming back from WhatsApp or a phone call: reconnect straight away.
    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const old = socket.current;
      socket.current = null;
      old?.close();
      setOnline(false);
      connect();
    });

    AsyncStorage.getItem(SESSION)
      .then((saved) => {
        if (saved) session.current = JSON.parse(saved);
      })
      .catch(() => {})
      .finally(() => !stopped && connect());

    return () => {
      stopped = true;
      clearTimeout(retry);
      clearInterval(beat);
      appState.remove();
      socket.current?.close();
    };
  }, []);

  const send = useCallback((m: ClientMessage) => {
    setError('');
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(m));
    else setError('Not connected yet. Try again in a moment.');
  }, []);

  const leave = useCallback(() => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify({ t: 'leave' }));
    session.current = null;
    AsyncStorage.removeItem(SESSION).catch(() => {});
    setView(null);
    setError('');
    // Drop this connection (a fresh one opens), ignoring late messages from the old room.
    if (socket.current) socket.current.onmessage = null;
    socket.current?.close();
  }, []);

  return { view, online, error, said, send, leave };
}

export type Room = ReturnType<typeof useRoom>;
