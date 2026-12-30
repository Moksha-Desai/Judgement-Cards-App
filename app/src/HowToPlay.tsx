import { View } from 'react-native';
import { colors, PlayingCard, Sheet, styles, Text } from './ui';

const STEPS: { title: string; body: string; cards: [('S' | 'D' | 'C' | 'H'), number][] }[] = [
  { title: 'Bid', body: 'Look at your cards and say how many tricks you will win. The dealer bids last, and the bids may not add up to the number of tricks.', cards: [['S', 14]] },
  { title: 'Follow suit', body: 'Play the suit that was led if you have it. If you don’t, play anything.', cards: [['H', 9]] },
  { title: 'Win tricks', body: 'The highest card of the suit led wins, unless someone plays trump. Trump changes every round.', cards: [['C', 12]] },
  { title: 'Hit your bid exactly', body: 'Exactly right scores 10 plus your bid. One too many or too few scores nothing.', cards: [['D', 10]] },
  { title: 'Mind your pace', body: 'Take a while over a real choice and everyone sees you hesitate. Play a strong card fast and you look confident. Bluff if you like.', cards: [['S', 13]] },
];

export function HowToPlay({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet title="How to play" visible={visible} onClose={onClose}>
      {STEPS.map((s, i) => (
        <View key={s.title} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', paddingLeft: 5 }}>
          <View style={{ transform: [{ rotate: i % 2 ? '5deg' : '-5deg' }] }}>
            <PlayingCard card={{ suit: s.cards[0][0], rank: s.cards[0][1] }} width={46} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: '700' }}>{s.title}</Text>
            <Text style={[styles.text, { color: colors.muted, fontSize: 15, lineHeight: 20 }]}>{s.body}</Text>
          </View>
        </View>
      ))}
    </Sheet>
  );
}
