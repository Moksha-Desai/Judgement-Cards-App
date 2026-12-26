import { Text, View } from 'react-native';
import type { RoomView } from '../../server/src/protocol';
import { Scoreboard } from './Scoreboard';
import { Button, styles } from './ui';
import type { Room } from './useRoom';

export function Final({ room, view }: { room: Room; view: RoomView }) {
  const ranking = [...view.players].sort((a, b) => b.score - a.score);
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Final ranking</Text>
      <View style={styles.panel}>
        {ranking.map((p, i) => (
          <Text key={i} style={styles.heading}>
            {1 + ranking.findIndex((q) => q.score === p.score)}. {p.name} · {p.score}
          </Text>
        ))}
      </View>
      <Scoreboard view={view} />
      {view.you === view.host ? (
        <Button title="Play again" onPress={() => room.send({ t: 'again' })} />
      ) : (
        <Text style={styles.muted}>The host can start another game</Text>
      )}
      <Button plain title="Leave room" onPress={room.leave} />
    </View>
  );
}
