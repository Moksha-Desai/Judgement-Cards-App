import { Share, Text, View } from 'react-native';
import type { RoomView, Settings } from '../../server/src/protocol';
import { Button, Row, styles } from './ui';
import type { Room } from './useRoom';

const ORDER = { up: 'Up', down: 'Down', updown: 'Up, then down' } as const;
const SCORING = { plus: '10 + bid', times: '10 × bid' } as const;

function Choice<T>({ label, options, value, onPick }: { label: string; options: [T, string][]; value: T; onPick: (v: T) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.muted}>{label}</Text>
      <Row>
        {options.map(([v, title]) => (
          <Button key={title} title={title} plain={v !== value} onPress={() => onPick(v)} />
        ))}
      </Row>
    </View>
  );
}

export function Lobby({ room, view }: { room: Room; view: RoomView }) {
  const { settings } = view;
  const top = Math.min(settings.maxCards, view.maxCards);
  const host = view.you === view.host;
  const enough = view.players.length >= 3;
  const change = (part: Partial<Settings>) => room.send({ t: 'settings', settings: { ...settings, ...part } });
  const sizes = [...new Set([3, 5, 7, 10, 13].filter((n) => n < view.maxCards).concat(view.maxCards))];
  const rounds = { up: `1 to ${top} cards`, down: `${top} to 1 cards`, updown: `1 to ${top} cards and back to 1` }[settings.order];

  return (
    <View style={styles.screen}>
      <Text style={styles.muted}>Room code</Text>
      <Text style={styles.title}>{view.code}</Text>
      <Button title="Invite friends" onPress={() => Share.share({ message: `Join my game on The Judgement Table. Room code: ${view.code}` }).catch(() => {})} />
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

      {host && <Button title={enough ? 'Start game' : 'Waiting for 3 players'} disabled={!enough} onPress={() => room.send({ t: 'start' })} />}

      <View style={styles.panel}>
        <Text style={styles.heading}>Rules</Text>
        <Text style={styles.text}>Rounds: {rounds}</Text>
        <Text style={styles.text}>Exact bid: {settings.scoring === 'plus' ? '10 + bid' : '10 × bid (a made zero scores 10)'}. Missed bid: 0</Text>
        <Text style={styles.text}>{settings.dealerRule ? 'Dealer cannot make the bids add up' : 'Dealer can bid anything'}</Text>
      </View>

      {host ? (
        <>
          <Choice label="Biggest round (cards)" value={top} options={sizes.map((n) => [n, String(n)])} onPick={(maxCards) => change({ maxCards })} />
          <Choice label="Round order" value={settings.order} options={Object.entries(ORDER) as [Settings['order'], string][]} onPick={(order) => change({ order })} />
          <Choice label="Points for an exact bid" value={settings.scoring} options={Object.entries(SCORING) as [Settings['scoring'], string][]} onPick={(scoring) => change({ scoring })} />
          <Choice label="Dealer restriction" value={settings.dealerRule} options={[[true, 'On'], [false, 'Off']]} onPick={(dealerRule) => change({ dealerRule })} />
        </>
      ) : (
        <Text style={styles.muted}>Waiting for the host to start</Text>
      )}
      <Button plain title="Leave room" onPress={room.leave} />
    </View>
  );
}
