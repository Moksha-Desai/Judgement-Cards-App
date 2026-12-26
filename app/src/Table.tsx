import { useState } from 'react';
import { Text, View } from 'react-native';
import type { RoomView } from '../../server/src/protocol';
import { Scoreboard } from './Scoreboard';
import { Button, colors, PlayingCard, Row, styles, SUIT, SUIT_NAME } from './ui';
import type { Room } from './useRoom';

export function Table({ room, view }: { room: Room; view: RoomView }) {
  const [showScores, setShowScores] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const mine = view.turn === view.you;
  const bidding = view.phase === 'bidding';
  const table = view.trick.length ? view.trick : (view.lastTrick?.plays ?? []);
  const name = (seat: number) => (seat === view.you ? 'You' : view.players[seat].name);

  return (
    <View style={styles.screen}>
      <Text style={styles.heading}>Trump: {SUIT[view.trump]} {SUIT_NAME[view.trump]}</Text>
      <Text style={styles.muted}>
        Round {view.round + 1} of {view.totalRounds} · {view.cards} {view.cards === 1 ? 'card' : 'cards'} · code {view.code}
      </Text>

      <View style={styles.panel}>
        {view.players.map((p, i) => (
          <Text key={i} style={[styles.text, i === view.turn && { color: colors.gold, fontWeight: '700' }]}>
            {i === view.turn ? '▶ ' : ''}
            {name(i)}
            {i === view.dealer ? ' (dealer)' : ''} · won {p.won} of {p.bid ?? '–'} · {p.score} pts
            {p.standIn ? ' · bot playing' : p.connected ? '' : ' · reconnecting'}
          </Text>
        ))}
      </View>

      <Row>
        {table.map((t) => (
          <View key={t.seat} style={{ alignItems: 'center' }}>
            <PlayingCard card={t.card} />
            <Text style={styles.muted}>{name(t.seat)}</Text>
          </View>
        ))}
      </Row>
      {!view.trick.length && view.lastTrick && <Text style={styles.muted}>{name(view.lastTrick.winner)} won that trick</Text>}

      <Text style={styles.heading}>
        {mine ? (bidding ? 'Your bid' : 'Your turn') : `Waiting for ${view.players[view.turn].name}`}
      </Text>

      {bidding && mine && (
        <Row>
          {Array.from({ length: view.cards + 1 }, (_, n) => (
            <Button key={n} title={String(n)} disabled={n === view.forbiddenBid} onPress={() => room.send({ t: 'bid', n })} />
          ))}
        </Row>
      )}

      <Row>
        {view.hand.map((card) => {
          const legal = view.legal.some((c) => c.suit === card.suit && c.rank === card.rank);
          return (
            <PlayingCard
              key={card.suit + card.rank}
              card={card}
              dim={!bidding && mine && !legal}
              onPress={legal ? () => room.send({ t: 'play', card }) : undefined}
            />
          );
        })}
      </Row>

      <Button plain title={showScores ? 'Hide scoreboard' : 'Scoreboard'} onPress={() => setShowScores(!showScores)} />
      {showScores && <Scoreboard view={view} />}
      <Button plain title={confirmLeave ? 'Tap again to leave. A bot takes your seat.' : 'Leave game'} onPress={() => (confirmLeave ? room.leave() : setConfirmLeave(true))} />
    </View>
  );
}
