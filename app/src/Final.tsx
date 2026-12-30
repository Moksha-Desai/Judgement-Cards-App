import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Share, useWindowDimensions, View } from 'react-native';
import type { RoomView } from '../../server/src/protocol';
import { Scoreboard } from './Scoreboard';
import { SuitIcon } from './Suit';
import { Avatar } from './TableFrame';
import { LOOKS } from './Face';
import { Button, buzz, colors, Fill, Sheet, styles, Text } from './ui';
import type { Room } from './useRoom';

export function Final({ room, view }: { room: Room; view: RoomView }) {
  const [scores, setScores] = useState(false);
  const order = view.players.map((p, i) => ({ ...p, i })).sort((a, b) => b.score - a.score);
  const place = (score: number) => 1 + order.findIndex((q) => q.score === score);
  const label = (p: { i: number; name: string }) => (p.i === view.you ? 'You' : p.name);
  const won = place(view.players[view.you].score) === 1;
  const winners = order.filter((p) => place(p.score) === 1);
  const title = winners.length > 1 ? 'It’s a tie!' : won ? 'You win!' : `${winners[0].name} wins!`;
  const podium = [order[1], order[0], order[2]];

  useEffect(() => {
    if (won) buzz.win();
  }, [won]);
  const share = () =>
    Share.share({ message: `The Judgement Table\n${order.map((p) => `${place(p.score)}. ${p.name}: ${p.score}`).join('\n')}` }).catch(() => {});

  return (
    <View style={[styles.screen, { justifyContent: 'center' }]}>
      {won && <Confetti />}
      <Text style={styles.title}>{title}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 10, marginTop: 10 }}>
        {podium.map((p) => {
          const rank = place(p.score);
          return (
            <View key={p.i} style={{ flex: 1, maxWidth: 116, alignItems: 'center', gap: 6 }}>
              <Avatar look={p.avatar} active={rank === 1} size={rank === 1 ? 92 : 68} />
              <View style={{ backgroundColor: colors.plate, borderRadius: 12, paddingHorizontal: 12, maxWidth: '100%' }}>
                <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: '800' }}>{label(p)}</Text>
              </View>
              <View style={{ alignSelf: 'stretch', height: [0, 124, 88, 62][rank], borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                <Fill from={rank === 1 ? colors.accentTop : colors.panelTop} to={rank === 1 ? '#FF9F1A' : colors.panel} />
                <Text style={{ fontSize: 34, lineHeight: 42, fontWeight: '900', color: rank === 1 ? colors.ink : colors.text }}>{p.score}</Text>
              </View>
            </View>
          );
        })}
      </View>
      {order.length > 3 && (
        <View style={[styles.panel, { marginTop: -14, borderTopLeftRadius: 0, borderTopRightRadius: 0, backgroundColor: colors.plate }]}>
          {order.slice(3).map((p) => (
            <View key={p.i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 }}>
              <Text style={styles.text}>{place(p.score)}.  {label(p)}</Text>
              <Text style={[styles.text, { fontWeight: '800' }]}>{p.score}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={{ height: 4 }} />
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

/** Falling suits for the winner. Skipped when the phone asks for less motion. */
function Confetti() {
  const { width, height } = useWindowDimensions();
  const fall = useRef(new Animated.Value(0)).current;
  const [pieces] = useState(() =>
    Array.from({ length: 28 }, (_, i) => ({ x: Math.random() * width, delay: Math.random() * 0.45, size: 16 + Math.random() * 16, turn: Math.random() * 720 - 360, suit: 'SDCH'[i % 4] as 'S' | 'D' | 'C' | 'H', color: LOOKS[i % LOOKS.length].bg })),
  );
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => !reduce && Animated.timing(fall, { toValue: 1, duration: 4200, useNativeDriver: true }).start());
  }, [fall]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 5 }}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', left: p.x - 20, top: -50, 
            transform: [
              { translateY: fall.interpolate({ inputRange: [p.delay, p.delay + 0.55], outputRange: [0, height + 100], extrapolate: 'clamp' }) },
              { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.turn}deg`] }) },
            ],
          }}
        >
          <SuitIcon suit={p.suit} size={p.size} color={p.color} />
        </Animated.View>
      ))}
    </View>
  );
}
