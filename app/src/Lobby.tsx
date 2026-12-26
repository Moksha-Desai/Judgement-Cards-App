import { useState } from 'react';
import { Share, Text, View } from 'react-native';
import type { RoomView } from '../../server/src/protocol';
import { Button, Row, styles } from './ui';
import type { Room } from './useRoom';

export function Lobby({ room, view }: { room: Room; view: RoomView }) {
  const [wanted, setWanted] = useState(7);
  const cards = Math.min(wanted, view.maxCards);
  const host = view.you === view.host;
  const enough = view.players.length >= 3;
  return (
    <View style={styles.screen}>
      <Text style={styles.muted}>Room code</Text>
      <Text style={styles.title}>{view.code}</Text>
      <Button title="Invite friends" onPress={() => Share.share({ message: `Join my Kachuful game. Room code: ${view.code}` }).catch(() => {})} />
      <View style={styles.panel}>
        {view.players.map((p, i) => (
          <Text key={i} style={styles.text}>
            {p.name}
            {i === view.you ? ' (you)' : ''}
            {i === view.host ? ' · host' : ''}
            {p.connected ? '' : ' · reconnecting'}
          </Text>
        ))}
      </View>
      {host ? (
        <>
          <Text style={styles.muted}>Cards in the first round (one fewer each round)</Text>
          <Row>
            {[3, 5, 7, 10, 13].filter((n) => n <= view.maxCards).map((n) => (
              <Button key={n} title={String(n)} plain={n !== cards} onPress={() => setWanted(n)} />
            ))}
          </Row>
          <Button title={enough ? 'Start game' : 'Waiting for 3 players'} disabled={!enough} onPress={() => room.send({ t: 'start', cards })} />
        </>
      ) : (
        <Text style={styles.muted}>Waiting for the host to start</Text>
      )}
      <Button plain title="Leave room" onPress={room.leave} />
    </View>
  );
}
