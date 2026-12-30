import AsyncStorage from '@react-native-async-storage/async-storage';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Animated, TextInput, View } from 'react-native';
import type { Card } from '../../server/src/protocol';
import { HowToPlay } from './HowToPlay';
import { Button, colors, PlayingCard, styles, Text } from './ui';
import type { Room } from './useRoom';

const NAME = 'kachuful.name';
const HERO: Card[] = [{ suit: 'S', rank: 14 }, { suit: 'D', rank: 13 }, { suit: 'C', rank: 12 }, { suit: 'H', rank: 11 }];

export function Home({ room }: { room: Room }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [help, setHelp] = useState(false);
  const [needName, setNeedName] = useState(false);
  const nameBox = useRef<ComponentRef<typeof TextInput>>(null);
  const fan = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem(NAME).then((saved) => saved && setName((now) => now || saved)).catch(() => {});
    Animated.spring(fan, { toValue: 1, friction: 6, tension: 50, delay: 150, useNativeDriver: true }).start();
  }, [fan]);

  const ready = room.online;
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
    <View style={[styles.screen, { justifyContent: 'center' }]}>
      <View style={{ height: 172, alignItems: 'center' }}>
        {HERO.map((card, i) => {
          const off = i - 1.5;
          return (
            <Animated.View
              key={card.suit}
              style={{
                position: 'absolute', top: 16 + off * off * 7,
                transform: [
                  { translateX: fan.interpolate({ inputRange: [0, 1], outputRange: [0, off * 56] }) },
                  { rotate: fan.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${off * 11}deg`] }) },
                ],
              }}
            >
              <PlayingCard card={card} width={88} />
            </Animated.View>
          );
        })}
      </View>

      <View style={{ gap: 6, marginBottom: 8 }}>
        <Text style={styles.title}>The Judgement{'\n'}Table</Text>
        <Text style={[styles.muted, { fontSize: 17, lineHeight: 23 }]}>Call your tricks. Then prove it.</Text>
      </View>

      <TextInput ref={nameBox} style={[styles.input, needName && !name.trim() && { borderColor: colors.accent }]} placeholder={needName ? 'Type your name first' : 'Your name'} placeholderTextColor={colors.muted} maxLength={14} autoCorrect={false} value={name} onChangeText={setName} returnKeyType="done" />

      {joining ? (
        <>
          <TextInput
            style={[styles.input, { textAlign: 'center', fontSize: 26, letterSpacing: 6 }]}
            placeholder="Room code" placeholderTextColor={colors.muted} keyboardType="number-pad" maxLength={6} autoFocus value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
          />
          <Button title="Join the table" disabled={!ready || code.length !== 6} onPress={() => go(() => room.send({ t: 'join', name, code }))} />
          <Button kind="quiet" title="Back" onPress={() => setJoining(false)} />
        </>
      ) : (
        <>
          <Button title="Play with friends" disabled={!ready} onPress={() => go(() => room.send({ t: 'create', name }))} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button kind="plain" style={{ flex: 1 }} title="Join a room" onPress={() => setJoining(true)} />
            <Button kind="plain" style={{ flex: 1 }} title="Play solo" disabled={!ready} onPress={() => go(() => room.send({ t: 'create', name, solo: true }))} />
          </View>
          <Button kind="quiet" title="How to play" onPress={() => setHelp(true)} />
        </>
      )}
      <HowToPlay visible={help} onClose={() => setHelp(false)} />
    </View>
  );
}
