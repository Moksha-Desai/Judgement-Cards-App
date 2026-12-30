import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

type Look = { bg: string; skin: string; hair: string; top: string; draw: 'bun' | 'curly' | 'beard' | 'bob' | 'cap' | 'silver' | 'waves' | 'spiky'; mouth: 'grin' | 'smile' | 'smirk'; glasses?: string; earring?: boolean };

/** Eight players. The number is what the server stores for each seat. */
export const LOOKS: Look[] = [
  { bg: '#FF7AA2', skin: '#C98456', hair: '#2B1420', top: '#FFD23F', draw: 'bun', mouth: 'grin', earring: true },
  { bg: '#3CCFCF', skin: '#8D5A3B', hair: '#1D1016', top: '#FF6B4A', draw: 'beard', mouth: 'smile' },
  { bg: '#FFB03A', skin: '#F2C39B', hair: '#8A3B1E', top: '#7B4FE0', draw: 'bob', mouth: 'smile', glasses: '#2B1420' },
  { bg: '#A98BFF', skin: '#B77347', hair: '#23131C', top: '#2FC59A', draw: 'curly', mouth: 'grin' },
  { bg: '#7DDB7A', skin: '#E3A97C', hair: '#3A2018', top: '#E8437A', draw: 'cap', mouth: 'smirk' },
  { bg: '#FF8C6B', skin: '#A9683F', hair: '#E9E4EC', top: '#2F6FD6', draw: 'silver', mouth: 'smile', glasses: '#FFE08A' },
  { bg: '#6FB2FF', skin: '#D69A6B', hair: '#4A1D3D', top: '#FF9F2E', draw: 'waves', mouth: 'smirk', earring: true },
  { bg: '#F5D547', skin: '#7A4A30', hair: '#150C12', top: '#C93BA5', draw: 'spiky', mouth: 'grin' },
];

const BACK: Partial<Record<Look['draw'], string>> = {
  bun: 'M22 52C18 24 34 14 50 14C66 14 82 24 78 52C80 62 74 68 70 68H30C26 68 20 62 22 52Z',
  bob: 'M18 74C14 30 30 12 50 12C70 12 86 30 82 74C76 80 68 78 66 72H34C32 78 24 80 18 74Z',
  waves: 'M14 90C20 78 10 70 16 58C10 30 28 10 50 10C72 10 90 30 84 58C90 70 80 78 86 90C74 96 66 88 66 78H34C34 88 26 96 14 90Z',
};
const FRONT: Record<Look['draw'], string> = {
  bun: 'M25 46C24 24 38 17 50 17C62 17 76 24 75 46C70 34 60 28 50 28C40 28 30 34 25 46Z',
  beard: 'M25 44C22 22 38 14 52 14C68 14 78 24 75 44C72 38 70 33 64 31C52 34 38 32 31 31C28 34 26 38 25 44Z',
  bob: 'M24 50C22 26 36 16 50 16C64 16 78 26 76 50C72 42 70 36 66 32C56 40 36 42 28 38C26 42 25 46 24 50Z',
  curly: '',
  cap: 'M24 40C24 20 36 12 50 12C64 12 76 20 76 40Z',
  silver: 'M25 46C20 26 34 14 50 14C68 14 80 26 75 46C74 38 72 32 66 28C58 24 46 30 32 28C28 34 26 40 25 46Z',
  waves: 'M24 52C20 26 36 14 50 14C64 14 80 26 76 52C74 40 64 30 50 22C40 32 28 38 24 52Z',
  spiky: 'M25 44L20 30L30 31L28 16L40 24L46 8L54 22L66 11L67 25L80 20L74 33L78 40L75 44C70 34 60 31 50 31C40 31 30 34 25 44Z',
};
const MOUTH = {
  grin: <Path d="M39 63C42 74 58 74 61 63C54 65 46 65 39 63Z" fill="#6B1A2B" stroke="#FFF" strokeWidth={2.5} strokeLinejoin="round" />,
  smile: <Path d="M41 65C45 71 55 71 59 65" stroke="#5A1D22" strokeWidth={3.4} strokeLinecap="round" fill="none" />,
  smirk: <Path d="M43 67C49 70 56 68 60 62" stroke="#5A1D22" strokeWidth={3.4} strokeLinecap="round" fill="none" />,
};

/** `bust` leaves out the coloured disc and shows more of the shoulders. */
export function Face({ look, size, bust }: { look: number; size: number; bust?: boolean }) {
  const k = LOOKS[look % LOOKS.length];
  return (
    <Svg width={size} height={bust ? size * 1.2 : size} viewBox={bust ? '0 0 100 120' : '0 0 100 100'}>
      {!bust && <Rect width={100} height={100} fill={k.bg} />}
      {BACK[k.draw] && <Path d={BACK[k.draw]} fill={k.hair} />}
      {k.draw === 'bun' && <Circle cx={50} cy={11} r={11} fill={k.hair} />}
      {k.draw === 'curly' && [[24, 40, 13], [28, 25, 14], [42, 15, 14], [58, 15, 14], [72, 25, 14], [76, 40, 13]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill={k.hair} />)}
      <Path d="M4 124C6 96 24 88 40 86H60C76 88 94 96 96 124Z" fill={k.top} />
      <Path d="M41 72H59V86C59 94 41 94 41 86Z" fill={k.skin} />
      <Path d="M41 78C46 84 54 84 59 78V82C54 88 46 88 41 82Z" fill="#000" opacity={0.18} />
      <Circle cx={25} cy={51} r={6} fill={k.skin} />
      <Circle cx={75} cy={51} r={6} fill={k.skin} />
      <Path d="M26 44C26 26 38 20 50 20C62 20 74 26 74 44C74 64 64 79 50 79C36 79 26 64 26 44Z" fill={k.skin} />
      <Ellipse cx={34} cy={60} rx={6} ry={4} fill="#FF4D5E" opacity={0.28} />
      <Ellipse cx={66} cy={60} rx={6} ry={4} fill="#FF4D5E" opacity={0.28} />
      {k.draw === 'beard' && <Path d="M25 50C27 76 38 84 50 84C62 84 73 76 75 50C70 60 66 58 60 59C54 57 46 57 40 59C34 58 30 60 25 50Z" fill={k.hair} />}
      {k.draw === 'curly' && <G fill={k.hair}>{[[33, 27], [43, 23], [54, 22], [65, 26]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={8} />)}</G>}
      {!!FRONT[k.draw] && <Path d={FRONT[k.draw]} fill={k.draw === 'cap' ? '#E8437A' : k.hair} />}
      {k.draw === 'cap' && (
        <G>
          <Path d="M22 38C40 32 66 32 90 40C92 45 86 46 80 45C60 40 40 40 24 44Z" fill="#B92A5C" />
          <Circle cx={50} cy={12} r={3.5} fill="#B92A5C" />
        </G>
      )}
      <G stroke={k.draw === 'silver' ? '#D8D0DC' : k.hair} strokeWidth={3} strokeLinecap="round" fill="none">
        <Path d="M34 42C37 39 42 39 44 41" />
        <Path d="M56 41C58 39 63 39 66 42" />
      </G>
      <G fill="#24121C">
        <Ellipse cx={39.5} cy={50} rx={3.6} ry={4.6} />
        <Ellipse cx={60.5} cy={50} rx={3.6} ry={4.6} />
      </G>
      <Circle cx={41} cy={48.2} r={1.4} fill="#FFF" />
      <Circle cx={62} cy={48.2} r={1.4} fill="#FFF" />
      {k.glasses && (
        <G stroke={k.glasses} strokeWidth={2.8} fill="#FFFFFF" fillOpacity={0.16}>
          <Circle cx={39} cy={50} r={9.5} />
          <Circle cx={61} cy={50} r={9.5} />
          <Path d="M48.5 49H51.5" />
        </G>
      )}
      <Path d="M50 52C48 57 48 59 51 59" stroke="#000" strokeOpacity={0.3} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      {k.draw === 'beard' ? <Path d="M41 66C44 74 56 74 59 66C54 68 46 68 41 66Z" fill="#FFF" stroke="#E58A7B" strokeWidth={2} strokeLinejoin="round" /> : MOUTH[k.mouth]}
      {k.earring && [24, 76].map((x) => <Circle key={x} cx={x} cy={59.5} r={2.8} fill="#FFD23F" />)}
    </Svg>
  );
}
