import { ScrollView, Text, View } from 'react-native';
import type { RoomView } from '../../server/src/protocol';
import { colors, styles, SUIT } from './ui';

export function Scoreboard({ view }: { view: RoomView }) {
  const cell = { width: 72, color: colors.paper, textAlign: 'center' as const, paddingVertical: 4 };
  return (
    <View style={styles.panel}>
      <ScrollView horizontal>
        <View>
          <View style={{ flexDirection: 'row' }}>
            <Text style={cell}>Round</Text>
            {view.players.map((p, i) => (
              <Text key={i} numberOfLines={1} style={[cell, { fontWeight: '700' }]}>{p.name}</Text>
            ))}
          </View>
          {view.history.map((r, n) => (
            <View key={n} style={{ flexDirection: 'row' }}>
              <Text style={cell}>{r.cards} {SUIT[r.trump]}</Text>
              {r.points.map((pts, i) => (
                <Text key={i} style={[cell, !pts && { color: colors.muted }]}>{pts} ({r.won[i]}/{r.bids[i]})</Text>
              ))}
            </View>
          ))}
          <View style={{ flexDirection: 'row' }}>
            <Text style={[cell, { color: colors.gold }]}>Total</Text>
            {view.players.map((p, i) => (
              <Text key={i} style={[cell, { color: colors.gold, fontWeight: '800' }]}>{p.score}</Text>
            ))}
          </View>
        </View>
      </ScrollView>
      <Text style={styles.muted}>Points (tricks won / bid)</Text>
    </View>
  );
}
