import { useState } from 'react';
import { Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { RoomView, Settings } from '../../server/src/protocol';
import Svg from 'react-native-svg';
import { Avatar } from './Avatar';
import { Engraving } from './Ornament';
import { Button, buzz, colors, Sheet, styles, Text } from './ui';
import type { Room } from './useRoom';

const ORDER: [Settings['order'], string][] = [['up', 'Up'], ['down', 'Down'], ['updown', 'Up, then down']];
const SCORING: [Settings['scoring'], string][] = [['plus', '10 + bid'], ['times', '10 × bid']];

function Choice<T>({ label, options, value, onPick }: { label: string; options: [T, string][]; value: T; onPick: (v: T) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: colors.muted, fontWeight: '600', fontSize: 15 }}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map(([v, title]) => (
          <Button key={title} small title={title} kind={v === value ? 'main' : 'plain'} onPress={() => onPick(v)} />
        ))}
      </View>
    </View>
  );
}

export function Lobby({ room, view }: { room: Room; view: RoomView }) {
  const [editing, setEditing] = useState(false);
  const screen = useWindowDimensions();
  const width = Math.min(screen.width, 520);

  const { settings, players } = view;
  const host = view.you === view.host;
  const enough = players.length >= 3;
  const seats = Math.min(7, Math.max(4, players.length + 1));
  const top = Math.min(settings.maxCards, view.maxCards);
  const change = (part: Partial<Settings>) => room.send({ t: 'settings', settings: { ...settings, ...part } });
  const sizes = [...new Set([3, 5, 7, 10, 13].filter((n) => n < view.maxCards).concat(view.maxCards))];
  const rounds = { up: `1 to ${top} cards`, down: `${top} to 1 cards`, updown: `1 to ${top} cards and back` }[settings.order];
  const invite = () => Share.share({ message: `Join my game on The Judgement Table. Room code: ${view.code}` }).catch(() => {});

  return (
    <View style={{ flexGrow: 1, alignItems: 'center', paddingTop: 10 }}>
      <View style={{ width, alignItems: 'center', paddingTop: 10, paddingBottom: 14 }}>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', top: -width * 0.24 }]}>
          <Svg width={width * 0.92} height={width * 0.92} viewBox="0 0 200 200"><Engraving core color={colors.accent} width={0.45} opacity={0.2} /></Svg>
        </View>
        <Text style={{ fontSize: 15, color: colors.accentTop }}>Room code</Text>
        <Text serif selectable style={l.code}>{view.code}</Text>
        <Text style={styles.muted}>Share it with your friends</Text>
      </View>

      <View style={l.seats}>
        {Array.from({ length: seats }, (_, k) => {
          const i = (view.you + k) % players.length;
          const p = k < players.length ? players[i] : undefined;
          if (!p) {
            return (
              <Pressable
                key={k} accessibilityRole="button" accessibilityLabel={host ? 'Add a bot' : 'Empty seat'} disabled={!host}
                onPress={() => { buzz.tap(); room.send({ t: 'addBot' }); }} style={({ pressed }) => [l.seat, pressed && { opacity: 0.5 }]}
              >
                <View style={l.empty}><Text style={{ fontSize: 28, lineHeight: 34, fontWeight: '300', color: colors.accent }}>{host ? '+' : ''}</Text></View>
                <Text style={[l.name, { color: colors.muted }]}>{host ? 'Add bot' : 'Empty'}</Text>
              </Pressable>
            );
          }
          const note = p.bot ? (host ? 'Remove bot' : 'Bot') : !p.connected ? 'Reconnecting' : i === view.host ? 'Host' : 'Ready';
          return (
            <Pressable
              key={k} disabled={!host || !p.bot} accessibilityRole={p.bot && host ? 'button' : undefined} accessibilityLabel={p.bot && host ? `Remove ${p.name}` : p.name}
              onPress={() => { buzz.tap(); room.send({ t: 'removeBot', seat: i }); }} style={({ pressed }) => [l.seat, pressed && { opacity: 0.5 }]}
            >
              <Avatar name={p.name} tone={p.avatar} faded={!p.connected} />
              <Text numberOfLines={1} style={l.name}>{i === view.you ? 'You' : p.name}</Text>
              <Text numberOfLines={1} style={[l.note, !p.connected && { color: colors.redSoft }]}>{note}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.screen, { paddingTop: 6, flexGrow: 0 }]}>
        {host && enough ? (
          <Button title={`Start with ${players.length} players`} onPress={() => room.send({ t: 'start' })} />
        ) : host ? (
          <Text style={[styles.heading, { fontSize: 17 }]}>{players.length === 1 ? 'Two more to start' : 'One more to start'}</Text>
        ) : (
          <Text style={[styles.heading, { fontSize: 17 }]}>Waiting for {players[view.host].name} to start</Text>
        )}
        <Button kind={host && enough ? 'plain' : 'main'} title="Invite friends" onPress={invite} />

        <View style={[styles.panel, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '600' }}>{rounds}</Text>
            <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 19 }}>
              Exact bid scores {settings.scoring === 'plus' ? '10 + bid' : '10 × bid'}. {settings.dealerRule ? 'Dealer rule on.' : 'Dealer rule off.'} {settings.tells ? 'Hesitation shows.' : 'Hesitation hidden.'}
            </Text>
          </View>
          {host && <Button small kind="plain" title="Change" onPress={() => setEditing(true)}  />}
        </View>
        <Button kind="quiet" title="Leave room" onPress={room.leave} />
      </View>

      <Sheet title="House rules" visible={editing} onClose={() => setEditing(false)}>
        <Choice label="Biggest round (cards)" value={top} options={sizes.map((n) => [n, String(n)])} onPick={(maxCards) => change({ maxCards })} />
        <Choice label="Round order" value={settings.order} options={ORDER} onPick={(order) => change({ order })} />
        <Choice label="Points for an exact bid" value={settings.scoring} options={SCORING} onPick={(scoring) => change({ scoring })} />
        <Choice label="Dealer can’t make the bids add up" value={settings.dealerRule} options={[[true, 'On'], [false, 'Off']]} onPick={(dealerRule) => change({ dealerRule })} />
        <Choice label="Show hesitation and confidence" value={settings.tells} options={[[true, 'Show'], [false, 'Hide']]} onPick={(tells) => change({ tells })} />
      </Sheet>
    </View>
  );
}

const l = StyleSheet.create({
  code: { fontSize: 50, lineHeight: 60, letterSpacing: 3 },
  seats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 14, paddingHorizontal: 10, paddingVertical: 8 },
  seat: { width: 88, alignItems: 'center' },
  empty: { width: 54, height: 54, borderRadius: 27, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.accent, backgroundColor: 'rgba(18,14,15,0.7)', alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, lineHeight: 19, fontWeight: '600', marginTop: 5 },
  note: { fontSize: 13, lineHeight: 16, color: colors.muted },
});
