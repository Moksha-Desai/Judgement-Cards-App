import * as Haptics from 'expo-haptics';
import { useId } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text as RNText, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { Card, Suit } from '../../server/src/protocol';
import { SuitIcon } from './Suit';

/** Gold is reserved for "your move" and the one main action on a screen. */
export const colors = {
  bg: '#1B0B3B',
  panel: '#4A2080',
  panelTop: '#6A34A8',
  panelEdge: '#250C47',
  line: '#7A4BB8',
  plate: '#1F0A3A',
  text: '#FFF9EE',
  muted: '#DCC8F2',
  accent: '#FFC93C',
  accentTop: '#FFE27A',
  accentEdge: '#C9780A',
  good: '#8CF0B4',
  paper: '#FFFDF6',
  ink: '#25102F',
  red: '#D91E41',
  dim: '#B3A3C6',
};

export const SUIT_NAME = { S: 'Spades', D: 'Diamonds', C: 'Clubs', H: 'Hearts' } as const;
export const rankName = (r: number) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[r] ?? String(r);
export const suitColor = (s: Suit) => (s === 'D' || s === 'H' ? colors.red : colors.ink);
export const FONT = { regular: 'Baloo2_600SemiBold', bold: 'Baloo2_700Bold', heavy: 'Baloo2_800ExtraBold' };

export const buzz = {
  tap: () => void Haptics.selectionAsync().catch(() => {}),
  turn: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  win: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
};

/** Text in the game's own font. The weight picks the font file. */
export function Text({ style, ...rest }: TextProps) {
  const { fontWeight, ...flat } = StyleSheet.flatten([{ color: colors.text, fontSize: 16 }, style]) as TextStyle;
  const weight = Number(fontWeight ?? 600);
  const fontFamily = weight >= 800 ? FONT.heavy : weight >= 700 ? FONT.bold : FONT.regular;
  return <RNText maxFontSizeMultiplier={1.2} {...rest} style={{ lineHeight: Math.round((flat.fontSize ?? 16) * 1.3), ...flat, fontFamily }} />;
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

/** A glossy, chunky button that visibly presses down. */
export function Button({ title, onPress, disabled, kind = 'main', small, style }: ButtonProps) {
  const press = () => {
    buzz.tap();
    onPress();
  };
  if (kind === 'quiet') {
    return (
      <Pressable accessibilityRole="button" disabled={disabled} onPress={press} style={({ pressed }) => [{ padding: 8, alignItems: 'center' }, (pressed || disabled) && { opacity: 0.5 }, style]}>
        <Text style={{ color: colors.muted, fontSize: 17, fontWeight: '700' }}>{title}</Text>
      </Pressable>
    );
  }
  const main = kind === 'main';
  const radius = small ? 16 : 22;
  const depth = small ? 4 : 6;
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={press} style={[{ borderRadius: radius, backgroundColor: main ? colors.accentEdge : colors.panelEdge, paddingBottom: depth, opacity: disabled ? 0.5 : 1 }, style]}>
      {({ pressed }) => (
        <View style={{ borderRadius: radius, paddingVertical: small ? 6 : 12, paddingHorizontal: small ? 14 : 18, alignItems: 'center', transform: [{ translateY: pressed ? depth : 0 }] }}>
          <Fill radius={radius} from={main ? colors.accentTop : colors.panelTop} to={main ? '#FFB21A' : colors.panel} />
          <View pointerEvents="none" style={{ position: 'absolute', top: 3, left: radius * 0.6, right: radius * 0.6, height: 3, borderRadius: 2, backgroundColor: '#FFF', opacity: main ? 0.65 : 0.25 }} />
          <Text numberOfLines={1} style={{ color: main ? colors.ink : colors.text, fontSize: small ? 16 : 22, fontWeight: '800' }}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

type CardProps = { card: Card; onPress?: () => void; dim?: boolean; width?: number };

export function PlayingCard({ card, onPress, dim, width = 52 }: CardProps) {
  const color = suitColor(card.suit);
  const rank = width * 0.42;
  return (
    <Pressable
      accessibilityLabel={`${rankName(card.rank)} of ${SUIT_NAME[card.suit]}`}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, { width, height: Math.round(width * 1.42), borderRadius: width * 0.16, backgroundColor: dim ? colors.dim : colors.paper }]}
    >
      <Text allowFontScaling={false} style={{ position: 'absolute', left: width * 0.09, top: -width * 0.02, color, fontSize: rank, lineHeight: rank * 1.2, fontWeight: '800', letterSpacing: card.rank === 10 ? -width * 0.03 : 0 }}>{rankName(card.rank)}</Text>
      <View style={{ position: 'absolute', left: width * 0.1, top: width * 0.46 }}><SuitIcon suit={card.suit} size={width * 0.24} color={color} /></View>
      <View style={{ position: 'absolute', right: width * 0.07, bottom: width * 0.09 }}><SuitIcon suit={card.suit} size={width * 0.56} color={color} /></View>
    </Pressable>
  );
}

export function CardBack({ width }: { width: number }) {
  return (
    <View style={[styles.card, { width, height: Math.round(width * 1.42), borderRadius: width * 0.16, backgroundColor: colors.paper, padding: width * 0.07 }]}>
      <Svg width="100%" height="100%" viewBox="0 0 86 128" preserveAspectRatio="none">
        <Rect width={86} height={128} rx={9} fill="#E23D74" />
        <Path d="M43 0L86 64L43 128L0 64ZM43 22L71 64L43 106L15 64Z" fill="#FFC93C" fillRule="evenodd" />
        <Path d="M43 40L59 64L43 88L27 64Z" fill="#8E1F63" />
      </Svg>
    </View>
  );
}

export function Sheet({ title, visible, onClose, children }: { title: string; visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Fill radius={26} from="#54258F" to="#2C1058" />
          <Text style={[styles.heading, { fontSize: 26 }]}>{title}</Text>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 14 }}>{children}</ScrollView>
          <Button kind="plain" title="Done" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  screen: { flexGrow: 1, padding: 20, gap: 12, width: '100%', maxWidth: 520, alignSelf: 'center' },
  title: { fontSize: 50, lineHeight: 52, fontWeight: '800', textAlign: 'center', textShadowColor: '#5A1259', textShadowOffset: { width: 0, height: 5 }, textShadowRadius: 0 },
  heading: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  text: { fontSize: 16, lineHeight: 21 },
  muted: { color: colors.muted, fontSize: 16, lineHeight: 21, textAlign: 'center' },
  input: { backgroundColor: colors.plate, color: colors.text, borderWidth: 3, borderColor: colors.line, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 20, fontFamily: FONT.bold },
  panel: { backgroundColor: 'rgba(74,32,128,0.75)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  card: { overflow: 'hidden', borderWidth: 1, borderColor: '#D8C9E0' },
  backdrop: { flex: 1, backgroundColor: 'rgba(12,3,28,0.78)', justifyContent: 'center', padding: 18 },
  sheet: { borderWidth: 3, borderColor: colors.line, borderRadius: 29, padding: 18, gap: 14, width: '100%', maxWidth: 520, maxHeight: '90%', alignSelf: 'center' },
});
