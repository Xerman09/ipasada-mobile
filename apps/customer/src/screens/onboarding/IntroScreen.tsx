import Ionicons from '@expo/vector-icons/Ionicons';
import { useIntroStore , Text } from '@itrike/shared';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, type NativeScrollEvent, type NativeSyntheticEvent, Pressable, useWindowDimensions, View } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { msg, tlNow, useTl } from '../../i18n';

type IconName = keyof typeof Ionicons.glyphMap;

interface Slide {
  key: string;
  icon: IconName;
  /** Small icons orbiting the main one. */
  extras: [IconName, IconName];
  chip: string;
  title: string;
  body: string;
  steps?: string[];
}

const SLIDES: Slide[] = [
  {
    key: 'ride',
    icon: 'navigate',
    extras: ['location', 'time'],
    chip: msg('Pickup in minutes'),
    title: msg('Tricycle rides, one tap away'),
    body: msg('Book a tricycle from your local TODA without walking to the terminal or waiting by the road.'),
  },
  {
    key: 'safety',
    icon: 'shield-checkmark',
    extras: ['people', 'alert-circle'],
    chip: msg('Verified TODA drivers'),
    title: msg('Safety on every trip'),
    body: msg('Drivers are checked by their TODA and by iPasada. Share your trip live with family, and press SOS if you ever need help.'),
  },
  {
    key: 'book',
    icon: 'map',
    extras: ['flag', 'navigate-circle'],
    chip: msg('Three easy steps'),
    title: msg('How to book'),
    body: msg('From your phone to your doorstep:'),
    steps: [msg('Pin where we should pick you up'), msg('Choose where you’re going'), msg('Track your driver as they arrive')],
  },
  {
    key: 'pay',
    icon: 'wallet',
    extras: ['cash', 'phone-portrait'],
    chip: msg('Fare shown upfront'),
    title: msg('Know your fare before you ride'),
    body: msg('Pay in cash, GCash or Maya. Student, senior citizen and PWD discounts apply once your ID is verified.'),
  },
];

function Illustration({ slide }: { slide: Slide }) {
  return (
    <View className="items-center justify-center" style={{ width: 240, height: 240 }}>
      <View className="absolute rounded-full bg-gold-tint/50 dark:bg-gold-tint/30" style={{ width: 240, height: 240 }} />
      <View className="absolute rounded-full bg-gold-tint dark:bg-gold-tint/60" style={{ width: 168, height: 168 }} />
      <View className="items-center justify-center rounded-[28px] bg-primary" style={{ width: 96, height: 96, transform: [{ rotate: '-6deg' }] }}>
        <Ionicons name={slide.icon} size={46} className="text-on-primary" />
      </View>
      <View className="absolute items-center justify-center rounded-2xl bg-surface" style={{ width: 48, height: 48, top: 26, right: 22, elevation: 2, shadowColor: '#0F1E36', shadowOpacity: 0.08, shadowRadius: 8 }}>
        <Ionicons name={slide.extras[0]} size={22} color="#D97707" />
      </View>
      <View className="absolute items-center justify-center rounded-full bg-gold dark:bg-surface-3" style={{ width: 44, height: 44, bottom: 34, left: 20 }}>
        <Ionicons name={slide.extras[1]} size={20} color="#FFFFFF" />
      </View>
      <View className="absolute flex-row items-center gap-1.5 rounded-full bg-surface px-3 py-1.5" style={{ bottom: 4, elevation: 2, shadowColor: '#0F1E36', shadowOpacity: 0.08, shadowRadius: 8 }}>
        <View className="rounded-full bg-primary-dot" style={{ width: 7, height: 7 }} />
        <Text className="font-jakarta-semibold text-[12px] text-ink">{tlNow(slide.chip)}</Text>
      </View>
    </View>
  );
}

/**
 * First-launch intro: four swipeable slides on what iPasada does, safety, booking and paying.
 * Skip or Get started marks the intro as seen on this device and opens sign-in.
 */
export function IntroScreen() {
  const tl = useTl();
  const router = useRouter();
  const markSeen = useIntroStore((s) => s.markSeen);
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<Slide>>(null);
  const [index, setIndex] = useState(0);
  // Horizontal list items do not stretch, so each slide takes the measured list height to centre its content.
  const [height, setHeight] = useState(0);
  const last = index === SLIDES.length - 1;

  const finish = () => {
    void markSeen();
    router.replace('/sign-in');
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index && i >= 0 && i < SLIDES.length) setIndex(i);
  };

  const next = () => {
    if (last) return finish();
    list.current?.scrollToOffset({ offset: (index + 1) * width, animated: true });
    setIndex(index + 1);
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
      <View className="h-14 flex-row items-center justify-between px-5">
        <View className="flex-row items-center gap-2">
          <View className="size-8 items-center justify-center rounded-[10px] bg-primary">
            <Text className="font-jakarta-extrabold text-[15px] tracking-[-0.5px] text-on-primary">iP</Text>
          </View>
          <Text className="font-jakarta-extrabold text-[17px] tracking-[-0.4px] text-ink">iPasada</Text>
        </View>
        {!last && (
          <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel={tl('Skip intro')} hitSlop={10} className="rounded-full px-3 py-1.5 active:bg-surface-3">
            <Text className="font-jakarta-semibold text-[15px] text-muted">{tl('Skip')}</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={list}
        data={SLIDES}
        keyExtractor={(s) => s.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        className="flex-1"
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        renderItem={({ item, index: i }) => (
          <View style={{ width, height: height || undefined }} className="items-center justify-center px-8" accessibilityLabel={tl('Slide {value} of {SLIDES}', { value: i + 1, SLIDES: SLIDES.length })}>
            <View className="w-full max-w-[420px] items-center">
              <Illustration slide={item} />
              <Text accessibilityRole="header" className="mt-10 text-center font-jakarta-extrabold text-[26px] leading-[32px] tracking-[-0.6px] text-ink">
                {tl(item.title)}
              </Text>
              <Text className="mt-3 text-center font-jakarta text-base leading-6 text-muted">{tl(item.body)}</Text>
              {item.steps && (
                <View className="mt-5 w-full gap-3 rounded-2xl bg-canvas p-4">
                  {item.steps.map((s, n) => (
                    <View key={s} className="flex-row items-center gap-3">
                      <View className="items-center justify-center rounded-full bg-primary dark:bg-surface-3" style={{ width: 28, height: 28 }}>
                        <Text className="font-jakarta-bold text-[13px] text-white">{n + 1}</Text>
                      </View>
                      <Text className="flex-1 font-jakarta-medium text-[15px] text-ink">{tl(s)}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        )}
      />

      <View className="w-full max-w-[420px] gap-6 self-center px-6 pb-4 pt-2">
        <View className="flex-row justify-center gap-2" accessibilityLabel={tl('Slide {index} of {SLIDES}', { index: index + 1, SLIDES: SLIDES.length })}>
          {SLIDES.map((s, i) => (
            <View key={s.key} className={`h-2 rounded-full ${i === index ? 'w-6 bg-primary' : 'w-2 bg-line'}`} />
          ))}
        </View>
        <Pressable
          onPress={next}
          accessibilityRole="button"
          className="flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 py-4 active:scale-[0.98]"
        >
          <Text className="font-jakarta-bold text-base text-on-primary">{last ? tl('Get started') : tl('Next')}</Text>
          <Ionicons name={last ? 'checkmark' : 'arrow-forward'} size={18} className="text-on-primary" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
