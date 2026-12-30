import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors, PEOPLE, Text } from './ui';

export type Point = { x: number; y: number };
export const SEAT = { w: 96, h: 84 };

/** Seat `k` places clockwise from the bottom of the table. `reach` 1 is the rim, 0 the centre. */
export function seatPoint(k: number, count: number, width: number, height: number, reach = 1): Point {
  const angle = Math.PI / 2 + (k * 2 * Math.PI) / count;
  return {
    x: width / 2 + Math.cos(angle) * (width / 2 - SEAT.w / 2 - 2) * reach,
    y: height / 2 + Math.sin(angle) * (height / 2 - SEAT.h / 2) * reach,
  };
}

export function TableFrame({ width, height, children }: { width: number; height: number; children: React.ReactNode }) {
  return (
    <View style={{ width, height }}>
      <View style={[f.rim, { borderRadius: width }]}>
        <View style={[f.top, { borderRadius: width }]}>
          <View style={[f.line, { borderRadius: width }]} />
        </View>
      </View>
      {children}
    </View>
  );
}

export function Avatar({ name, index, ring, size = 48, faded }: { name: string; index: number; ring?: boolean; size?: number; faded?: boolean }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!ring) return;
    const step = (toValue: number) => Animated.timing(pulse, { toValue, duration: 550, useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(1.12), step(1)]));
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(1);
    };
  }, [ring, pulse]);
  return (
    <Animated.View
      style={{
        width: size, height: size, borderRadius: size / 2, backgroundColor: PEOPLE[index % PEOPLE.length], opacity: faded ? 0.5 : 1,
        borderWidth: 4, borderColor: ring ? colors.accent : colors.plate, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pulse }],
      }}
    >
      <Text allowFontScaling={false} style={{ color: colors.ink, fontSize: size * 0.42, fontWeight: '900' }}>{name.slice(0, 1).toUpperCase()}</Text>
    </Animated.View>
  );
}

const f = StyleSheet.create({
  rim: { position: 'absolute', left: 28, right: 28, top: 26, bottom: 26, backgroundColor: colors.rim, padding: 10, borderWidth: 2, borderColor: colors.rimEdge },
  top: { flex: 1, backgroundColor: colors.table, padding: 12 },
  line: { flex: 1, borderWidth: 2, borderColor: colors.tableLine },
});
