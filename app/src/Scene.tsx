import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';

/** True unless the phone asks for less motion. */
export function useMotion() {
  const [motion, setMotion] = useState(true);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => setMotion(!reduce)).catch(() => {});
  }, []);
  return motion;
}

/** A dark room with one warm lamp overhead. */
export function Scene() {
  const { width, height } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="lamp" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#5A3A2A" stopOpacity="0.85" />
            <Stop offset="0.5" stopColor="#33211C" stopOpacity="0.55" />
            <Stop offset="1" stopColor="#120E0F" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="#120E0F" />
        <Ellipse cx={width / 2} cy={height * 0.26} rx={width * 0.95} ry={height * 0.46} fill="url(#lamp)" />
      </Svg>
    </View>
  );
}
