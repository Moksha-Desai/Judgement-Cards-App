import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';
import type { Mood, Play, PlayerView, RoomView } from '../../server/src/protocol';
import { Avatar } from './Avatar';
import { Engraving } from './Ornament';
import { useCountdown } from './Presence';
import { Scoreboard } from './Scoreboard';
import { SuitIcon } from './Suit';
import { Speech, TalkButton } from './Talk';
import { Button, buzz, colors, PlayingCard, Sheet, styles, SUIT_NAME, suitColor, Text } from './ui';
import type { Room, Said } from './useRoom';

const CARD = 62;
const CARD_H = Math.round(CARD * 1.42);
const BID = 48;
/** How long a finished trick, and a finished round, stay in view. */
const TRICK_MS = 2500;
export const ROUND_MS = 3800;
const MOOD = { confident: ['Confident', 'Sure'], hesitant: ['Hesitated', 'Unsure'] } as const;

export function Table({ room, view }: { room: Room; view: RoomView }) {
  const [panel, setPanel] = useState<'scores' | 'leave' | null>(null);
  const screen = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const width = Math.min(screen.width, 600);
  const space = screen.height - insets.top - insets.bottom;
  const compact = space < 660;
  const twoRows = view.cards > 7 && space > 700;
  const handHeight = CARD_H + (twoRows ? CARD_H - 22 : 0) + 34;

  const n = view.players.length;
  const bidding = view.phase === 'bidding';
  const over = view.phase === 'over';
  const finished = useFinishedTrick(view, over || (bidding && view.players.every((p) => p.bid === null)));
  const hesitating = useHesitation(view);
  const name = (seat: number) => (seat === view.you ? 'You' : view.players[seat].name);

  // Everyone else, left to right in the order they play after you.
  const others = Array.from({ length: n - 1 }, (_, k) => (view.you + 1 + k) % n);
  const col = (width - 20) / others.length;
  const theirCard = Math.min(compact ? 66 : 78, Math.floor(col - 8));
  const myCard = compact ? 74 : 86;
  const centreOf = (seat: number) => (seat === view.you ? width / 2 : 10 + col * (others.indexOf(seat) + 0.5));

  const plays = view.trick.length ? view.trick : finished.visible ? (view.lastTrick?.plays ?? []) : [];
  const winner = !view.trick.length && finished.visible ? view.lastTrick?.winner : undefined;
  const last = view.history[view.history.length - 1];

  // Finish showing the old round before the new one's cards, trump and bidding appear.
  const between = last !== undefined && winner !== undefined && (bidding || over);
  const trump = between ? last.trump : view.trump;
  const round = between && !over ? view.round - 1 : view.round;
  const mine = !over && !between && view.turn === view.you;
  const you = view.players[view.you];
  const shown = between ? { ...you, bid: last.bids[view.you], won: last.won[view.you] } : you;
  const current = view.players[view.turn];
  const botIn = useCountdown(current.botIn);
  const latest = view.trick[view.trick.length - 1];
  const cut = !!latest && latest.card.suit === view.trump && view.trick[0].card.suit !== view.trump;

  useEffect(() => {
    if (mine) buzz.turn();
  }, [mine, bidding]);
  const made = between && last.points[view.you] > 0;
  useEffect(() => {
    if (made) buzz.win();
  }, [made]);

  const who = name(view.turn);
  let status = hesitating ? `${who} is hesitating` : bidding ? `${who} is bidding` : `${who} to play`;
  let detail = cut && !mine ? `${name(latest.seat)} played a trump` : '';
  if (over && !between) status = 'Counting up the scores';
  else if (between) {
    status = made ? `Exactly right. +${last.points[view.you]}` : `Missed by ${Math.abs(last.won[view.you] - last.bids[view.you])}`;
    detail = `You bid ${last.bids[view.you]} and won ${last.won[view.you]}`;
  } else if (mine) {
    status = bidding ? 'Make your bid' : 'Your turn';
    const left = (you.bid ?? 0) - you.won;
    if (hesitating) detail = 'Others see you hesitating';
    else if (bidding) detail = view.forbiddenBid !== null ? `As dealer, you can’t bid ${view.forbiddenBid}` : `${SUIT_NAME[trump]} are trump`;
    else detail = left > 0 ? `Win ${left} more` : left === 0 ? 'Bid made. Win no more' : 'Over your bid this round';
  } else if (winner !== undefined) status = `${name(winner)} won the trick`;
  else if (current.standIn) {
    status = `A bot is playing for ${who}`;
    detail = current.left ? `${who} left the game` : `${who} can come back any time`;
  } else if (!current.connected) {
    status = `${who} is reconnecting`;
    detail = botIn ? `A bot steps in after ${botIn}s` : 'A bot is stepping in';
  }

  const cardFor = (seat: number, size: number) => {
    const play = plays.find((p) => p.seat === seat);
    const waiting = !between && !bidding && !over && view.turn === seat && !play;
    return (
      <View style={{ width: size, height: Math.round(size * 1.42) }}>
        <View style={[StyleSheet.absoluteFill, { borderRadius: size * 0.11, backgroundColor: 'rgba(18,14,15,0.55)', borderWidth: 1, borderStyle: 'dashed', borderColor: waiting ? colors.accent : 'rgba(216,178,106,0.2)' }]} />
        {play && (
          <PlayedCard
            key={`${view.history.length}${play.card.suit}${play.card.rank}`}
            play={play} width={size} fromBelow={seat === view.you} won={seat === winner} dim={winner !== undefined && seat !== winner}
            away={winner !== undefined && finished.collecting ? { x: centreOf(winner) - centreOf(seat), y: seat === winner ? 0 : winner === view.you ? 120 : seat === view.you ? -120 : 0 } : null}
          />
        )}
      </View>
    );
  };
  // A bid's mood stays up until that person plays their first card of the round.
  const firstTrick = !between && view.players.every((p) => p.won === 0);
  const moodOf = (seat: number) => {
    const play = plays.find((p) => p.seat === seat);
    return play ? play.mood : firstTrick ? view.players[seat].bidMood : null;
  };

  return (
    <View style={{ flexGrow: 1, alignItems: 'center' }}>
      <View style={[t.bar, { width }]}>
        <Button small kind="plain" title="Scores" style={{ width: 84 }} onPress={() => setPanel('scores')} />
        <Text serif style={{ fontSize: 20 }}>Round {round + 1} of {view.totalRounds}</Text>
        <Button small kind="plain" title="Leave" style={{ width: 84 }} onPress={() => setPanel('leave')} />
      </View>

      <View style={{ flexDirection: 'row', width, paddingHorizontal: 10, paddingTop: 8, zIndex: 3 }}>
        {others.map((seat) => (
          <View key={seat} style={{ width: col, alignItems: 'center' }}>
            <Person
              player={view.players[seat]} size={Math.min(compact ? 42 : 50, col - 10)} active={!between && !over && seat === view.turn} hesitating={hesitating && !between && seat === view.turn}
              dealer={!between && seat === view.dealer} result={between ? { bid: last.bids[seat], won: last.won[seat], points: last.points[seat] } : null} said={room.said[seat]}
            />
            {cardFor(seat, theirCard)}
            <MoodTag mood={moodOf(seat)} narrow={col < 68} />
          </View>
        ))}
      </View>

      <View style={[t.middle, { width }]}>
        <View pointerEvents="none" style={t.engraving}>
          <Svg width={width * 0.92} height={width * 0.92} viewBox="0 0 200 200"><Engraving core color={colors.accent} width={0.45} opacity={0.17} /></Svg>
        </View>
        {bidding && mine ? (
          <View style={t.bids}>
            {Array.from({ length: view.cards + 1 }, (_, bid) => (
              <Pressable
                key={bid} accessibilityRole="button" disabled={bid === view.forbiddenBid}
                onPress={() => { buzz.tap(); room.send({ t: 'bid', n: bid }); }}
                style={({ pressed }) => [t.bid, pressed && { backgroundColor: colors.accent }, bid === view.forbiddenBid && { opacity: 0.25 }]}
              >
                <Text serif allowFontScaling={false} style={{ fontSize: 23, color: colors.accentTop }}>{bid}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
            <View accessible accessibilityLabel={`Trump is ${SUIT_NAME[trump]}`} style={t.side}>
              <View style={t.trump}><SuitIcon suit={trump} size={28} color={suitColor(trump)} /></View>
              <Text style={{ fontSize: 13, color: colors.accentTop, marginTop: 4 }}>trump</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              {cardFor(view.you, myCard)}
              <MoodTag mood={moodOf(view.you)} />
              <Speech said={room.said[view.you]} style={{ top: -14, alignSelf: 'center' }} />
            </View>
            <View style={t.side}>
              <Text serif numberOfLines={1} style={{ fontSize: 25 }}>{shown.bid === null ? 'No bid' : `${shown.won} of ${shown.bid}`}</Text>
              <Boxes player={shown} />
              <Text style={{ fontSize: 13, color: colors.muted }}>{you.score} pts{!between && view.dealer === view.you ? ' · dealer' : ''}</Text>
            </View>
          </View>
        )}
      </View>

      <View style={[t.status, { width }]}>
        <View style={{ width: 60 }} />
        <View style={{ flex: 1 }}>
          <Text serif accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={[styles.heading, { fontSize: status.length > 22 ? 19 : 23 }, mine && { color: colors.accentTop }, made && { color: colors.good }]}>{status}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.muted, { fontSize: 14 }]}>{detail || ' '}</Text>
        </View>
        <TalkButton room={room} />
      </View>

      <View style={{ width, height: handHeight }}>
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

/** Keeps a finished trick in view for a moment, then lets it go. */
function useFinishedTrick(view: RoomView, roundEnd: boolean) {
  const key = view.lastTrick ? `${view.history.length}:${view.lastTrick.plays.map((p) => p.card.suit + p.card.rank).join()}` : '';
  const hold = useRef(TRICK_MS);
  const [stage, setStage] = useState({ key: '', step: 0 });
  if (stage.key !== key && roundEnd) hold.current = ROUND_MS;
  useEffect(() => {
    if (!key) return;
    const ms = hold.current;
    hold.current = TRICK_MS;
    const collect = setTimeout(() => setStage({ key, step: 1 }), ms - 700);
    const clear = setTimeout(() => setStage({ key, step: 2 }), ms);
    return () => {
      clearTimeout(collect);
      clearTimeout(clear);
    };
  }, [key]);
  const step = stage.key === key ? stage.step : 0;
  return { visible: key !== '' && step < 2, collecting: step === 1 };
}

/** Turns true once the current player has taken long enough over a real choice. The server sets the limit. */
function useHesitation(view: RoomView) {
  const turn = `${view.round}:${view.phase}:${view.turn}:${view.trick.length}:${view.players.map((p) => p.won).join()}`;
  const [late, setLate] = useState('');
  const wait = view.hesitatesIn;
  useEffect(() => {
    if (wait === null) return;
    const timer = setTimeout(() => setLate(turn), wait);
    return () => clearTimeout(timer);
  }, [turn, wait]);
  return wait !== null && late === turn;
}

type PersonProps = { player: PlayerView; size: number; active: boolean; hesitating: boolean; dealer: boolean; result: { bid: number; won: number; points: number } | null; said?: Said };

function Person({ player, size, active, hesitating, dealer, result, said }: PersonProps) {
  const away = player.left ? 'Left' : player.standIn ? 'Away' : player.connected ? '' : 'Rejoining';
  const exact = !result && player.bid !== null && player.won === player.bid;
  const line = result ? (result.points ? `+${result.points}` : `${result.won} of ${result.bid}`) : player.bid === null ? 'No bid' : `${player.won} of ${player.bid}`;
  return (
    <View style={{ alignItems: 'center', alignSelf: 'stretch', marginBottom: 6 }}>
      <View>
        <Avatar name={player.name} tone={player.avatar} active={active && !away} size={size} faded={!!away} />
        {dealer && (
          <View accessibilityLabel="Dealer" style={t.dealer}>
            <Text allowFontScaling={false} style={{ color: colors.ink, fontSize: 11, fontWeight: '700' }}>D</Text>
          </View>
        )}
        {hesitating && !away && <Dots />}
      </View>
      <Text numberOfLines={1} style={{ fontSize: 14, lineHeight: 18, fontWeight: '600', marginTop: 4, color: active ? colors.accentTop : colors.text }}>{player.name}</Text>
      <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 17, fontWeight: '500', color: result?.points || exact ? colors.good : colors.text }}>{line}</Text>
      <Text numberOfLines={1} style={{ fontSize: 12, lineHeight: 15, color: away ? colors.redSoft : colors.muted }}>{away || (player.bot ? `Bot · ${player.score}` : `${player.score} pts`)}</Text>
      <Speech said={said} style={{ top: size - 26, alignSelf: 'center' }} />
    </View>
  );
}

/** Three slow dots on someone who is weighing it up. */
function Dots() {
  const beat = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(beat, { toValue: 3, duration: 1500, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [beat]);
  return (
    <View style={t.dots}>
      {[0, 1, 2].map((i) => (
        <Animated.View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.ink, opacity: beat.interpolate({ inputRange: [i, i + 0.5, i + 1], outputRange: [0.25, 1, 0.25], extrapolate: 'clamp' }) }} />
      ))}
    </View>
  );
}

/** One small box per trick: filled when won, outlined when still needed, red when over the bid. */
function Boxes({ player }: { player: PlayerView }) {
  const bid = player.bid ?? 0;
  return (
    <View style={{ flexDirection: 'row', gap: 3, height: 17, alignItems: 'center' }}>
      {Array.from({ length: Math.min(Math.max(bid, player.won), 8) }, (_, i) => {
        const tone = i >= bid ? colors.redSoft : colors.accent;
        return <View key={i} style={{ width: 8, height: 12, borderRadius: 2, borderWidth: 1, borderColor: tone, backgroundColor: i < player.won ? tone : 'transparent' }} />;
      })}
    </View>
  );
}

function MoodTag({ mood, narrow }: { mood?: Mood | null; narrow?: boolean }) {
  return (
    <View style={{ height: 19, justifyContent: 'center' }}>
      {!!mood && <Text numberOfLines={1} allowFontScaling={false} style={{ fontSize: 12, fontWeight: '600', color: mood === 'confident' ? colors.accentTop : colors.muted }}>{MOOD[mood][narrow ? 1 : 0]}</Text>}
    </View>
  );
}

type PlayedCardProps = { play: Play; width: number; fromBelow: boolean; won: boolean; dim: boolean; away: { x: number; y: number } | null };

/** A confident card is put down hard and fast. A hesitant one creeps out. */
function PlayedCard({ play, width, fromBelow, won, dim, away }: PlayedCardProps) {
  const arrive = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const leave = useRef(new Animated.Value(0)).current;
  const mood = useRef(play.mood).current;
  const leaving = away !== null;
  useEffect(() => {
    const sure = mood === 'confident';
    Animated.timing(arrive, { toValue: 1, duration: sure ? 170 : mood === 'hesitant' ? 950 : 340, easing: sure ? Easing.in(Easing.quad) : Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      if (sure) buzz.tap();
    });
  }, [arrive, mood]);
  useEffect(() => {
    if (won) Animated.timing(lift, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [won, lift]);
  useEffect(() => {
    if (leaving) Animated.timing(leave, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  }, [leaving, leave]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        opacity: Animated.multiply(arrive.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 1] }), leave.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1, 0.9, 0] })),
        transform: [
          { translateX: leave.interpolate({ inputRange: [0, 1], outputRange: [0, away?.x ?? 0] }) },
          { translateY: Animated.add(arrive.interpolate({ inputRange: [0, 1], outputRange: [fromBelow ? 130 : -46, 0] }), leave.interpolate({ inputRange: [0, 1], outputRange: [0, away?.y ?? 0] })) },
          { scale: Animated.multiply(arrive.interpolate({ inputRange: [0, 1], outputRange: [mood === 'confident' ? 1.55 : 1, 1] }), lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] })) },
        ],
      }}
    >
      <PlayingCard card={play.card} width={width} dim={dim} />
      {won && <View style={[StyleSheet.absoluteFill, { borderRadius: width * 0.11, borderWidth: 2.5, borderColor: colors.accent }]} />}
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
          <PlayingCard card={card} width={CARD} dim={choosing && !legal} onPress={legal ? () => { buzz.tap(); room.send({ t: 'play', card }); } : undefined} />
        </Dealt>
      );
    });
  });
}

/** Slides each card in, one after another, when a round is dealt. */
function Dealt({ order, style, rotate, children }: { order: number; style: { left: number; top: number }; rotate: string; children: React.ReactNode }) {
  const deal = useRef(new Animated.Value(0)).current;
  const delay = useRef(order * 60).current;
  useEffect(() => {
    Animated.timing(deal, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [deal, delay]);
  return (
    <Animated.View
      style={[{ position: 'absolute' }, style, { opacity: deal.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: deal.interpolate({ inputRange: [0, 1], outputRange: [-220, 0] }) }, { rotate }] }]}
    >
      {children}
    </Animated.View>
  );
}

const t = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 6 },
  middle: { flexGrow: 1, minHeight: 124, justifyContent: 'center' },
  engraving: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  side: { width: 104, alignItems: 'center', gap: 2 },
  trump: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.paper, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  dealer: { position: 'absolute', top: -4, right: -7, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: -5, alignSelf: 'center', flexDirection: 'row', gap: 4, backgroundColor: colors.accentTop, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 56, paddingHorizontal: 12, zIndex: 10 },
  bids: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 6 },
  bid: { width: BID, height: BID, borderRadius: 12, backgroundColor: 'rgba(40,30,22,0.92)', borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
