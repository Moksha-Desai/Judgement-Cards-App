import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop, LinearGradient } from 'react-native-svg';
import { Face } from './Face';
import { useMotion } from './Scene';
import { colors } from './ui';

export type Point = { x: number; y: number };
export const SEAT = { w: 100, h: 98 };

/** Seat `k` places clockwise from the bottom of the table. `reach` 1 is the rim, 0 the centre. */
export function seatPoint(k: number, count: number, width: number, height: number, reach = 1): Point {
  const angle = Math.PI / 2 + (k * 2 * Math.PI) / count;
  return {
    x: width / 2 + Math.cos(angle) * (width / 2 - SEAT.w / 2 - 1) * reach,
    y: height / 2 + Math.sin(angle) * (height / 2 - SEAT.h / 2) * reach,
  };
}

const ring = (count: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: count }, (_, i) => <G key={i} rotation={(i * 360) / count} originX={100} originY={100}>{draw(i)}</G>);

/** A wooden table with a patterned cloth, stretched to fit the space. */
export function TableFrame({ width, height, children }: { width: number; height: number; children: React.ReactNode }) {
  return (
    <View style={{ width, height }}>
      <Svg style={{ position: 'absolute', left: 16, top: 22 }} width={width - 32} height={height - 36} viewBox="0 0 200 204" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="cloth" cx="50%" cy="42%" r="60%">
            <Stop offset="0" stopColor="#21C2AC" />
            <Stop offset="0.65" stopColor="#0C8E8A" />
            <Stop offset="1" stopColor="#065A66" />
          </RadialGradient>
          <LinearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#E08A45" />
            <Stop offset="1" stopColor="#8E3F1D" />
          </LinearGradient>
        </Defs>
        <Circle cx={100} cy={104} r={99.5} fill="#0E0320" opacity={0.55} />
        <Circle cx={100} cy={100} r={99} fill="url(#wood)" />
        <Circle cx={100} cy={100} r={94} fill="none" stroke="#FFC93C" strokeWidth={1.4} opacity={0.85} />
        <Circle cx={100} cy={100} r={89.5} fill="#5B2412" />
        <Circle cx={100} cy={100} r={88} fill="url(#cloth)" />
        <G fill="none" stroke="#B8FFF0" strokeWidth={1} opacity={0.32}>
          <Circle cx={100} cy={100} r={82} />
          <Circle cx={100} cy={100} r={62} />
          <Circle cx={100} cy={100} r={36} />
          {ring(28, () => <Path d="M100 20C106 26 106 33 100 38C94 33 94 26 100 20Z" />)}
          {ring(16, () => <Path d="M100 38C110 48 109 58 100 64C91 58 90 48 100 38Z" />)}
        </G>
        <G opacity={0.3}>
          {ring(28, () => <Circle cx={100} cy={14.8} r={1.5} fill="#FFE27A" />)}
          {ring(16, () => <Path d="M100 44C105 50 104 55 100 59C96 55 95 50 100 44Z" fill="#FFE27A" />)}
          {ring(12, () => <Path d="M100 64C104 69 104 73 100 77C96 73 96 69 100 64Z" fill="#B8FFF0" />)}
        </G>
      </Svg>
      {children}
    </View>
  );
}

export function Avatar({ look, active, size = 60, faded }: { look: number; active?: boolean; size?: number; faded?: boolean }) {
  const motion = useMotion();
  const bounce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active || !motion) return;
    const step = (toValue: number) => Animated.timing(bounce, { toValue, duration: 420, useNativeDriver: true });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
    loop.start();
    return () => {
      loop.stop();
      bounce.setValue(0);
    };
  }, [active, motion, bounce]);
  return (
    <Animated.View style={{ opacity: faded ? 0.5 : 1, transform: [{ translateY: bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }] }}>
      {active && <View style={{ position: 'absolute', left: -7, top: -7, right: -7, bottom: -7, borderRadius: size, backgroundColor: colors.accent, opacity: 0.4 }} />}
      <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 3.5, borderColor: active ? colors.accent : '#FFF9EE', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <Face look={look} size={size - 6} />
      </View>
    </Animated.View>
  );
}
