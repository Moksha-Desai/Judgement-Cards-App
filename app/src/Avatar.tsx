import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useMotion } from './Scene';
import { colors, Text } from './ui';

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
