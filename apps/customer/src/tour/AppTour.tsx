import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuthStore , Text } from '@itrike/shared';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';

import { type StringKey, useT } from '../i18n';
import { type Rect, useTourStore } from './tourStore';

type IconName = keyof typeof Ionicons.glyphMap;

interface Step {
  /** The registered element to highlight; without one the card sits in the middle. */
  target?: string;
  icon: IconName;
  title: StringKey;
  body: StringKey;
}

/** The how-to tour, in the order a first ride happens. Keep it in step with the ride flow. */
const STEPS: Step[] = [
  { icon: 'hand-left-outline', title: 'tour.welcome.title', body: 'tour.welcome.body' },
  { target: 'map', icon: 'map-outline', title: 'tour.map.title', body: 'tour.map.body' },
  { target: 'shortcuts', icon: 'bookmark-outline', title: 'tour.shortcuts.title', body: 'tour.shortcuts.body' },
  { target: 'qr', icon: 'qr-code-outline', title: 'tour.qr.title', body: 'tour.qr.body' },
  { icon: 'pricetag-outline', title: 'tour.fare.title', body: 'tour.fare.body' },
  { icon: 'keypad-outline', title: 'tour.pin.title', body: 'tour.pin.body' },
  { target: 'tab-safety', icon: 'shield-checkmark-outline', title: 'tour.safety.title', body: 'tour.safety.body' },
  { target: 'tab-account', icon: 'person-circle-outline', title: 'tour.account.title', body: 'tour.account.body' },
];

/**
 * Lets an element be highlighted by the tour: spread the result onto a View.
 * The element reports where it is whenever its layout changes.
 */
export function useTourTarget(name: string) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const setTarget = useTourStore((s) => s.setTarget);
  // Right after a layout (especially in a browser) the element can still measure 0 × 0, so try a few frames more.
  const measure = useCallback(() => {
    let tries = 0;
    const attempt = () => {
      ref.current?.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) setTarget(name, { x, y, width, height });
        else if (++tries < 10) requestAnimationFrame(attempt);
      });
    };
    attempt();
  }, [name, setTarget]);
  useEffect(() => () => setTarget(name, null), [name, setTarget]);
  // Measure again on every step, in case the screen moved since the last layout.
  const step = useTourStore((s) => s.step);
  useEffect(() => {
    if (step !== null) measure();
  }, [step, measure]);

  return { ref, onLayout: measure, collapsable: false } as const;
}

/**
 * Starts the tour for an account that hasn't seen it on this device. Mounted only once the
 * Ride tab's map is on screen (not while location is still loading or blocked).
 */
export function TourAutoStart() {
  const userId = useAuthStore((s) => s.user?.id);
  const startIfNew = useTourStore((s) => s.startIfNew);
  useEffect(() => {
    if (!userId) return;
    // Let the map settle so the highlights land in the right place.
    const timer = setTimeout(() => void startIfNew(userId), 800);
    return () => clearTimeout(timer);
  }, [userId, startIfNew]);
  return null;
}

const DIM = 'rgba(15, 30, 54, 0.72)';
const PAD = 8;

/**
 * Coach marks over the Ride tab: dims the screen around one element at a time and explains it,
 * with steps for the fare screen and boarding PIN that only appear during a booking. Shown
 * once per account on this device after the first sign-in; Help center can replay it.
 */
export function AppTour() {
  const t = useT();
  const userId = useAuthStore((s) => s.user?.id);
  const { step, targets, goTo, finish } = useTourStore();
  const { width: W, height: H } = useWindowDimensions();
  const [cardHeight, setCardHeight] = useState(220);

  if (step === null) return null;
  const current = STEPS[step];
  const last = step === STEPS.length - 1;
  const target: Rect | undefined = current.target ? targets[current.target] : undefined;
  const hole = target && {
    x: Math.max(0, target.x - PAD),
    y: Math.max(0, target.y - PAD),
    width: Math.min(W, target.width + PAD * 2),
    height: Math.min(H, target.height + PAD * 2),
  };

  const cardWidth = Math.min(W - 32, 380);
  const left = (W - cardWidth) / 2;
  let top = (H - cardHeight) / 2;
  if (hole) {
    const below = hole.y + hole.height + 14;
    const above = hole.y - cardHeight - 14;
    // Prefer the side with room; a big element (the map) gets the card at the bottom of the screen.
    top = below + cardHeight <= H - 16 ? below : above >= 16 ? above : H - cardHeight - 24;
  }

  const close = () => finish(userId);

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      {hole ? (
        <>
          <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: hole.y, backgroundColor: DIM }} />
          <View style={{ position: 'absolute', left: 0, top: hole.y + hole.height, width: W, height: Math.max(0, H - hole.y - hole.height), backgroundColor: DIM }} />
          <View style={{ position: 'absolute', left: 0, top: hole.y, width: hole.x, height: hole.height, backgroundColor: DIM }} />
          <View style={{ position: 'absolute', left: hole.x + hole.width, top: hole.y, width: Math.max(0, W - hole.x - hole.width), height: hole.height, backgroundColor: DIM }} />
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: hole.x, top: hole.y, width: hole.width, height: hole.height, borderRadius: 18, borderWidth: 3, borderColor: '#F59E0B' }}
          />
        </>
      ) : (
        <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundColor: DIM }} />
      )}

      <View
        accessibilityViewIsModal
        accessibilityLiveRegion="polite"
        onLayout={(e) => setCardHeight(e.nativeEvent.layout.height)}
        className="gap-3 rounded-3xl bg-surface p-5"
        style={{ position: 'absolute', left, top, width: cardWidth, elevation: 8, shadowColor: '#0F1E36', shadowOpacity: 0.2, shadowRadius: 16 }}
      >
        <View className="flex-row items-center gap-3">
          <View className="items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-400/15" style={{ width: 44, height: 44 }}>
            <Ionicons name={current.icon} size={22} className="text-amber-700 dark:text-amber-300" />
          </View>
          <Text className="flex-1 font-jakarta-semibold text-[12px] uppercase tracking-[0.8px] text-faint">
            {t('tour.progress', { n: step + 1, total: STEPS.length })}
          </Text>
          {!last && (
            <Pressable onPress={close} accessibilityRole="button" hitSlop={10} className="rounded-full px-2 py-1 active:bg-surface-3">
              <Text className="font-jakarta-semibold text-[14px] text-muted">{t('tour.skip')}</Text>
            </Pressable>
          )}
        </View>
        <Text accessibilityRole="header" className="font-jakarta-extrabold text-[20px] leading-[26px] tracking-[-0.3px] text-ink">
          {t(current.title)}
        </Text>
        <Text className="font-jakarta text-[15px] leading-[22px] text-ink-3">{t(current.body)}</Text>

        <View className="mt-1 flex-row items-center gap-3">
          <View className="flex-1 flex-row gap-1.5">
            {STEPS.map((_, i) => (
              <View key={i} className={`rounded-full ${i === step ? 'bg-brand-amber' : 'bg-line'}`} style={{ height: 6, width: i === step ? 18 : 6 }} />
            ))}
          </View>
          {step > 0 && (
            <Pressable onPress={() => goTo(step - 1)} accessibilityRole="button" className="h-11 justify-center rounded-full px-4 active:bg-surface-3">
              <Text className="font-jakarta-semibold text-[15px] text-ink">{t('tour.back')}</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => (last ? close() : goTo(step + 1))}
            accessibilityRole="button"
            className="h-11 flex-row items-center justify-center gap-1.5 rounded-full bg-brand-amber px-5 active:opacity-80"
          >
            <Text className="font-jakarta-bold text-[15px] text-brand-navy">{last ? t('tour.done') : step === 0 ? t('tour.start') : t('tour.next')}</Text>
            <Ionicons name={last ? 'checkmark' : 'arrow-forward'} size={16} className="text-brand-navy" />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
