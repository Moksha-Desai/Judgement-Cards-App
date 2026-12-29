import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Card, PlayerView, RoomView } from '../../server/src/protocol';
import { Scoreboard } from './Scoreboard';
import { Button, colors, PlayingCard, styles, SUIT, SUIT_NAME, suitColor } from './ui';
import type { Room } from './useRoom';

type Point = { x: number; y: number };
const SEAT = { w: 92, h: 78 };
const HAND = { w: 62, h: 88 };
/** How long a finished trick stays on the table, and when it slides to the winner. */
export const TRICK_MS = 2600;
const COLLECT_MS = 1700;

export function Table({ room, view }: { room: Room; view: RoomView }) {
  const [panel, setPanel] = useState<'scores' | 'leave' | null>(null);
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const width = Math.min(screen.width, 600);
  const height = Math.max(300, Math.min(width * 1.25, screen.height - insets.top - insets.bottom - 330));

  const finished = useFinishedTrick(view);
  const n = view.players.length;
  const bidding = view.phase === 'bidding';
  const mine = view.phase !== 'over' && view.turn === view.you;
  const name = (seat: number) => (seat === view.you ? 'You' : view.players[seat].name);

  // You sit at the bottom; play passes clockwise, so the next player is on your left.
  const at = (seat: number, reach: number): Point => {
    const angle = Math.PI / 2 + (((seat - view.you + n) % n) * 2 * Math.PI) / n;
    return {
      x: width / 2 + Math.cos(angle) * (width / 2 - SEAT.w / 2 - 2) * reach,
      y: height / 2 + Math.sin(angle) * (height / 2 - SEAT.h / 2) * reach,
    };
  };

  const plays = view.trick.length ? view.trick : finished.visible ? (view.lastTrick?.plays ?? []) : [];
  const winner = !view.trick.length && finished.visible ? view.lastTrick?.winner : undefined;
  const lastRound = view.history[view.history.length - 1];

  // Finish showing the old round before the new one's cards, trump and bidding appear.
  const between = bidding && winner !== undefined && lastRound !== undefined;
  const trump = between ? lastRound.trump : view.trump;
  const round = between ? view.round - 1 : view.round;
  const cards = between ? lastRound.cards : view.cards;
  const small = n > 5 && height < 380;

  let status = mine ? (bidding ? 'Your bid' : 'Your turn') : view.phase === 'over' ? 'Game over' : `Waiting for ${name(view.turn)}`;
  let detail = bidding && mine && view.forbiddenBid !== null ? `You are the dealer, so you cannot bid ${view.forbiddenBid}` : '';
  if (winner !== undefined && (between || !mine)) status = `${name(winner)} won the trick`;
  if (between || view.phase === 'over') {
    detail = `Round over: you bid ${lastRound.bids[view.you]}, won ${lastRound.won[view.you]}, +${lastRound.points[view.you]} points`;
  }

  return (
    <View style={{ flexGrow: 1, alignItems: 'center' }}>
      <View style={[t.bar, { width }]}>
        <BarButton title="Scores" onPress={() => setPanel('scores')} />
        <View style={{ alignItems: 'center' }}>
          <Text style={t.round}>Round {round + 1} of {view.totalRounds}</Text>
          <Text style={styles.muted}>{cards} {cards === 1 ? 'card' : 'cards'} each</Text>
        </View>
        <BarButton title="Leave" onPress={() => setPanel('leave')} />
      </View>

      <View style={{ width, height }}>
        <View style={[t.rim, { left: 26, right: 26, top: 24, bottom: 24, borderRadius: width }]}>
          <View style={[t.felt, { borderRadius: width }]} />
        </View>

        <View pointerEvents="none" style={t.centre}>
          <View accessible accessibilityLabel={`Trump is ${SUIT_NAME[trump]}`} style={t.trump}>
            <Text style={[t.trumpSuit, { color: suitColor(trump) }]}>{SUIT[trump]}</Text>
          </View>
          <Text style={t.trumpText}>TRUMP</Text>
        </View>

        {view.players.map((p, i) => (
          <Seat key={i} player={p} label={name(i)} at={at(i, 1)} active={!between && view.phase !== 'over' && i === view.turn} dealer={i === view.dealer} won={i === winner} />
        ))}

        {plays.map((p) => (
          <TrickCard
            key={`${p.seat}${p.card.suit}${p.card.rank}`}
            card={p.card}
            from={at(p.seat, 0.95)}
            to={at(p.seat, small ? 0.45 : 0.5)}
            small={small}
            collectTo={winner !== undefined && finished.collecting ? at(winner, 0.95) : null}
          />
        ))}
      </View>

      <View style={t.status}>
        <Text style={[styles.heading, mine && !between && { color: colors.gold }]}>{status}</Text>
        {!!detail && <Text style={styles.muted}>{detail}</Text>}
      </View>

      {bidding && mine && !between && (
        <View style={t.bids}>
          {Array.from({ length: view.cards + 1 }, (_, bid) => (
            <Pressable
              key={bid}
              accessibilityRole="button"
              disabled={bid === view.forbiddenBid}
              onPress={() => room.send({ t: 'bid', n: bid })}
              style={({ pressed }) => [t.chip, (pressed || bid === view.forbiddenBid) && { opacity: 0.3 }]}
            >
              <Text style={t.chipText}>{bid}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {!between && <Hand room={room} view={view} width={width} dimIllegal={!bidding && mine} />}

      <Modal transparent animationType="fade" visible={panel !== null} onRequestClose={() => setPanel(null)}>
        <View style={t.backdrop}>
          <View style={t.sheet}>
            {panel === 'scores' ? (
              <>
                <Text style={styles.heading}>Scoreboard</Text>
                <Scoreboard view={view} />
              </>
            ) : (
              <>
                <Text style={styles.heading}>Leave this game?</Text>
                <Text style={styles.muted}>A bot will play your seat and you cannot rejoin.</Text>
                <Button title="Leave game" onPress={room.leave} />
              </>
            )}
            <Button plain title={panel === 'scores' ? 'Close' : 'Keep playing'} onPress={() => setPanel(null)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

/** Keeps a finished trick on the table for a moment, then lets it go. */
function useFinishedTrick(view: RoomView) {
  const key = view.lastTrick ? `${view.history.length}:${view.lastTrick.plays.map((p) => p.card.suit + p.card.rank).join()}` : '';
  const [stage, setStage] = useState({ key: '', step: 0 });
  useEffect(() => {
    if (!key) return;
    const collect = setTimeout(() => setStage({ key, step: 1 }), COLLECT_MS);
    const clear = setTimeout(() => setStage({ key, step: 2 }), TRICK_MS);
    return () => {
      clearTimeout(collect);
      clearTimeout(clear);
    };
  }, [key]);
  const step = stage.key === key ? stage.step : 0;
  return { visible: key !== '' && step < 2, collecting: step === 1 };
}

function BarButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={({ pressed }) => [t.barButton, pressed && { opacity: 0.5 }]}>
      <Text style={t.barText}>{title}</Text>
    </Pressable>
  );
}

function Seat({ player, label, at, active, dealer, won }: { player: PlayerView; label: string; at: Point; active: boolean; dealer: boolean; won: boolean }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(1);
    };
  }, [active, pulse]);

  const state = player.standIn ? 'Bot playing' : player.connected ? '' : 'Reconnecting';
  return (
    <View style={[t.seat, { left: at.x - SEAT.w / 2, top: at.y - SEAT.h / 2 }]}>
      <Animated.View style={[t.avatar, (active || won) && { borderColor: colors.gold }, !!state && { opacity: 0.6 }, { transform: [{ scale: pulse }] }]}>
        <Text style={t.initial}>{player.name.slice(0, 1).toUpperCase()}</Text>
      </Animated.View>
      {dealer && (
        <View accessibilityLabel="Dealer" style={t.dealer}>
          <Text style={t.dealerText}>D</Text>
        </View>
      )}
      <View style={[t.plate, active && { backgroundColor: colors.gold }]}>
        <Text numberOfLines={1} style={[t.name, active && { color: colors.ink }]}>{label}</Text>
        <Text numberOfLines={1} style={[t.info, active && { color: colors.ink }]}>
          {state || `${player.bid === null ? 'No bid' : `${player.won}/${player.bid}`} · ${player.score}`}
        </Text>
      </View>
    </View>
  );
}

function TrickCard({ card, from, to, collectTo, small }: { card: Card; from: Point; to: Point; collectTo: Point | null; small: boolean }) {
  const size = small ? { width: 34, height: 50 } : { width: 44, height: 62 };
  const arrive = useRef(new Animated.Value(0)).current;
  const collect = useRef(new Animated.Value(0)).current;
  const collecting = collectTo !== null;
  useEffect(() => {
    Animated.timing(arrive, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [arrive]);
  useEffect(() => {
    if (collecting) Animated.timing(collect, { toValue: 1, duration: 450, useNativeDriver: true }).start();
  }, [collecting, collect]);
  const move = (a: number, b: number, c: number) =>
    Animated.add(arrive.interpolate({ inputRange: [0, 1], outputRange: [a - b, 0] }), collect.interpolate({ inputRange: [0, 1], outputRange: [0, c - b] }));
  const end = collectTo ?? to;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: to.x - size.width / 2,
        top: to.y - size.height / 2,
        opacity: collect.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
        transform: [{ translateX: move(from.x, to.x, end.x) }, { translateY: move(from.y, to.y, end.y) }],
      }}
    >
      <PlayingCard card={card} {...size} />
    </Animated.View>
  );
}

function Hand({ room, view, width, dimIllegal }: { room: Room; view: RoomView; width: number; dimIllegal: boolean }) {
  const count = view.hand.length;
  const step = count > 1 ? Math.min(HAND.w + 6, (width - 28 - HAND.w) / (count - 1)) : 0;
  const start = (width - (step * (count - 1) + HAND.w)) / 2;
  return (
    <View style={{ width, height: HAND.h + 34 }}>
      {view.hand.map((card, i) => {
        const legal = view.legal.some((c) => c.suit === card.suit && c.rank === card.rank);
        const off = i - (count - 1) / 2;
        const lift = dimIllegal && legal ? 0 : 10;
        return (
          <View
            key={card.suit + card.rank}
            style={{ position: 'absolute', left: start + i * step, top: lift + (count > 1 ? (off * off * 14) / ((count - 1) / 2) ** 2 : 0), transform: [{ rotate: `${(off * 14) / Math.max(count, 4)}deg` }] }}
          >
            <PlayingCard card={card} width={HAND.w} height={HAND.h} corner dim={dimIllegal && !legal} onPress={legal ? () => room.send({ t: 'play', card }) : undefined} />
          </View>
        );
      })}
    </View>
  );
}

const t = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8 },
  barButton: { backgroundColor: colors.panel, borderRadius: 18, paddingVertical: 9, width: 78, alignItems: 'center' },
  barText: { color: colors.paper, fontWeight: '600', fontSize: 14 },
  round: { color: colors.paper, fontWeight: '700', fontSize: 17 },
  rim: { position: 'absolute', backgroundColor: '#5b3522', padding: 11, borderWidth: 2, borderColor: '#8a5637' },
  felt: { flex: 1, backgroundColor: '#1d7a5c', borderWidth: 2, borderColor: '#125040' },
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  trump: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  trumpSuit: { fontSize: 23 },
  trumpText: { color: colors.paper, fontSize: 10, fontWeight: '700', letterSpacing: 1, marginTop: 3 },
  seat: { position: 'absolute', width: SEAT.w, height: SEAT.h, alignItems: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#0b362a', borderWidth: 3, borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  initial: { color: colors.paper, fontSize: 19, fontWeight: '800' },
  dealer: { position: 'absolute', top: 0, right: 16, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  dealerText: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  plate: { marginTop: -5, backgroundColor: '#0b362a', borderRadius: 9, paddingHorizontal: 7, paddingVertical: 3, alignItems: 'center', minWidth: 74, maxWidth: SEAT.w },
  name: { color: colors.paper, fontSize: 13, fontWeight: '700' },
  info: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  status: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  bids: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 10, paddingBottom: 8 },
  chip: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.gold, borderWidth: 3, borderColor: '#fff3cf', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  chipText: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 18 },
  sheet: { backgroundColor: colors.felt, borderRadius: 16, padding: 16, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
});
