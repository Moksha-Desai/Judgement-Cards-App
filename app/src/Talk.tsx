import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { buzz, colors, Text } from './ui';
import type { Room, Said } from './useRoom';

/** Things people say over cards. The server only passes on the position in this list. */
export const TALK = ['Well played', 'As planned', 'Bold', 'Ouch', 'Knew it', 'Lucky', 'Your move', 'Not again'];

/** A line of talk that appears beside a player for a moment. */
export function Speech({ said, style }: { said?: Said; style?: object }) {
  const show = useRef(new Animated.Value(0)).current;
  const key = said?.key;
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (!key) return;
    show.setValue(0);
    const run = Animated.sequence([
      Animated.timing(show, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(2300),
      Animated.timing(show, { toValue: 0, duration: 260, useNativeDriver: true }),
    ]);
    run.start();
    const timer = setTimeout(() => setDone(key), 2800);
    return () => {
      clearTimeout(timer);
      run.stop();
    };
  }, [key, show]);
  if (!said || done === key) return null;
  return (
    <Animated.View pointerEvents="none" style={[s.speech, style, { opacity: show, transform: [{ translateY: show.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }]}>
      <Text accessibilityLiveRegion="polite" numberOfLines={1} allowFontScaling={false} style={{ color: colors.ink, fontSize: 14, fontWeight: '600' }}>{TALK[said.id]}</Text>
    </Animated.View>
  );
}

/** The button and its list of lines. */
export function TalkButton({ room }: { room: Room }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ zIndex: 20 }}>
      {open && (
        <View style={s.menu}>
          {TALK.map((line, id) => (
            <Pressable
              key={line} accessibilityRole="button"
              onPress={() => { buzz.tap(); room.send({ t: 'react', id }); setOpen(false); }}
              style={({ pressed }) => [s.line, pressed && { backgroundColor: 'rgba(216,178,106,0.3)' }]}
            >
              <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '600' }}>{line}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Pressable
        accessibilityRole="button" accessibilityLabel="Say something" accessibilityState={{ expanded: open }} hitSlop={8} onPress={() => { buzz.tap(); setOpen(!open); }}
        style={({ pressed }) => [s.button, open && { borderColor: colors.accentTop }, pressed && { opacity: 0.6 }]}
      >
        <Text style={{ fontSize: 15, fontWeight: '600' }}>{open ? 'Close' : 'Say'}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  speech: { position: 'absolute', zIndex: 15, backgroundColor: colors.accentTop, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4 },
  menu: { position: 'absolute', right: 0, bottom: 46, width: 252, flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.sheet },
  line: { width: 114, height: 42, borderRadius: 9, borderWidth: 1, borderColor: 'rgba(216,178,106,0.22)', alignItems: 'center', justifyContent: 'center' },
  button: { minWidth: 60, height: 38, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: 'rgba(18,14,15,0.55)', alignItems: 'center', justifyContent: 'center' },
});
