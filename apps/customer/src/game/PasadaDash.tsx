import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, useSeason, useSeasonArt, useTheme } from '@itrike/shared';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, BackHandler, Image, type ImageSourcePropType, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, { type FrameInfo, type SharedValue, useAnimatedReaction, useAnimatedStyle, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { type IconName, PillButton } from '../components/account/AccountUI';
import { useTl } from '../i18n';
import { useLightMode } from '../services/lightMode';
import { type Game, LANES, newGame, PEOPLE, PLAYER_Y, POOL, ROUND_MS, step, steer } from './engine';
import { useGameStore } from './store';

const PICTURES = {
  tricycle: require('../../assets/game/tricycle.png'),
  pothole: require('../../assets/game/pothole.png'),
  puddle: require('../../assets/game/puddle.png'),
  cone: require('../../assets/game/cone.png'),
  personA: require('../../assets/game/person-a.png'),
  personB: require('../../assets/game/person-b.png'),
  tree: require('../../assets/game/tree.png'),
} satisfies Record<string, ImageSourcePropType>;

/** Grass on each side of the road. */
const SIDE = 44;
/** Distance between two white lines, and between two trees, in hundredths of the road's height. */
const DASH = 20;
const TREE = 50;
const SLOW_FRAME_MS = 32;
const HIDDEN = { opacity: 0, transform: [{ translateX: 0 }, { translateY: -200 }] };
const numbers = Array.from({ length: POOL }, (_, i) => i);

type Phase = 'ready' | 'playing' | 'paused' | 'over';
type Size = { width: number; height: number };

/** Vibration does not exist on the web or on some phones; it is never needed to play. */
function buzz(kind: 'pick' | 'bump') {
  if (Platform.OS === 'web' || !useGameStore.getState().buzz) return;
  void Haptics.impactAsync(kind === 'pick' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Heavy).catch(() => undefined);
}

/** The picture for one place on the road. It is hidden while that place is empty. */
function Thing({ game, index, source, size, width, height }: { game: SharedValue<Game>; index: number; source: ImageSourcePropType; size: Size; width: number; height: number }) {
  const lane = size.width / LANES;
  const roadHeight = size.height;
  const style = useAnimatedStyle(() => {
    const item = game.value.items[index];
    if (!item.live) return HIDDEN;
    return { opacity: 1, transform: [{ translateX: (item.lane + 0.5) * lane - width / 2 }, { translateY: (item.y / 100) * roadHeight - height / 2 }] };
  });
  return (
    <Animated.View style={[styles.thing, style]}>
      <Image source={source} style={{ width, height }} fadeDuration={0} />
    </Animated.View>
  );
}

/** Things that repeat down the road, such as the white lines: one layer that slides and starts over. */
function Sliding({ game, every, height, children }: { game: SharedValue<Game>; every: number; height: number; children: (n: number) => ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (((game.value.road % every) - every) / 100) * height }] }));
  const count = Math.ceil(100 / every) + 1;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      {numbers.slice(0, count).map((n) => (
        <View key={n} style={{ position: 'absolute', top: ((n * every) / 100) * height, width: '100%', height: (every / 100) * height }}>
          {children(n)}
        </View>
      ))}
    </Animated.View>
  );
}

function Rain({ game, size }: { game: SharedValue<Game>; size: Size }) {
  const { height } = size;
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: ((game.value.ms * 0.9) % height) - height }] }));
  return (
    <Animated.View style={[styles.rain, { height: height * 2 }, style]}>
      {[0, 1].flatMap((half) =>
        numbers.map((n) => <View key={`${half}-${n}`} style={[styles.drop, { left: `${(n * 37 + 5) % 100}%`, top: height * (half + ((n * 23) % 100) / 100) }]} />),
      )}
    </Animated.View>
  );
}

function Tricycle({ game, size }: { game: SharedValue<Game>; size: Size }) {
  const lane = size.width / LANES;
  const top = (PLAYER_Y / 100) * size.height - 40;
  const style = useAnimatedStyle(() => {
    const g = game.value;
    // Blinks while a pothole slows it down.
    return { opacity: g.bumpMs > 0 && Math.floor(g.bumpMs / 150) % 2 === 0 ? 0.45 : 1, transform: [{ translateX: (g.x + 0.5) * lane - 32 }, { translateY: top }, { rotate: `${(g.lane - g.x) * 10}deg` }] };
  });
  return (
    <Animated.View style={[styles.thing, style]}>
      <Image source={PICTURES.tricycle} style={{ width: 64, height: 80 }} fadeDuration={0} />
    </Animated.View>
  );
}

/**
 * Steers as soon as the finger is down. Screen readers send only the press, without a finger down
 * first, so that counts too, but never twice for one tap.
 */
function useSteer(onSteer: () => void) {
  const down = useRef(false);
  return {
    onPressIn: () => {
      down.current = true;
      onSteer();
    },
    onPress: () => {
      if (!down.current) onSteer();
      down.current = false;
    },
  };
}

/** Half of the road as a button. */
function Side({ onSteer }: { onSteer: () => void }) {
  return <Pressable className="flex-1" {...useSteer(onSteer)} />;
}

function Steer({ icon, label, onSteer }: { icon: IconName; label: string; onSteer: () => void }) {
  return (
    <Pressable {...useSteer(onSteer)} accessibilityRole="button" accessibilityLabel={label} className="h-16 flex-1 items-center justify-center rounded-2xl bg-primary active:opacity-70">
      <Ionicons name={icon} size={32} className="text-on-primary" />
    </Pressable>
  );
}

function Rule({ source, children }: { source: ImageSourcePropType; children: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <View className="size-11 items-center justify-center">
        <Image source={source} style={{ width: 40, height: 40 }} resizeMode="contain" />
      </View>
      <Text className="flex-1 font-jakarta text-[14px] leading-5 text-ink-2">{children}</Text>
    </View>
  );
}

/**
 * Pasada Dash (Phase 47): 60 seconds of driving a tricycle, picking people up and avoiding potholes.
 * Only a game: no points, prizes or ranking, and it needs no signal. It moves on the phone's UI
 * thread with a fixed set of pictures, so cheap phones keep up; data saver and slow connections
 * also get half the frames and no decorations. `onClose` is for when it covers another screen.
 */
export function PasadaDash({ onClose }: { onClose?: () => void }) {
  const tl = useTl();
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const light = useLightMode();
  const season = useSeason();
  const art = useSeasonArt();
  const best = useGameStore((s) => s.best);
  const buzzOn = useGameStore((s) => s.buzz);
  const setBuzz = useGameStore((s) => s.setBuzz);

  const [phase, setPhase] = useState<Phase>('ready');
  const [picked, setPicked] = useState(0);
  const [seconds, setSeconds] = useState(ROUND_MS / 1000);
  const [oldBest, setOldBest] = useState(0);
  const [size, setSize] = useState<Size | null>(null);

  const [first] = useState(() => newGame(1));
  const game = useSharedValue<Game>(first);
  const waited = useSharedValue(0);

  // Kept between renders: a new function would restart the loop every second.
  const onFrame = useCallback((frame: FrameInfo) => {
    'worklet';
    const ms = waited.get() + (frame.timeSincePreviousFrame ?? 0);
    if (light && ms < SLOW_FRAME_MS) {
      waited.set(ms);
      return;
    }
    waited.set(0);
    game.modify((g) => {
      'worklet';
      return step(g as Game, ms) as typeof g;
    });
  }, [game, light, waited]);
  const loop = useFrameCallback(onFrame, false);

  const playing = phase === 'playing';
  useEffect(() => loop.setActive(playing), [loop, playing]);

  const onPicked = useCallback((count: number) => {
    setPicked(count);
    if (count > 0) buzz('pick');
  }, []);
  const onBump = useCallback(() => buzz('bump'), []);
  const onOver = useCallback(
    (count: number) => {
      setOldBest(useGameStore.getState().best);
      useGameStore.getState().finish(count);
      setPhase('over');
      AccessibilityInfo.announceForAccessibility(tl('Time’s up! Passengers picked up: {count}', { count }));
    },
    [tl],
  );

  // Only the changes the player reads leave the UI thread: a few a second, not every frame.
  useAnimatedReaction(
    () => ({ picked: game.value.picked, bumps: game.value.bumps, seconds: Math.ceil((ROUND_MS - game.value.ms) / 1000), over: game.value.over }),
    (now, before) => {
      if (!before) return;
      if (now.picked !== before.picked) scheduleOnRN(onPicked, now.picked);
      if (now.seconds !== before.seconds) scheduleOnRN(setSeconds, now.seconds);
      if (now.bumps > before.bumps) scheduleOnRN(onBump);
      if (now.over && !before.over) scheduleOnRN(onOver, now.picked);
    },
  );

  const start = () => {
    game.set(newGame(Date.now()));
    setPicked(0);
    setSeconds(ROUND_MS / 1000);
    setPhase('playing');
  };
  const pause = useCallback(() => setPhase((p) => (p === 'playing' ? 'paused' : p)), []);
  const turn = (by: number) => {
    if (!playing) return;
    game.modify((g) => {
      'worklet';
      return steer(g as Game, by) as typeof g;
    });
  };

  // Stops, and stops using battery, when the app or this screen is left.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pause();
    });
    return () => sub.remove();
  }, [pause]);
  useFocusEffect(useCallback(() => pause, [pause]));

  // Android's back button closes the game, not the ride screen under it.
  useEffect(() => {
    if (!onClose || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  const rainy = season?.look === 'RAINY';
  const grass = isDark ? '#14532D' : '#86EFAC';
  const road = isDark ? '#1E293B' : '#64748B';
  const looks = {
    people: [PICTURES.personA, PICTURES.personB].map((source) => ({ source, width: 44, height: 55 })),
    holes: [
      { source: rainy ? PICTURES.puddle : PICTURES.pothole, width: 64, height: 44 },
      { source: PICTURES.cone, width: 44, height: 48 },
    ],
  };

  return (
    <View className="flex-1 bg-canvas">
      <View className="flex-row items-center gap-3 px-4 py-2.5">
        <View className="flex-1 flex-row items-center gap-4">
          <View className="flex-row items-center gap-1.5" accessible accessibilityLabel={tl('Passengers picked up: {count}', { count: picked })}>
            <Ionicons name="people" size={18} className="text-primary" />
            <Text className="font-jakarta-bold text-[17px] text-ink">{picked}</Text>
          </View>
          <View className="flex-row items-center gap-1.5" accessible accessibilityLabel={tl('Seconds left: {count}', { count: seconds })}>
            <Ionicons name="time-outline" size={18} className="text-ink-3" />
            <Text className="font-jakarta-bold text-[17px] text-ink">{seconds}</Text>
          </View>
        </View>
        {playing && (
          <Pressable onPress={pause} accessibilityRole="button" accessibilityLabel={tl('Pause')} hitSlop={6} className="size-11 items-center justify-center rounded-full bg-surface-3 active:opacity-60">
            <Ionicons name="pause" size={20} className="text-ink" />
          </Pressable>
        )}
        {onClose && (
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={tl('Close the game')} hitSlop={6} className="size-11 items-center justify-center rounded-full bg-surface-3 active:opacity-60">
            <Ionicons name="close" size={22} className="text-ink" />
          </Pressable>
        )}
      </View>

      <View className="flex-1 overflow-hidden" style={{ backgroundColor: grass }}>
        <View
          style={[styles.road, { backgroundColor: road }]}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setSize({ width, height });
          }}
        />
        {size && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {!light && (
              <Sliding game={game} every={TREE} height={size.height}>
                {(n) => (
                  <>
                    <Image source={art && n % 2 === 0 ? art.banner : PICTURES.tree} style={art && n % 2 === 0 ? styles.leftArt : styles.left} resizeMode="contain" fadeDuration={0} />
                    <Image source={art && n % 2 === 0 ? art.banner : PICTURES.tree} style={art && n % 2 === 0 ? styles.rightArt : styles.right} resizeMode="contain" fadeDuration={0} />
                  </>
                )}
              </Sliding>
            )}
            <View style={styles.road}>
              <Sliding game={game} every={DASH} height={size.height}>
                {() => (
                  <>
                    <View style={[styles.dash, { left: size.width / LANES - 2 }]} />
                    <View style={[styles.dash, { left: (size.width / LANES) * 2 - 2 }]} />
                  </>
                )}
              </Sliding>
              {numbers.map((index) => (
                <Thing key={index} game={game} index={index} size={size} {...(index < PEOPLE ? looks.people : looks.holes)[index % 2]} />
              ))}
              <Tricycle game={game} size={size} />
            </View>
            {rainy && !light && <Rain game={game} size={size} />}
          </View>
        )}

        {playing ? (
          // The road works as two big buttons too. Screen readers use the ones below it.
          <View style={StyleSheet.absoluteFill} className="flex-row" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Side onSteer={() => turn(-1)} />
            <Side onSteer={() => turn(1)} />
          </View>
        ) : (
          <ScrollView style={StyleSheet.absoluteFill} className="bg-black/50" contentContainerClassName="flex-grow items-center justify-center p-5">
            <View className="w-full max-w-[380px] gap-4 rounded-3xl bg-surface p-5">
              {phase === 'ready' && (
                <>
                  <View className="gap-1">
                    <Text className="font-jakarta-bold text-[22px] text-ink">Pasada Dash</Text>
                    <Text className="font-jakarta text-[14px] leading-5 text-ink-3">{tl('Pick up as many passengers as you can in 60 seconds. It’s just for fun: there are no points or prizes.')}</Text>
                  </View>
                  <View className="gap-1.5">
                    <Rule source={PICTURES.tricycle}>{tl('Tap the left or right side to change lanes.')}</Rule>
                    <Rule source={PICTURES.personA}>{tl('Drive to people on the road to pick them up.')}</Rule>
                    <Rule source={rainy ? PICTURES.puddle : PICTURES.pothole}>{rainy ? tl('Puddles and cones slow you down.') : tl('Potholes and cones slow you down.')}</Rule>
                  </View>
                  {Platform.OS !== 'web' && (
                    <View className="flex-row items-center gap-3">
                      <Text className="flex-1 font-jakarta-semibold text-[14px] text-ink">{tl('Vibration')}</Text>
                      <Switch value={buzzOn} onValueChange={setBuzz} accessibilityLabel={tl('Vibration')} />
                    </View>
                  )}
                  {best > 0 && <Text className="font-jakarta-semibold text-[14px] text-ink-3">{tl('Your best: {count}', { count: best })}</Text>}
                  <PillButton label={tl('Play')} onPress={start} />
                </>
              )}
              {phase === 'paused' && (
                <>
                  <Text className="font-jakarta-bold text-[22px] text-ink">{tl('Paused')}</Text>
                  <PillButton label={tl('Keep playing')} onPress={() => setPhase('playing')} />
                  <PillButton label={tl('Start again')} onPress={start} variant="secondary" />
                </>
              )}
              {phase === 'over' && (
                <>
                  <Text className="font-jakarta-bold text-[22px] text-ink">{tl('Time’s up!')}</Text>
                  <View className="items-center py-1">
                    <Text className="font-jakarta-bold text-[52px] leading-[60px] text-primary">{picked}</Text>
                    <Text className="font-jakarta text-[14px] text-ink-3">{tl('Passengers picked up')}</Text>
                  </View>
                  <Text className="text-center font-jakarta-semibold text-[14px] text-ink">{picked > oldBest ? tl('Your new best!') : tl('Your best: {count}', { count: best })}</Text>
                  <PillButton label={tl('Play again')} onPress={start} />
                </>
              )}
              {onClose && <PillButton label={tl('Close the game')} onPress={onClose} variant="secondary" />}
            </View>
          </ScrollView>
        )}
      </View>

      <View className="flex-row gap-3 px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <Steer icon="arrow-back" label={tl('Go left')} onSteer={() => turn(-1)} />
        <Steer icon="arrow-forward" label={tl('Go right')} onSteer={() => turn(1)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  thing: { position: 'absolute', left: 0, top: 0 },
  road: { position: 'absolute', top: 0, bottom: 0, left: SIDE, right: SIDE, overflow: 'hidden' },
  dash: { position: 'absolute', top: 0, width: 4, height: '50%', borderRadius: 2, backgroundColor: '#FFFFFF', opacity: 0.7 },
  left: { position: 'absolute', left: 2, top: 0, width: 40, height: 40 },
  // Season pictures have space around them, so they are drawn larger.
  leftArt: { position: 'absolute', left: -8, top: 0, width: 60, height: 45 },
  right: { position: 'absolute', right: 2, top: '45%', width: 40, height: 40 },
  rightArt: { position: 'absolute', right: -8, top: '45%', width: 60, height: 45 },
  rain: { position: 'absolute', left: 0, right: 0, top: 0 },
  drop: { position: 'absolute', width: 2, height: 18, borderRadius: 1, backgroundColor: '#BAE6FD', opacity: 0.6 },
});
