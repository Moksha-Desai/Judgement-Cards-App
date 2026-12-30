import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import { Engraving } from './Ornament';
import { useMotion } from './Scene';
import { colors, Text } from './ui';

export type Point = { x: number; y: number };
export const SEAT = { w: 100, h: 94 };

/** Seat `k` places clockwise from the bottom of the table. `reach` 1 is the rim, 0 the centre. */
export function seatPoint(k: number, count: number, width: number, height: number, reach = 1): Point {
  const angle = Math.PI / 2 + (k * 2 * Math.PI) / count;
  return {
    x: width / 2 + Math.cos(angle) * (width / 2 - SEAT.w / 2 - 1) * reach,
    y: height / 2 + Math.sin(angle) * (height / 2 - SEAT.h / 2) * reach,
  };
}

/** Dark walnut, a brass inlay and wine cloth lit from above. */
export function TableFrame({ width, height, children }: { width: number; height: number; children: React.ReactNode }) {
  return (
    <View style={{ width, height }}>
      <Svg style={{ position: 'absolute', left: 18, top: 22 }} width={width - 36} height={height - 40} viewBox="0 0 200 204" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="cloth" cx="50%" cy="40%" r="62%">
            <Stop offset="0" stopColor="#7E2438" />
            <Stop offset="0.55" stopColor="#561627" />
            <Stop offset="1" stopColor="#2C0A14" />
          </RadialGradient>
          <LinearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#5A3A28" />
            <Stop offset="0.5" stopColor="#33201A" />
            <Stop offset="1" stopColor="#22150F" />
          </LinearGradient>
        </Defs>
        <Circle cx={100} cy={104} r={99.5} fill="#000" opacity={0.5} />
        <Circle cx={100} cy={100} r={99} fill="url(#wood)" />
        <Circle cx={100} cy={100} r={91.5} fill={colors.accent} />
        <Circle cx={100} cy={100} r={90.6} fill="url(#cloth)" />
        <Engraving color={colors.accentTop} width={0.4} opacity={0.3} />
      </Svg>
      {children}
    </View>
  );
}

/** Deep, quiet tones, so players differ without shouting. */
const TONES = ['#5B2333', '#22424A', '#4B4226', '#3B2C52', '#27472F', '#6A3C22', '#2C3A5C', '#4A3A36'];

/** A monogram in a brass-edged medallion. */
export function Avatar({ name, tone, active, size = 54, faded }: { name: string; tone: number; active?: boolean; size?: number; faded?: boolean }) {
  const motion = useMotion();
  const glow = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    if (!active || !motion) return;
    const step = (toValue: number) => Animated.timing(glow, { toValue, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(0.12), step(0.45)]));
    loop.start();
    return () => {
      loop.stop();
      glow.setValue(0.45);
    };
  }, [active, motion, glow]);
  return (
    <View style={{ opacity: faded ? 0.45 : 1 }}>
      {active && <Animated.View style={{ position: 'absolute', left: -7, top: -7, right: -7, bottom: -7, borderRadius: size, backgroundColor: colors.accent, opacity: glow }} />}
      <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: active ? 2.5 : 1.5, borderColor: active ? colors.accentTop : colors.accentLow, backgroundColor: TONES[tone % TONES.length], alignItems: 'center', justifyContent: 'center' }}>
        <Text serif allowFontScaling={false} style={{ fontSize: size * 0.48, lineHeight: size * 0.62 }}>{name.slice(0, 1).toUpperCase()}</Text>
      </View>
    </View>
  );
}
