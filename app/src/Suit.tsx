import Svg, { Circle, G, Path } from 'react-native-svg';
import type { Suit } from '../../server/src/protocol';

const PATHS = {
  H: 'M50 92C20 66 5 49 5 30C5 15 17 6 29 6C39 6 47 12 50 21C53 12 61 6 71 6C83 6 95 15 95 30C95 49 80 66 50 92Z',
  D: 'M50 4C60 22 74 38 88 50C74 62 60 78 50 96C40 78 26 62 12 50C26 38 40 22 50 4Z',
  S: 'M50 5C62 24 94 38 94 60C94 73 84 81 73 81C65 81 58 77 54 70C55 80 58 89 66 95H34C42 89 45 80 46 70C42 77 35 81 27 81C16 81 6 73 6 60C6 38 38 24 50 5Z',
  C: 'M42 45H58L54 66C55 80 58 89 66 95H34C42 89 45 80 46 66Z',
};

export const SPADE = PATHS.S;

/** The suit shape on a 100 x 100 grid, for use inside another drawing. */
export function SuitShape({ suit, color }: { suit: Suit; color: string }) {
  return (
    <G fill={color}>
      <Path d={PATHS[suit]} />
      {suit === 'C' && [[50, 27], [27, 58], [73, 58]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={22} />)}
    </G>
  );
}

/** Drawn rather than typed, because phones may swap suit characters for emoji. */
export function SuitIcon({ suit, size, color }: { suit: Suit; size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <SuitShape suit={suit} color={color} />
    </Svg>
  );
}
