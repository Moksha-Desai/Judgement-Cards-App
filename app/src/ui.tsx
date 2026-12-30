import * as Haptics from 'expo-haptics';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text as RNText, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import type { Card, Suit } from '../../server/src/protocol';

/** Saffron is reserved for "your move" and the one main action on a screen. */
export const colors = {
  bg: '#141A3C',
  panel: '#232C60',
  panelEdge: '#0D1230',
  line: '#3A4687',
  table: '#34419A',
  tableLine: '#4A58B8',
  rim: '#0C1029',
  rimEdge: '#5866C9',
  plate: '#0F1431',
  text: '#FFFBF2',
  muted: '#B4BCE8',
  accent: '#FFB22E',
  accentEdge: '#C97F0A',
  good: '#7FE0B0',
  paper: '#FFFDF7',
  ink: '#1B1B2A',
  red: '#C8202F',
  dim: '#8F94AE',
};
/** One per seat, so people are recognised by colour as well as name. */
export const PEOPLE = ['#F28FAE', '#62CBD9', '#A3D67C', '#C3A2F7', '#F08C8C', '#86B4FF', '#D9C48A'];

export const SUIT = { S: '♠', D: '♦', C: '♣', H: '♥' } as const;
export const SUIT_NAME = { S: 'Spades', D: 'Diamonds', C: 'Clubs', H: 'Hearts' } as const;
const rankName = (r: number) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[r] ?? String(r);
export const suitColor = (s: Suit) => (s === 'D' || s === 'H' ? colors.red : colors.ink);
const rounded = Platform.select({ ios: 'ui-rounded', default: undefined });

export const buzz = {
  tap: () => void Haptics.selectionAsync().catch(() => {}),
  turn: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}),
  win: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
};

export function Text({ style, ...rest }: TextProps) {
  return <RNText maxFontSizeMultiplier={1.25} {...rest} style={[{ color: colors.text, fontFamily: rounded }, style]} />;
}

type ButtonProps = { title: string; onPress: () => void; disabled?: boolean; kind?: 'main' | 'plain' | 'quiet'; small?: boolean; style?: StyleProp<ViewStyle> };

/** A chunky button that visibly presses down, like a game piece. */
export function Button({ title, onPress, disabled, kind = 'main', small, style }: ButtonProps) {
  const press = () => {
    buzz.tap();
    onPress();
  };
  if (kind === 'quiet') {
    return (
      <Pressable accessibilityRole="button" disabled={disabled} onPress={press} style={({ pressed }) => [{ padding: 12, alignItems: 'center' }, (pressed || disabled) && { opacity: 0.5 }, style]}>
        <Text style={{ color: colors.muted, fontSize: 16, fontWeight: '600' }}>{title}</Text>
      </Pressable>
    );
  }
  const main = kind === 'main' && !disabled;
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={press} style={[{ borderRadius: small ? 14 : 18, backgroundColor: main ? colors.accentEdge : colors.panelEdge, paddingBottom: small ? 3 : 5 }, style]}>
      {({ pressed }) => (
        <View
          style={{
            borderRadius: small ? 14 : 18,
            backgroundColor: main ? colors.accent : colors.panel,
            paddingVertical: small ? 9 : 16,
            paddingHorizontal: small ? 14 : 18,
            alignItems: 'center',
            transform: [{ translateY: pressed ? (small ? 3 : 5) : 0 }],
          }}
        >
          <Text style={{ color: main ? colors.ink : disabled ? colors.muted : colors.text, fontSize: small ? 15 : 19, fontWeight: '800' }}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

type CardProps = { card: Card; onPress?: () => void; dim?: boolean; width?: number };

export function PlayingCard({ card, onPress, dim, width = 52 }: CardProps) {
  const color = suitColor(card.suit);
  const line = Math.round(width * 0.34);
  return (
    <Pressable
      accessibilityLabel={`${rankName(card.rank)} of ${SUIT_NAME[card.suit]}`}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, { width, height: Math.round(width * 1.42), borderRadius: width * 0.15 }, dim && { backgroundColor: colors.dim }]}
    >
      <Text allowFontScaling={false} style={{ color, fontSize: line, lineHeight: line * 1.15, fontWeight: '800', letterSpacing: card.rank === 10 ? -1.5 : 0 }}>{rankName(card.rank)}</Text>
      <Text allowFontScaling={false} style={{ color, fontSize: line * 0.8, lineHeight: line * 0.95 }}>{SUIT[card.suit]}</Text>
      <Text allowFontScaling={false} style={{ position: 'absolute', right: width * 0.09, bottom: width * 0.02, color, fontSize: width * 0.56, lineHeight: width * 0.7 }}>{SUIT[card.suit]}</Text>
    </Pressable>
  );
}

export function Sheet({ title, visible, onClose, children }: { title: string; visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.heading}>{title}</Text>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 14 }}>{children}</ScrollView>
          <Button kind="plain" title="Done" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

export const styles = StyleSheet.create({
  screen: { flexGrow: 1, padding: 20, gap: 14, width: '100%', maxWidth: 520, alignSelf: 'center' },
  title: { fontSize: 38, lineHeight: 42, fontWeight: '900', textAlign: 'center', letterSpacing: -0.5 },
  heading: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  text: { fontSize: 16, lineHeight: 22 },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 20, textAlign: 'center' },
  input: { backgroundColor: colors.plate, color: colors.text, borderWidth: 2, borderColor: colors.line, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 18, fontWeight: '600', fontFamily: rounded },
  panel: { backgroundColor: colors.panel, borderRadius: 18, padding: 14, gap: 6 },
  card: { backgroundColor: colors.paper, paddingLeft: 5, paddingTop: 2, alignItems: 'flex-start', overflow: 'hidden', borderWidth: 1, borderColor: '#CFCBDD' },
  backdrop: { flex: 1, backgroundColor: 'rgba(5,7,22,0.75)', justifyContent: 'center', padding: 18 },
  sheet: { backgroundColor: colors.bg, borderWidth: 2, borderColor: colors.line, borderRadius: 24, padding: 18, gap: 16, width: '100%', maxWidth: 520, maxHeight: '88%', alignSelf: 'center' },
});
