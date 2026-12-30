import { G, Path } from 'react-native-svg';

/** One closed wave around a circle, on a 200 x 200 grid. */
function wave(radius: number, depth: number, petals: number, phase: number) {
  const points: string[] = [];
  for (let i = 0; i <= 480; i++) {
    const a = (i / 480) * Math.PI * 2;
    const r = radius + depth * Math.cos(petals * a + phase);
    points.push(`${(100 + r * Math.cos(a)).toFixed(1)} ${(100 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${points.join('L')}Z`;
}
const band = (radius: number, depth: number, petals: number, lines: number) =>
  Array.from({ length: lines }, (_, i) => wave(radius, depth, petals, (i / lines) * Math.PI * 2)).join('');

const FULL = band(74, 9, 18, 6) + band(50, 12, 12, 6) + band(24, 9, 8, 5);
const CORE = band(50, 34, 8, 8) + band(82, 8, 24, 4);

/** Fine engraved line work, like the back of an old playing card. Drawn on a 200 x 200 grid. */
export function Engraving({ color, width = 0.6, opacity = 1, core }: { color: string; width?: number; opacity?: number; core?: boolean }) {
  return (
    <G opacity={opacity}>
      <Path d={core ? CORE : FULL} fill="none" stroke={color} strokeWidth={width} />
    </G>
  );
}
