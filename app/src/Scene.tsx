import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/** True unless the phone asks for less motion. */
export function useMotion() {
  const [motion, setMotion] = useState(true);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => setMotion(!reduce)).catch(() => {});
  }, []);
  return motion;
}

// Fixed "random" numbers, so the skyline never jumps between screens.
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

function skyline(width: number, base: number, scale: number, seed: number) {
  const blocks: { x: number; w: number; h: number; k: number }[] = [];
  for (let x = -10, i = 0; x < width; i++) {
    const w = (30 + rnd(seed + i) * 34) * scale;
    blocks.push({ x, w, h: base * (0.45 + rnd(seed + i + 50) * 0.55), k: seed + i });
    x += w + 2;
  }
  return blocks;
}

/** Dusk over the city, seen from a rooftop. `calm` is the darker version behind the card table. */
export function Scene({ calm }: { calm?: boolean }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const horizon = calm ? insets.top + 180 : height * 0.5;
  const far = skyline(width, 120, 1, 3);
  const near = skyline(width, 84, 1.25, 31);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={calm ? '#1B0B3B' : '#2A0F5C'} />
            <Stop offset="0.45" stopColor={calm ? '#4A1A6B' : '#8E2A86'} />
            <Stop offset="0.78" stopColor={calm ? '#8A2B72' : '#F0506E'} />
            <Stop offset="1" stopColor={calm ? '#B8455F' : '#FFB25B'} />
          </LinearGradient>
          <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#2A0F4A" />
            <Stop offset="1" stopColor="#150628" />
          </LinearGradient>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFE9A8" stopOpacity={calm ? 0.25 : 0.75} />
            <Stop offset="1" stopColor="#FFB25B" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={horizon + 2} fill="url(#sky)" />
        <Circle cx={width * 0.5} cy={horizon - 60} r={210} fill="url(#glow)" />
        {!calm && <Circle cx={width * 0.5} cy={horizon - 74} r={62} fill="#FFE3A0" />}
        {Array.from({ length: 26 }, (_, i) => (
          <Circle key={i} cx={rnd(i + 7) * width} cy={rnd(i + 90) * horizon * 0.5} r={0.7 + rnd(i) * 1.2} fill="#FFF" opacity={0.35 + rnd(i + 3) * 0.5} />
        ))}
        <G fill={calm ? '#3A1459' : '#8B2C7A'}>{far.map((b) => <Rect key={b.x} x={b.x} y={horizon - b.h} width={b.w} height={b.h} rx={3} />)}</G>
        {near.map((b) => (
          <G key={b.x}>
            <Rect x={b.x} y={horizon - b.h} width={b.w} height={b.h} fill={calm ? '#260D42' : '#4A1767'} rx={3} />
            {Array.from({ length: Math.floor((b.h - 12) / 15) * 3 }, (_, i) =>
              rnd(b.k * 9 + i) > 0.55 ? <Rect key={i} x={b.x + 7 + (i % 3) * ((b.w - 14) / 3)} y={horizon - b.h + 9 + Math.floor(i / 3) * 15} width={5} height={7} rx={1} fill="#FFD36B" opacity={calm ? 0.55 : 0.9} /> : null,
            )}
          </G>
        ))}
        <Rect y={horizon} width={width} height={height - horizon} fill="url(#floor)" />
        <Rect y={horizon - 4} width={width} height={9} fill={calm ? '#4B1D6E' : '#6B2A8E'} />
      </Svg>
      <Lights width={width} top={calm ? insets.top + 58 : insets.top + 26} />
    </View>
  );
}

/** A string of bulbs that takes turns glowing. */
function Lights({ width, top }: { width: number; top: number }) {
  const motion = useMotion();
  const beat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!motion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(beat, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [motion, beat]);
  const sag = 34;
  const half = width / 2;
  const count = Math.max(10, Math.round(width / 40) * 2);
  const bulbs = Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.5) / count) * width;
    const u = (x % half) / half;
    return { x, y: top + 4 * sag * u * (1 - u) };
  });
  const tints = ['#FFE08A', '#FF9ABF', '#8FF0E0'];
  return (
    <>
      <Svg width={width} height={top + sag + 30} style={{ position: 'absolute' }}>
        <Path d={`M0 ${top}Q${half / 2} ${top + sag * 2} ${half} ${top}Q${half * 1.5} ${top + sag * 2} ${width} ${top}`} stroke="#1A0830" strokeWidth={2.5} fill="none" />
      </Svg>
      {[0, 1].map((group) => (
        <Animated.View key={group} style={[StyleSheet.absoluteFill, { opacity: beat.interpolate({ inputRange: [0, 1], outputRange: group ? [0.55, 1] : [1, 0.55] }) }]}>
          <Svg width={width} height={top + sag + 40}>
            {bulbs.map((b, i) =>
              i % 2 === group ? (
                <G key={i}>
                  <Circle cx={b.x} cy={b.y + 10} r={13} fill={tints[i % 3]} opacity={0.22} />
                  <Rect x={b.x - 2.5} y={b.y - 1} width={5} height={5} fill="#1A0830" />
                  <Ellipse cx={b.x} cy={b.y + 9} rx={5} ry={6.5} fill={tints[i % 3]} />
                </G>
              ) : null,
            )}
          </Svg>
        </Animated.View>
      ))}
    </>
  );
}
