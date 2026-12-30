import * as Haptics from 'expo-haptics';
import { useId } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text as RNText, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import Svg, { Defs, G, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { Card, Suit } from '../../server/src/protocol';
import { Engraving } from './Ornament';
import { SuitIcon } from './Suit';

/** Brass is reserved for "your move" and the one main action on a screen. */
export const colors = {
  bg: '#120E0F',
  sheet: '#1D1718',
  line: 'rgba(216,178,106,0.38)',
  plate: '#171213',
  text: '#F4ECDE',
  muted: '#B3A697',
  accent: '#D8B26A',
  accentTop: '#E9CB8E',
  accentLow: '#BF9549',
  good: '#A9CBA0',
  paper: '#F8F2E4',
  ink: '#1A1415',
  red: '#A3182D',
  redSoft: '#D9606F',
  wine: '#4C1322',
  dim: '#A89F92',
};

export const SUIT_NAME = { S: 'Spades', D: 'Diamonds', C: 'Clubs', H: 'Hearts' } as const;
export const rankName = (r: number) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[r] ?? String(r);
export const suitColor = (s: Suit) => (s === 'D' || s === 'H' ? colors.red : colors.ink);
export const SERIF = 'BodoniModa_600SemiBold';

export const buzz = {
  tap: () => void Haptics.selectionAsync().catch(() => {}),
  turn: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  win: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
};

/** The phone's own font for reading; `serif` for titles, card ranks and big numbers. */
export function Text({ style, serif, ...rest }: TextProps & { serif?: boolean }) {
  return <RNText maxFontSizeMultiplier={1.2} {...rest} style={[{ color: colors.text, fontSize: 16 }, style, serif && { fontFamily: SERIF, fontWeight: 'normal' }]} />;
}

/** A top-to-bottom gradient that fills its parent. */
export function Fill({ from, to, radius = 0 }: { from: string; to: string; radius?: number }) {
  const id = `f${useId().replace(/\W/g, '')}`;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

type ButtonProps = { title: string; onPress: () => void; disabled?: boolean; kind?: 'main' | 'plain' | 'quiet'; small?: boolean; style?: StyleProp<ViewStyle> };

export function Button({ title, onPress, disabled, kind = 'main', small, style }: ButtonProps) {
  const press = () => {
    buzz.tap();
    onPress();
  };
  const main = kind === 'main';
  const quiet = kind === 'quiet';
  const radius = small ? 10 : 14;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => [
        { borderRadius: radius, minHeight: small ? 38 : quiet ? 40 : 54, paddingHorizontal: small ? 14 : 18, alignItems: 'center', justifyContent: 'center' },
        kind === 'plain' && { borderWidth: 1, borderColor: colors.line, backgroundColor: 'rgba(18,14,15,0.55)' },
        pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      {main && <Fill radius={radius} from={colors.accentTop} to={colors.accentLow} />}
      <Text numberOfLines={1} style={{ color: main ? colors.ink : quiet ? colors.muted : colors.text, fontSize: small ? 15 : quiet ? 16 : 18, fontWeight: main ? '700' : '600' }}>{title}</Text>
    </Pressable>
  );
}

type CardProps = { card: Card; onPress?: () => void; dim?: boolean; width?: number };

export function PlayingCard({ card, onPress, dim, width = 52 }: CardProps) {
  const color = suitColor(card.suit);
  const rank = width * 0.4;
  return (
    <Pressable
      accessibilityLabel={`${rankName(card.rank)} of ${SUIT_NAME[card.suit]}`}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, { width, height: Math.round(width * 1.42), borderRadius: width * 0.11, backgroundColor: dim ? colors.dim : colors.paper }]}
    >
      <Text serif allowFontScaling={false} style={{ position: 'absolute', left: width * 0.09, top: width * 0.02, color, fontSize: rank, lineHeight: rank * 1.15, letterSpacing: card.rank === 10 ? -width * 0.045 : 0 }}>{rankName(card.rank)}</Text>
      <View style={{ position: 'absolute', left: width * 0.11, top: width * 0.5 }}><SuitIcon suit={card.suit} size={width * 0.2} color={color} /></View>
      <View style={{ position: 'absolute', right: width * 0.1, bottom: width * 0.12 }}><SuitIcon suit={card.suit} size={width * 0.48} color={color} /></View>
    </Pressable>
  );
}

/** Wine and brass, with the same engraving as the table. */
export function CardBack({ width }: { width: number }) {
  return (
    <View style={[styles.card, { width, height: Math.round(width * 1.42), borderRadius: width * 0.11, backgroundColor: colors.paper, padding: width * 0.05 }]}>
      <Svg width="100%" height="100%" viewBox="0 0 200 292" preserveAspectRatio="xMidYMid slice">
        <Rect width={200} height={292} rx={12} fill={colors.wine} />
        <G transform="translate(0 46)"><Engraving core color={colors.accent} width={0.8} /></G>
        <Rect x={9} y={9} width={182} height={274} rx={8} fill="none" stroke={colors.accent} strokeWidth={1.6} />
      </Svg>
    </View>
  );
}

export function Sheet({ title, visible, onClose, children }: { title: string; visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text serif style={[styles.heading, { fontSize: 27 }]}>{title}</Text>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 14 }}>{children}</ScrollView>
          <Button kind="plain" title="Done" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  screen: { flexGrow: 1, padding: 20, gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center' },
  title: { fontSize: 44, lineHeight: 50, textAlign: 'center', letterSpacing: -0.5 },
  heading: { fontSize: 23, textAlign: 'center' },
  text: { fontSize: 16, lineHeight: 22 },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  input: { backgroundColor: 'rgba(18,14,15,0.6)', color: colors.text, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 16, height: 54, fontSize: 18 },
  panel: { backgroundColor: 'rgba(23,18,19,0.8)', borderWidth: 1, borderColor: 'rgba(216,178,106,0.2)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, gap: 3 },
  card: { overflow: 'hidden', borderWidth: 1, borderColor: '#CFC5B2' },
  backdrop: { flex: 1, backgroundColor: 'rgba(6,4,5,0.8)', justifyContent: 'center', padding: 18 },
  sheet: { backgroundColor: colors.sheet, borderWidth: 1, borderColor: colors.line, borderRadius: 20, padding: 20, gap: 16, width: '100%', maxWidth: 520, maxHeight: '90%', alignSelf: 'center' },
});
