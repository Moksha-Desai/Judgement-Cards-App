import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Card, PlayerView, RoomView } from '../../server/src/protocol';
import { Scoreboard } from './Scoreboard';
import { SuitIcon } from './Suit';
import { Avatar, SEAT, seatPoint, TableFrame, type Point } from './TableFrame';
import { Button, buzz, colors, PlayingCard, Sheet, styles, SUIT_NAME, suitColor, Text } from './ui';
import type { Room } from './useRoom';

const CARD = 62;
const CARD_H = Math.round(CARD * 1.42);
const CHIP = 48;
/** How long a finished trick, and a finished round, stay on the table. */
const TRICK_MS = 2500;
export const ROUND_MS = 3800;

export function Table({ room, view }: { room: Room; view: RoomView }) {
  const [panel, setPanel] = useState<'scores' | 'leave' | null>(null);
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const width = Math.min(screen.width, 600);
  const space = screen.height - insets.top - insets.bottom;

  // Big hands use two rows on taller phones, so every card is easy to tap.
  const twoRows = view.cards > 7 && space > 740;
  const chipsPerRow = Math.floor((width - 16) / (CHIP + 8));
  const chipRows = Math.ceil((view.cards + 1) / chipsPerRow);
  const handHeight = CARD_H + (twoRows ? CARD_H - 22 : 0) + 34;
  const height = Math.max(290, Math.min(width * 1.2, space - 122 - handHeight - chipRows * (CHIP + 10)));

  const n = view.players.length;
  const bidding = view.phase === 'bidding';
  const over = view.phase === 'over';
  const newRound = over || (bidding && view.players.every((p) => p.bid === null));
  const finished = useFinishedTrick(view, newRound);
  const name = (seat: number) => (seat === view.you ? 'You' : view.players[seat].name);
  const at = (seat: number, reach: number) => seatPoint((seat - view.you + n) % n, n, width, height, reach);

  const plays = view.trick.length ? view.trick : finished.visible ? (view.lastTrick?.plays ?? []) : [];
  const winner = !view.trick.length && finished.visible ? view.lastTrick?.winner : undefined;
  const last = view.history[view.history.length - 1];

  // Finish showing the old round before the new one's cards, trump and bidding appear.
  const between = last !== undefined && winner !== undefined && (bidding || over);
  const trump = between ? last.trump : view.trump;
  const round = between && !over ? view.round - 1 : view.round;
  const mine = !over && !between && view.turn === view.you;
  const small = n > 5 && height < 380;

  useEffect(() => {
    if (mine) buzz.turn();
  }, [mine, bidding]);
  const nailed = between && last.points[view.you] > 0;
  useEffect(() => {
    if (nailed) buzz.win();
  }, [nailed]);

  let status = `${name(view.turn)} ${bidding ? 'is bidding' : 'to play'}`;
  let detail = '';
  if (over && !between) status = 'Counting up the scores';
  else if (between) {
    const miss = Math.abs(last.won[view.you] - last.bids[view.you]);
    status = nailed ? `Exactly right. +${last.points[view.you]}` : `Missed by ${miss}`;
    detail = `You bid ${last.bids[view.you]} and won ${last.won[view.you]}`;
  } else if (mine && bidding) {
    status = 'How many will you win?';
    detail = view.forbiddenBid !== null ? `You’re the dealer, so ${view.forbiddenBid} isn’t allowed` : '';
  } else if (mine) {
    status = 'Your turn';
    const left = (view.players[view.you].bid ?? 0) - view.players[view.you].won;
    detail = left > 0 ? `Win ${left} more` : left === 0 ? 'Bid made. Avoid winning any more' : 'Over your bid this round';
  } else if (winner !== undefined) status = `${name(winner)} won the trick`;

  return (
    <View style={{ flexGrow: 1, alignItems: 'center' }}>
      <View style={[t.bar, { width }]}>
        <Button small kind="plain" title="Scores" style={{ width: 88 }} onPress={() => setPanel('scores')} />
        <View style={{ alignItems: 'center' }}>
          <Text serif style={{ fontSize: 20 }}>Round {round + 1} of {view.totalRounds}</Text>
        </View>
        <Button small kind="plain" title="Leave" style={{ width: 88 }} onPress={() => setPanel('leave')} />
      </View>

      <TableFrame width={width} height={height}>
        <View pointerEvents="none" style={t.centre}>
          <View accessible accessibilityLabel={`Trump is ${SUIT_NAME[trump]}`} style={t.trump}>
            <SuitIcon suit={trump} size={27} color={suitColor(trump)} />
          </View>
          {!small && <Text allowFontScaling={false} style={t.trumpText}>trump</Text>}
        </View>

        {view.players.map((p, i) => (
          <Seat key={i} player={p} small={small} label={name(i)} at={at(i, 1)} active={!between && !over && i === view.turn} dealer={!between && i === view.dealer} result={between ? { bid: last.bids[i], won: last.won[i], points: last.points[i] } : null} />
        ))}

        {plays.map((p) => (
          <TrickCard
            key={`${p.seat}${p.card.suit}${p.card.rank}`}
            card={p.card}
            width={small ? 32 : 48}
            from={at(p.seat, 0.95)}
            to={small ? { x: at(p.seat, 0.56).x, y: at(p.seat, 0.42).y } : at(p.seat, 0.48)}
            won={p.seat === winner}
            collectTo={winner !== undefined && finished.collecting ? at(winner, 0.95) : null}
          />
        ))}
      </TableFrame>

      <View style={t.status}>
        <Text serif accessibilityLiveRegion="polite" style={[styles.heading, mine && { color: colors.accentTop }, nailed && { color: colors.good, fontSize: 26 }]}>{status}</Text>
        {!!detail && <Text style={styles.muted}>{detail}</Text>}
      </View>

      {bidding && mine && (
        <View style={t.bids}>
          {Array.from({ length: view.cards + 1 }, (_, bid) => (
            <Pressable
              key={bid}
              accessibilityRole="button"
              disabled={bid === view.forbiddenBid}
              onPress={() => {
                buzz.tap();
                room.send({ t: 'bid', n: bid });
              }}
              style={({ pressed }) => [t.chip, pressed && { backgroundColor: colors.accent }, bid === view.forbiddenBid && { opacity: 0.25 }]}
            >
              <Text serif allowFontScaling={false} style={{ fontSize: 23, color: colors.accentTop }}>{bid}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={{ width, height: handHeight, marginTop: 'auto' }}>
        {!between && !over && <Hand room={room} view={view} width={width} twoRows={twoRows} choosing={!bidding && mine} />}
      </View>

      <Sheet title="Scoreboard" visible={panel === 'scores'} onClose={() => setPanel(null)}>
        <Scoreboard view={view} />
      </Sheet>
      <Sheet title="Leave this game?" visible={panel === 'leave'} onClose={() => setPanel(null)}>
        <Text style={styles.muted}>A bot will play your seat, and you can’t rejoin.</Text>
        <Button title="Leave game" onPress={room.leave} />
      </Sheet>
    </View>
  );
}

/** Keeps a finished trick on the table for a moment, then lets it go. */
function useFinishedTrick(view: RoomView, roundEnd: boolean) {
  const key = view.lastTrick ? `${view.history.length}:${view.lastTrick.plays.map((p) => p.card.suit + p.card.rank).join()}` : '';
  const hold = useRef(TRICK_MS);
  const [stage, setStage] = useState({ key: '', step: 0 });
  if (stage.key !== key && roundEnd) hold.current = ROUND_MS;
  useEffect(() => {
    if (!key) return;
    const ms = hold.current;
    hold.current = TRICK_MS;
    const collect = setTimeout(() => setStage({ key, step: 1 }), ms - 800);
    const clear = setTimeout(() => setStage({ key, step: 2 }), ms);
    return () => {
      clearTimeout(collect);
      clearTimeout(clear);
    };
  }, [key]);
  const step = stage.key === key ? stage.step : 0;
  return { visible: key !== '' && step < 2, collecting: step === 1 };
}

type SeatProps = { player: PlayerView; small: boolean; label: string; at: Point; active: boolean; dealer: boolean; result: { bid: number; won: number; points: number } | null };

function Seat({ player, small, label, at, active, dealer, result }: SeatProps) {
  const away = player.standIn ? 'Bot playing' : player.connected ? '' : 'Reconnecting';
  const exact = !result && player.bid !== null && player.won === player.bid;
  const line = result ? (result.points ? `+${result.points}` : `${result.won} of ${result.bid}`) : away || (player.bid === null ? 'No bid yet' : `${player.won} of ${player.bid}`);
  const ink = active ? { color: colors.ink } : null;
  return (
    <View style={[t.seat, { left: at.x - SEAT.w / 2, top: at.y - SEAT.h / 2 }]}>
      <Avatar name={player.name} tone={player.avatar} active={active} faded={!!away} size={small ? 46 : 54} />
      <Bubble bid={player.bid} />
      <View accessibilityLabel={`${player.score} points`} style={t.score}>
        <Text allowFontScaling={false} style={{ color: colors.ink, fontSize: 12, fontWeight: '700' }}>{player.score}</Text>
      </View>
      {dealer && (
        <View accessibilityLabel="Dealer" style={t.dealer}>
          <Text allowFontScaling={false} style={{ color: colors.text, fontSize: 11, fontWeight: '700' }}>D</Text>
        </View>
      )}
      <View style={[t.plate, active && { backgroundColor: colors.accent }]}>
        <Text numberOfLines={1} style={[{ fontSize: 14, lineHeight: 17, fontWeight: '600' }, ink]}>{label}</Text>
        <Text numberOfLines={1} style={[{ fontSize: 13, lineHeight: 16, fontWeight: '500', color: result?.points || exact ? colors.good : colors.muted }, ink]}>{line}</Text>
      </View>
    </View>
  );
}

/** Pops up over a player for a moment when they bid. */
function Bubble({ bid }: { bid: number | null }) {
  const show = useRef(new Animated.Value(0)).current;
  const before = useRef(bid);
  useEffect(() => {
    if (before.current === null && bid !== null) {
      Animated.sequence([
        Animated.timing(show, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.delay(1100),
        Animated.timing(show, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start();
    }
    before.current = bid;
  }, [bid, show]);
  return (
    <Animated.View pointerEvents="none" style={[t.bubble, { opacity: show, transform: [{ translateY: show.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }]}>
      <Text serif allowFontScaling={false} style={{ color: colors.ink, fontSize: 21, lineHeight: 27 }}>{bid ?? ''}</Text>
    </Animated.View>
  );
}

function TrickCard({ card, width, from, to, won, collectTo }: { card: Card; width: number; from: Point; to: Point; won: boolean; collectTo: Point | null }) {
  const arrive = useRef(new Animated.Value(0)).current;
  const collect = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(1)).current;
  const collecting = collectTo !== null;
  useEffect(() => {
    Animated.timing(arrive, { toValue: 1, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [arrive]);
  useEffect(() => {
    if (won) Animated.timing(lift, { toValue: 1.14, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [won, lift]);
  useEffect(() => {
    if (collecting) Animated.timing(collect, { toValue: 1, duration: 450, useNativeDriver: true }).start();
  }, [collecting, collect]);
  const end = collectTo ?? to;
  const move = (a: number, b: number, c: number) =>
    Animated.add(arrive.interpolate({ inputRange: [0, 1], outputRange: [a - b, 0] }), collect.interpolate({ inputRange: [0, 1], outputRange: [0, c - b] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: to.x - width / 2, top: to.y - width * 0.71, zIndex: won ? 9999 : Math.round(to.y),
        opacity: collect.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
        transform: [{ translateX: move(from.x, to.x, end.x) }, { translateY: move(from.y, to.y, end.y) }, { scale: lift }],
      }}
    >
      <PlayingCard card={card} width={width} />
    </Animated.View>
  );
}

function Hand({ room, view, width, twoRows, choosing }: { room: Room; view: RoomView; width: number; twoRows: boolean; choosing: boolean }) {
  const half = Math.ceil(view.hand.length / 2);
  const split = twoRows && view.hand.length > 6;
  const rows = split ? [view.hand.slice(0, half), view.hand.slice(half)] : [view.hand];
  const base = twoRows && !split ? CARD_H - 22 : 0;
  return rows.map((cards, r) => {
    const count = cards.length;
    const step = count > 1 ? Math.min(CARD + 6, (width - 28 - CARD) / (count - 1)) : 0;
    const start = (width - (step * (count - 1) + CARD)) / 2;
    return cards.map((card, i) => {
      const legal = view.legal.some((c) => c.suit === card.suit && c.rank === card.rank);
      const off = i - (count - 1) / 2;
      const arc = split || count < 2 ? 0 : (off * off * 12) / ((count - 1) / 2) ** 2;
      const top = base + r * (CARD_H - 22) + (choosing && legal ? 0 : 12) + arc;
      return (
        <Dealt key={`${view.round}${card.suit}${card.rank}`} order={r * half + i} style={{ left: start + i * step, top }} rotate={split ? '0deg' : `${(off * 13) / Math.max(count, 4)}deg`}>
          <PlayingCard
            card={card}
            width={CARD}
            dim={choosing && !legal}
            onPress={legal ? () => { buzz.tap(); room.send({ t: 'play', card }); } : undefined}
          />
        </Dealt>
      );
    });
  });
}

/** Slides each card in from the table, one after another, when a round is dealt. */
function Dealt({ order, style, rotate, children }: { order: number; style: { left: number; top: number }; rotate: string; children: React.ReactNode }) {
  const deal = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(deal, { toValue: 1, duration: 420, delay: order * 60, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [deal, order]);
  return (
    <Animated.View
      style={[{ position: 'absolute' }, style, { opacity: deal.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: deal.interpolate({ inputRange: [0, 1], outputRange: [-220, 0] }) }, { rotate }] }]}
    >
      {children}
    </Animated.View>
  );
}

const t = StyleSheet.create({
  bubble: { position: 'absolute', top: -10, right: 6, minWidth: 34, height: 34, borderRadius: 8, backgroundColor: colors.accentTop, alignItems: 'center', justifyContent: 'center', zIndex: 5 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 6 },
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  trump: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  trumpText: { fontSize: 13, lineHeight: 17, color: colors.accentTop, marginTop: 3 },
  seat: { position: 'absolute', width: SEAT.w, height: SEAT.h, alignItems: 'center' },
  score: { position: 'absolute', top: -2, left: 8, minWidth: 24, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  dealer: { position: 'absolute', top: -2, right: 12, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  plate: { marginTop: -4, backgroundColor: colors.plate, borderWidth: 1, borderColor: 'rgba(216,178,106,0.25)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, alignItems: 'center', minWidth: 80, maxWidth: SEAT.w },
  status: { minHeight: 56, justifyContent: 'center', paddingHorizontal: 12 },
  bids: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 8, paddingTop: 6, paddingBottom: 4 },
  chip: { width: CHIP, height: CHIP, borderRadius: 12, backgroundColor: 'rgba(216,178,106,0.12)', borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
