import { useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import type { RoomView } from '../../server/src/protocol';
import { Scoreboard } from './Scoreboard';
import { Avatar } from './Avatar';
import { Speech, TalkButton } from './Talk';
import { Button, buzz, colors, Fill, Sheet, styles, Text } from './ui';
import type { Room } from './useRoom';

export function Final({ room, view }: { room: Room; view: RoomView }) {
  const [scores, setScores] = useState(false);
  const order = view.players.map((p, i) => ({ ...p, i })).sort((a, b) => b.score - a.score);
  const place = (score: number) => 1 + order.findIndex((q) => q.score === score);
  const label = (p: { i: number; name: string }) => (p.i === view.you ? 'You' : p.name);
  const won = place(view.players[view.you].score) === 1;
  const winners = order.filter((p) => place(p.score) === 1);
  const title = winners.length > 1 ? 'A tie' : won ? 'You win' : `${winners[0].name} wins`;
  const podium = [order[1], order[0], order[2]];

  useEffect(() => {
    if (won) buzz.win();
  }, [won]);
  const share = () =>
    Share.share({ message: `The Judgement Table\n${order.map((p) => `${place(p.score)}. ${p.name}: ${p.score}`).join('\n')}` }).catch(() => {});

  return (
    <View style={[styles.screen, { justifyContent: 'center' }]}>
      <Text serif style={styles.title}>{title}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 10, marginTop: 10 }}>
        {podium.map((p) => {
          const rank = place(p.score);
          return (
            <View key={p.i} style={{ flex: 1, maxWidth: 116, alignItems: 'center', gap: 6 }}>
              <Speech said={room.said[p.i]} style={{ top: -22, alignSelf: 'center' }} />
              <Avatar name={p.name} tone={p.avatar} active={rank === 1} size={rank === 1 ? 84 : 60} />
              <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: '600', marginTop: 4 }}>{label(p)}</Text>
              <View style={{ alignSelf: 'stretch', height: [0, 124, 88, 62][rank], borderTopLeftRadius: 8, borderTopRightRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                <Fill from={rank === 1 ? colors.accentTop : '#5E1A2B'} to={rank === 1 ? colors.accentLow : '#35101B'} />
                <Text serif style={{ fontSize: 34, lineHeight: 42, color: rank === 1 ? colors.ink : colors.text }}>{p.score}</Text>
              </View>
            </View>
          );
        })}
      </View>
      {order.length > 3 && (
        <View style={[styles.panel, { marginTop: -12, borderTopLeftRadius: 0, borderTopRightRadius: 0, backgroundColor: colors.plate }]}>
          {order.slice(3).map((p) => (
            <View key={p.i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 }}>
              <Text style={styles.text}>{place(p.score)}.  {label(p)}</Text>
              <Text style={[styles.text, { fontWeight: '600' }]}>{p.score}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={{ alignItems: 'center', zIndex: 10 }}><TalkButton room={room} /></View>
      {view.you === view.host ? <Button title="Play again" onPress={() => room.send({ t: 'again' })} /> : <Text style={styles.muted}>Waiting for {view.players[view.host].name} to deal again</Text>}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button kind="plain" style={{ flex: 1 }} title="Every round" onPress={() => setScores(true)} />
        <Button kind="plain" style={{ flex: 1 }} title="Share result" onPress={share} />
      </View>
      <Button kind="quiet" title="Leave room" onPress={room.leave} />
      <Sheet title="Every round" visible={scores} onClose={() => setScores(false)}>
        <Scoreboard view={view} />
      </Sheet>
    </View>
  );
}
