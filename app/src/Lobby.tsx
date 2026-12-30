import { useState } from 'react';
import { Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { RoomView, Settings } from '../../server/src/protocol';
import { Avatar, SEAT, seatPoint, TableFrame } from './TableFrame';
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
  const height = Math.max(290, Math.min(width * 1.05, screen.height - 410));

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
      <TableFrame width={width} height={height}>
        <View pointerEvents="none" style={l.centre}>
          <Text style={{ fontSize: 17, fontWeight: '700' }}>Room code</Text>
          <Text selectable style={l.code}>{view.code}</Text>
        </View>
        {Array.from({ length: seats }, (_, k) => {
          const at = seatPoint(k, seats, width, height);
          const place = { left: at.x - SEAT.w / 2, top: at.y - SEAT.h / 2 };
          const i = (view.you + k) % players.length;
          const p = k < players.length ? players[i] : undefined;
          if (!p) {
            return (
              <Pressable
                key={k} accessibilityRole="button" accessibilityLabel={host ? 'Add a bot' : 'Empty seat'} disabled={!host}
                onPress={() => { buzz.tap(); room.send({ t: 'addBot' }); }}
                style={({ pressed }) => [l.seat, place, pressed && { opacity: 0.5 }]}
              >
                <View style={l.empty}><Text style={{ fontSize: 34, lineHeight: 42, fontWeight: '800', color: colors.accent }}>{host ? '+' : ''}</Text></View>
                <View style={l.plate}><Text style={[l.name, { color: colors.muted }]}>{host ? 'Add bot' : 'Empty'}</Text></View>
              </Pressable>
            );
          }
          const note = p.bot ? (host ? 'Bot · remove' : 'Bot') : !p.connected ? 'Reconnecting' : i === view.host ? 'Host' : 'Ready';
          return (
            <Pressable
              key={k} disabled={!host || !p.bot} accessibilityRole={p.bot && host ? 'button' : undefined} accessibilityLabel={p.bot && host ? `Remove ${p.name}` : p.name}
              onPress={() => { buzz.tap(); room.send({ t: 'removeBot', seat: i }); }}
              style={[l.seat, place]}
            >
              <Avatar look={p.avatar} faded={!p.connected} size={seats > 6 && height < 340 ? 46 : 60} />
              <View style={l.plate}>
                <Text numberOfLines={1} style={l.name}>{i === view.you ? 'You' : p.name}</Text>
                <Text numberOfLines={1} style={l.note}>{note}</Text>
              </View>
            </Pressable>
          );
        })}
      </TableFrame>

      <View style={[styles.screen, { paddingTop: 6, flexGrow: 0 }]}>
        {host && enough ? (
          <Button title={`Start with ${players.length} players`} onPress={() => room.send({ t: 'start' })} />
        ) : host ? (
          <Text style={[styles.heading, { fontSize: 18 }]}>{players.length === 1 ? 'Two more to start' : 'One more to start'}</Text>
        ) : (
          <Text style={[styles.heading, { fontSize: 18 }]}>Waiting for {players[view.host].name} to start</Text>
        )}
        <Button kind={host && enough ? 'plain' : 'main'} title="Invite friends" onPress={invite} />

        <View style={[styles.panel, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '800' }}>{rounds}</Text>
            <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 19 }}>
              Exact bid scores {settings.scoring === 'plus' ? '10 + bid' : '10 × bid'}. {settings.dealerRule ? 'Dealer rule on.' : 'Dealer rule off.'}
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
      </Sheet>
    </View>
  );
}

const l = StyleSheet.create({
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  code: { fontSize: 42, lineHeight: 48, fontWeight: '800', letterSpacing: 3, color: colors.accentTop, textShadowColor: '#04414A', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 },
  seat: { position: 'absolute', width: SEAT.w, height: SEAT.h, alignItems: 'center' },
  empty: { width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderStyle: 'dashed', borderColor: colors.muted, backgroundColor: 'rgba(31,10,58,0.75)', alignItems: 'center', justifyContent: 'center' },
  plate: { marginTop: -4, backgroundColor: colors.plate, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, minWidth: 78, maxWidth: SEAT.w, alignItems: 'center' },
  name: { fontSize: 14, lineHeight: 18, fontWeight: '800' },
  note: { fontSize: 12, lineHeight: 15, color: colors.muted, fontWeight: '600' },
});
