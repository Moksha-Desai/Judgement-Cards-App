import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import type { PlayerView, RoomView } from '../../server/src/protocol';
import { colors, Text } from './ui';

/** What just changed about who is here, in plain words. */
function change(before: PlayerView[], after: PlayerView[], you: number): string {
  for (const [i, p] of after.entries()) {
    if (p.bot || i === you) continue;
    const was = before.find((q) => q.name === p.name);
    if (!was) return `${p.name} joined`;
    if (p.left && !was.left) return `${p.name} left. A bot is playing on`;
    if (p.connected && !was.connected) return `${p.name} is back`;
    if (p.standIn && !was.standIn) return `A bot is playing for ${p.name} until they return`;
    if (!p.connected && was.connected) return `${p.name} lost connection`;
  }
  const gone = before.find((q) => !q.bot && !after.some((p) => p.name === q.name));
  return gone ? `${gone.name} left` : '';
}

/** Says who joined, dropped, came back or left, so nobody just goes quiet. */
export function Notices({ view }: { view: RoomView }) {
  const [text, setText] = useState('');
  const before = useRef<PlayerView[] | null>(null);
  const show = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const news = before.current ? change(before.current, view.players, view.you) : '';
    before.current = view.players;
    if (!news) return;
    setText(news);
    show.stopAnimation();
    show.setValue(0);
    Animated.sequence([
      Animated.timing(show, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.delay(3200),
      Animated.timing(show, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [view, show]);
  return (
    <Animated.View pointerEvents="none" style={[p.notice, { opacity: show, transform: [{ translateY: show.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }] }]}>
      <Text accessibilityLiveRegion="polite" numberOfLines={1} style={{ fontSize: 15, fontWeight: '600' }}>{text}</Text>
    </Animated.View>
  );
}

/** Whole seconds left until `ms` from now runs out. */
export function useCountdown(ms: number | null) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (ms === null) return;
    const end = Date.now() + ms;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [ms]);
  return ms === null ? null : left;
}

const p = StyleSheet.create({
  notice: { position: 'absolute', top: 4, left: 12, right: 12, alignItems: 'center', zIndex: 50, backgroundColor: colors.sheet, borderWidth: 1, borderColor: colors.accent, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
});
