import AsyncStorage from '@react-native-async-storage/async-storage';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import type { Card } from '../../server/src/protocol';
import { Face, LOOKS } from './Face';
import { HowToPlay } from './HowToPlay';
import { useMotion } from './Scene';
import { Avatar } from './TableFrame';
import { Button, buzz, colors, Fill, PlayingCard, styles, Text } from './ui';
import type { Room } from './useRoom';

const NAME = 'kachuful.name';
const LOOK = 'kachuful.look';
const HERO: Card[] = [{ suit: 'S', rank: 14 }, { suit: 'H', rank: 13 }, { suit: 'C', rank: 12 }, { suit: 'D', rank: 11 }, { suit: 'S', rank: 10 }];

export function Home({ room }: { room: Room }) {
  const [name, setName] = useState('');
  const [look, setLook] = useState(() => Math.floor(Math.random() * LOOKS.length));
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [help, setHelp] = useState(false);
  const [needName, setNeedName] = useState(false);
  const nameBox = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    AsyncStorage.getItem(NAME).then((saved) => saved && setName((now) => now || saved)).catch(() => {});
    AsyncStorage.getItem(LOOK).then((saved) => saved !== null && setLook(Number(saved) % LOOKS.length || 0)).catch(() => {});
  }, []);

  const pick = () => {
    buzz.tap();
    const next = (look + 1) % LOOKS.length;
    setLook(next);
    AsyncStorage.setItem(LOOK, String(next)).catch(() => {});
  };
  const go = (send: () => void) => {
    if (!name.trim()) {
      setNeedName(true);
      nameBox.current?.focus();
      return;
    }
    AsyncStorage.setItem(NAME, name.trim()).catch(() => {});
    send();
  };

  return (
    <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ flexGrow: 1, minHeight: 70, justifyContent: 'center', paddingTop: 64 }}>
        <Text style={{ fontSize: 24, lineHeight: 26, fontWeight: '800', textAlign: 'center', color: colors.accentTop }}>The</Text>
        <Text style={styles.title}>Judgement</Text>
        <Text style={[styles.title, { marginTop: -8 }]}>Table</Text>
      </View>
      <Friends />
      <View style={{ width: '100%', maxWidth: 520, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderTopWidth: 4, borderColor: colors.accent, padding: 18, paddingBottom: 60, marginBottom: -50, gap: 12 }}>
        <Fill radius={28} from="#4A1F86" to="#1F0A3F" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Change your character" onPress={pick} hitSlop={8}>
            <Avatar look={look} size={66} />
            <View style={{ position: 'absolute', right: -4, bottom: -4, backgroundColor: colors.accent, borderRadius: 12, paddingHorizontal: 7 }}>
              <Text allowFontScaling={false} style={{ color: colors.ink, fontSize: 12, lineHeight: 18, fontWeight: '800' }}>Swap</Text>
            </View>
          </Pressable>
          <TextInput
            ref={nameBox} style={[styles.input, { flex: 1, minWidth: 0 }, needName && !name.trim() && { borderColor: colors.accent }]}
            placeholder={needName ? 'Type your name first' : 'Your name'} placeholderTextColor={colors.muted} maxLength={14} autoCorrect={false} value={name} onChangeText={setName} returnKeyType="done"
          />
        </View>
        {joining ? (
          <>
            <TextInput
              style={[styles.input, { textAlign: 'center', fontSize: 28, letterSpacing: 6 }]}
              placeholder="Room code" placeholderTextColor={colors.muted} keyboardType="number-pad" maxLength={6} autoFocus value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            />
            <Button title="Join the table" disabled={!room.online || code.length !== 6} onPress={() => go(() => room.send({ t: 'join', name, avatar: look, code }))} />
            <Button kind="quiet" title="Back" onPress={() => setJoining(false)} />
          </>
        ) : (
          <>
            <Button title="Play with friends" disabled={!room.online} onPress={() => go(() => room.send({ t: 'create', name, avatar: look }))} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button kind="plain" style={{ flex: 1 }} title="Join room" onPress={() => setJoining(true)} />
              <Button kind="plain" style={{ flex: 1 }} title="Play solo" disabled={!room.online} onPress={() => go(() => room.send({ t: 'create', name, avatar: look, solo: true }))} />
            </View>
            <Button kind="quiet" title="How to play" onPress={() => setHelp(true)} />
          </>
        )}
      </View>
      <HowToPlay visible={help} onClose={() => setHelp(false)} />
    </View>
  );
}

/** Four players leaning over the table, with a hand of cards in front. */
function Friends() {
  const width = Math.min(useWindowDimensions().width, 520);
  const motion = useMotion();
  const open = useRef(new Animated.Value(0)).current;
  const sway = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(open, { toValue: 1, friction: 6, tension: 45, delay: 200, useNativeDriver: true }).start();
    if (!motion) return;
    const step = (toValue: number) => Animated.timing(sway, { toValue, duration: 1700, useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
    loop.start();
    return () => loop.stop();
  }, [motion, open, sway]);
  const size = width * 0.31;
  return (
    <View style={{ width, height: size * 1.2 + 24, overflow: 'hidden' }}>
      {[1, 6, 3, 2].map((look, i) => (
        <Animated.View
          key={look}
          style={{ position: 'absolute', left: width * (0.01 + i * 0.223), top: i % 3 ? 0 : 16, zIndex: i % 3 ? 0 : 1, transform: [{ translateY: sway.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [0, -6] : [-6, 0] }) }] }}
        >
          <Face look={look} size={size} bust />
        </Animated.View>
      ))}
      {HERO.map((card, i) => {
        const off = i - 2;
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute', zIndex: 3, left: width / 2 - 31, top: size * 0.8 + off * off * 5,
              transform: [
                { translateX: open.interpolate({ inputRange: [0, 1], outputRange: [0, off * 43] }) },
                { rotate: open.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${off * 10}deg`] }) },
              ],
            }}
          >
            <PlayingCard card={card} width={62} />
          </Animated.View>
        );
      })}
    </View>
  );
}
