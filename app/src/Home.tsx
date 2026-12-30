import AsyncStorage from '@react-native-async-storage/async-storage';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Animated, Easing, TextInput, useWindowDimensions, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { HowToPlay } from './HowToPlay';
import { Engraving } from './Ornament';
import { SPADE, SuitShape } from './Suit';
import { Button, CardBack, colors, styles, Text } from './ui';
import type { Room } from './useRoom';

const NAME = 'kachuful.name';

export function Home({ room }: { room: Room }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [help, setHelp] = useState(false);
  const [needName, setNeedName] = useState(false);
  const nameBox = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    AsyncStorage.getItem(NAME).then((saved) => saved && setName((now) => now || saved)).catch(() => {});
  }, []);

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
    <View style={[styles.screen, { justifyContent: 'space-between', paddingBottom: 8 }]}>
      <View style={{ flexGrow: 1, justifyContent: 'center', gap: 22, paddingVertical: 10 }}>
        <Hero />
        <View style={{ gap: 8 }}>
          <Text serif style={styles.title}>The Judgement{'\n'}Table</Text>
          <Text style={[styles.muted, { fontSize: 16 }]}>Call your tricks. Take exactly that many.</Text>
        </View>
      </View>
      <View style={{ gap: 12 }}>
        <TextInput
          ref={nameBox} style={[styles.input, needName && !name.trim() && { borderColor: colors.accentTop, borderWidth: 2 }]}
          placeholder={needName ? 'Enter your name first' : 'Your name'} placeholderTextColor={colors.muted} maxLength={14} autoCorrect={false} value={name} onChangeText={setName} returnKeyType="done"
        />
        {joining ? (
          <>
            <TextInput
              style={[styles.input, { textAlign: 'center', fontSize: 24, letterSpacing: 6 }]}
              placeholder="Room code" placeholderTextColor={colors.muted} keyboardType="number-pad" maxLength={6} autoFocus value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            />
            <Button title="Take a seat" disabled={!room.online || code.length !== 6} onPress={() => go(() => room.send({ t: 'join', name, code }))} />
            <Button kind="quiet" title="Back" onPress={() => setJoining(false)} />
          </>
        ) : (
          <>
            <Button title="Play with friends" disabled={!room.online} onPress={() => go(() => room.send({ t: 'create', name }))} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button kind="plain" style={{ flex: 1 }} title="Join room" onPress={() => setJoining(true)} />
              <Button kind="plain" style={{ flex: 1 }} title="Play solo" disabled={!room.online} onPress={() => go(() => room.send({ t: 'create', name, solo: true }))} />
            </View>
            <Button kind="quiet" title="How to play" onPress={() => setHelp(true)} />
          </>
        )}
      </View>
      <HowToPlay visible={help} onClose={() => setHelp(false)} />
    </View>
  );
}

/** An engraved ace of spades, laid over two face-down cards. */
function Hero() {
  const { height } = useWindowDimensions();
  const width = Math.max(96, Math.min(168, height * 0.19));
  const open = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(open, { toValue: 1, duration: 900, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [open]);
  const side = (dir: number) => ({
    position: 'absolute' as const,
    transform: [
      { translateX: open.interpolate({ inputRange: [0, 1], outputRange: [0, dir * width * 0.5] }) },
      { translateY: open.interpolate({ inputRange: [0, 1], outputRange: [0, width * 0.09] }) },
      { rotate: open.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${dir * 13}deg`] }) },
    ],
  });
  return (
    <View accessible accessibilityLabel="Ace of spades" style={{ alignItems: 'center', height: width * 1.55 }}>
      <Animated.View style={side(-1)}><CardBack width={width} /></Animated.View>
      <Animated.View style={side(1)}><CardBack width={width} /></Animated.View>
      <View style={[styles.card, { width, height: width * 1.42, borderRadius: width * 0.09, backgroundColor: colors.paper }]}>
        <Text serif allowFontScaling={false} style={{ position: 'absolute', left: width * 0.08, top: width * 0.03, color: colors.ink, fontSize: width * 0.24, lineHeight: width * 0.28 }}>A</Text>
        <Svg width="100%" height="100%" viewBox="0 0 200 284">
          <Defs><ClipPath id="ace"><Path d={SPADE} transform="translate(33 74) scale(1.34)" /></ClipPath></Defs>
          <G transform="translate(33 74) scale(1.34)"><SuitShape suit="S" color={colors.ink} /></G>
          <G clipPath="url(#ace)"><G transform="translate(10 52) scale(0.9)"><Engraving core color={colors.accentTop} width={0.7} opacity={0.75} /></G></G>
          <Rect x={8} y={8} width={184} height={268} rx={10} fill="none" stroke={colors.accentLow} strokeWidth={0.8} />
        </Svg>
      </View>
    </View>
  );
}
