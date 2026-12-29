import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Card, Suit } from '../../server/src/protocol';

export const colors = { felt: '#0f4c3a', panel: '#17614b', ink: '#1b1b1b', paper: '#fffdf7', gold: '#f2c14e', muted: '#a9c9bd', red: '#c0392b' };
export const SUIT = { S: '♠', D: '♦', C: '♣', H: '♥' } as const;
export const SUIT_NAME = { S: 'Spades', D: 'Diamonds', C: 'Clubs', H: 'Hearts' } as const;
const rankName = (r: number) => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[r] ?? String(r);
export const suitColor = (s: Suit) => (s === 'D' || s === 'H' ? colors.red : colors.ink);

export function Button({ title, onPress, disabled, plain }: { title: string; onPress: () => void; disabled?: boolean; plain?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, plain && styles.plain, (disabled || pressed) && { opacity: 0.45 }]}
    >
      <Text style={[styles.buttonText, plain && { color: colors.paper }]}>{title}</Text>
    </Pressable>
  );
}

type CardProps = { card: Card; onPress?: () => void; dim?: boolean; width?: number; height?: number; corner?: boolean };

/** `corner` puts the rank and suit top left, so they stay readable when cards overlap in a hand. */
export function PlayingCard({ card, onPress, dim, width = 52, height = 74, corner }: CardProps) {
  const color = suitColor(card.suit);
  return (
    <Pressable
      accessibilityLabel={`${rankName(card.rank)} of ${SUIT_NAME[card.suit]}`}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, { width, height }, corner && styles.cornerCard, dim && { backgroundColor: '#a7b3ab' }]}
    >
      <Text style={[styles.rank, { color }]}>{rankName(card.rank)}</Text>
      <Text style={[styles.suit, { color }]}>{SUIT[card.suit]}</Text>
    </Pressable>
  );
}

export const Row = ({ children }: { children: React.ReactNode }) => <View style={styles.row}>{children}</View>;

export const styles = StyleSheet.create({
  screen: { flexGrow: 1, padding: 20, gap: 14 },
  title: { color: colors.paper, fontSize: 34, fontWeight: '800', textAlign: 'center' },
  heading: { color: colors.paper, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  text: { color: colors.paper, fontSize: 16 },
  muted: { color: colors.muted, fontSize: 14, textAlign: 'center' },
  input: { backgroundColor: colors.paper, color: colors.ink, borderRadius: 10, padding: 14, fontSize: 18 },
  button: { backgroundColor: colors.gold, borderRadius: 10, paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center' },
  plain: { backgroundColor: colors.panel },
  buttonText: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  panel: { backgroundColor: colors.panel, borderRadius: 12, padding: 12, gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', alignItems: 'center' },
  card: { width: 52, height: 74, backgroundColor: colors.paper, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#c9c3b2' },
  cornerCard: { alignItems: 'flex-start', justifyContent: 'flex-start', paddingLeft: 5, paddingTop: 3 },
  rank: { fontSize: 20, fontWeight: '800' },
  suit: { fontSize: 22 },
});
