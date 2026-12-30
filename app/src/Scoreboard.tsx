import { ScrollView, useWindowDimensions, View } from 'react-native';
import type { RoomView } from '../../server/src/protocol';
import { SuitIcon } from './Suit';
import { colors, styles, Text } from './ui';

export function Scoreboard({ view }: { view: RoomView }) {
  // Fit every player on screen when possible, and scroll sideways only when names would get too narrow.
  const room = Math.min(useWindowDimensions().width, 520) - 76;
  const width = Math.max(50, Math.min(76, Math.floor(room / (view.players.length + 1))));
  const cell = { width, textAlign: 'center' as const, paddingVertical: 5, fontSize: 14, fontWeight: '600' as const };
  const best = Math.max(...view.players.map((p) => p.score));
  return (
    <View style={{ gap: 8 }}>
      <ScrollView horizontal contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
        <View style={{ borderRadius: 10, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', backgroundColor: 'rgba(216,178,106,0.12)' }}>
            <Text style={[cell, { color: colors.muted }]}>Cards</Text>
            {view.players.map((p, i) => (
              <Text key={i} numberOfLines={1} style={[cell, { fontWeight: '700' }]}>{i === view.you ? 'You' : p.name}</Text>
            ))}
          </View>
          {view.history.map((r, n) => (
            <View key={n} style={{ flexDirection: 'row', backgroundColor: n % 2 ? colors.plate : 'transparent' }}>
              <View style={{ width, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: colors.muted, fontSize: 15 }}>{r.cards}</Text>
                <SuitIcon suit={r.trump} size={13} color={r.trump === 'D' || r.trump === 'H' ? colors.redSoft : colors.text} />
              </View>
              {r.points.map((pts, i) => (
                <Text key={i} style={[cell, { color: pts ? colors.good : colors.muted }]}>{pts ? `+${pts}` : `${r.won[i]} of ${r.bids[i]}`}</Text>
              ))}
            </View>
          ))}
          <View style={{ flexDirection: 'row', backgroundColor: 'rgba(216,178,106,0.12)' }}>
            <Text style={[cell, { color: colors.muted }]}>Total</Text>
            {view.players.map((p, i) => (
              <Text key={i} style={[cell, { fontSize: 18, fontWeight: '700' }, best > 0 && p.score === best && { color: colors.accent }]}>{p.score}</Text>
            ))}
          </View>
        </View>
      </ScrollView>
      <Text style={[styles.muted, { fontSize: 14 }]}>{view.history.length ? 'Green is an exact bid. Grey shows tricks won of tricks bid.' : 'Scores appear after the first round.'}</Text>
    </View>
  );
}
