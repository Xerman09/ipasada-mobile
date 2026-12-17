import Ionicons from '@expo/vector-icons/Ionicons';
import { type Ad, adApi, adImageUrl, type AdPlacement } from '@itrike/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Dimensions, Image, Linking, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

import { useT } from '../i18n';
import { useLightMode } from '../services/lightMode';
import { hideAdToday, isAdHiddenToday, trackAd } from './adEvents';

/** Phase 40.3: in light mode these spots show no ad at all; the others show text only. */
const SKIPPED_WHEN_LIGHT: AdPlacement[] = ['ACCOUNT', 'SEARCHING'];

/** An ad counts as seen once at least half of it has been on screen for one second. */
const SEEN_SHARE = 0.5;
const SEEN_MS = 1000;
const CHECK_MS = 250;

type Props = {
  placement: AdPlacement;
  /** Where the passenger is, for TODA or town targeting. */
  at?: { latitude: number; longitude: number } | null;
  /** "compact" is a slim row (Ride tab); "card" has the image on top. */
  variant?: 'compact' | 'card';
  className?: string;
};

/**
 * A sponsored card from an ad approved in the portal. Shows nothing when there is no ad, the
 * request fails, or the passenger hid it today, so it never blocks the screen it is on.
 * Use it only in the four ad spots: never during a trip, on SOS, sign-up, payment or the terms
 * prompt.
 */
export function AdCard({ placement, at, variant = 'card', className = '' }: Props) {
  const t = useT();
  const queryClient = useQueryClient();
  // Rounded so small GPS changes do not fetch again.
  const area = at ? { latitude: Math.round(at.latitude * 1000) / 1000, longitude: Math.round(at.longitude * 1000) / 1000 } : null;
  const queryKey = ['ad', placement, area?.latitude ?? null, area?.longitude ?? null];
  const light = useLightMode();
  const skip = light && SKIPPED_WHEN_LIGHT.includes(placement);
  const query = useQuery({
    enabled: !skip,
    queryKey,
    queryFn: async () => {
      const ad = await adApi.get(placement, area);
      return ad && (await isAdHiddenToday(ad.id)) ? null : ad;
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
  const ad = query.data;

  const hide = () => {
    if (!ad) return;
    trackAd({ campaign_id: ad.id, type: 'HIDE', placement, toda_id: ad.toda_id });
    void hideAdToday(ad.id);
    queryClient.setQueryData(queryKey, null);
  };

  const open = () => {
    if (!ad?.cta_url) return;
    trackAd({ campaign_id: ad.id, type: 'TAP', placement, toda_id: ad.toda_id });
    void Linking.openURL(ad.cta_url).catch(() => undefined);
  };

  const ref = useSeen(skip ? null : (ad ?? null), placement);
  if (!ad || skip) return null;
  const image = light ? null : adImageUrl(ad.image_path);

  const sponsored = (
    <View className="flex-row items-center gap-1.5">
      <Text className="rounded-full bg-surface-3 px-1.5 py-0.5 font-jakarta-semibold text-[10px] uppercase tracking-wide text-muted">
        {t('ads.sponsored')}
      </Text>
      {ad.sponsor && (
        <Text className="flex-1 font-jakarta text-[12px] text-muted" numberOfLines={1}>
          {ad.sponsor}
        </Text>
      )}
    </View>
  );
  const close = (
    <Pressable onPress={hide} accessibilityRole="button" accessibilityLabel={t('ads.hide')} hitSlop={10} className="p-0.5 active:opacity-60">
      <Ionicons name="close" size={16} className="text-faint" />
    </Pressable>
  );
  const button = ad.cta_label && ad.cta_url && (
    <Pressable onPress={open} accessibilityRole="link" className="self-start rounded-full bg-primary px-3.5 py-1.5 active:opacity-80">
      <Text className="font-jakarta-bold text-[13px] text-on-primary">{ad.cta_url.startsWith('tel:') ? t('ads.call') : t('ads.learnMore')}</Text>
    </Pressable>
  );

  if (variant === 'compact') {
    return (
      <View ref={ref} collapsable={false} className={`flex-row gap-3 rounded-2xl border border-line bg-surface p-2.5 ${className}`} accessibilityLabel={`${t('ads.sponsored')}: ${ad.title}`}>
        {image && <Image source={{ uri: image }} accessibilityIgnoresInvertColors className="h-[60px] w-[96px] rounded-xl bg-surface-3" resizeMode="cover" />}
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-start gap-1">
            <View className="flex-1">{sponsored}</View>
            {close}
          </View>
          <Pressable onPress={open} disabled={!ad.cta_url} accessibilityRole={ad.cta_url ? 'link' : undefined}>
            <Text className="font-jakarta-bold text-[14px] leading-[18px] text-ink" numberOfLines={2}>
              {ad.title}
            </Text>
            {ad.cta_label && ad.cta_url && (
              <Text className="mt-0.5 font-jakarta-semibold text-[12px] text-primary">{ad.cta_url.startsWith('tel:') ? t('ads.call') : t('ads.learnMore')} ›</Text>
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View ref={ref} collapsable={false} className={`overflow-hidden rounded-2xl border border-line bg-surface ${className}`} accessibilityLabel={`${t('ads.sponsored')}: ${ad.title}`}>
      {image && <Image source={{ uri: image }} accessibilityIgnoresInvertColors className="aspect-[2/1] w-full bg-surface-3" resizeMode="cover" />}
      <View className="gap-1.5 p-3.5">
        <View className="flex-row items-center gap-1">
          <View className="flex-1">{sponsored}</View>
          {close}
        </View>
        <Text className="font-jakarta-bold text-[15px] text-ink">{ad.title}</Text>
        {ad.body && <Text className="font-jakarta text-[13px] leading-[19px] text-ink-3">{ad.body}</Text>}
        {button}
      </View>
    </View>
  );
}

/**
 * Records one VIEW per ad per time the screen is shown, once at least half of the card has been
 * on screen for a second while the app is open.
 */
function useSeen(ad: Ad | null, placement: AdPlacement) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [focused, setFocused] = useState(false);
  const counted = useRef<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      counted.current = null; // coming back to the screen is a new view
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    if (!ad || !focused) return;
    let since: number | null = null;
    const id = setInterval(() => {
      if (counted.current === ad.id || AppState.currentState !== 'active' || !ref.current) return;
      ref.current.measureInWindow((_x, y, _w, h) => {
        const screen = Dimensions.get('window').height;
        const shown = h > 0 ? Math.max(0, Math.min(y + h, screen) - Math.max(y, 0)) / h : 0;
        if (shown < SEEN_SHARE) {
          since = null;
          return;
        }
        since ??= Date.now();
        if (Date.now() - since >= SEEN_MS && counted.current !== ad.id) {
          counted.current = ad.id;
          trackAd({ campaign_id: ad.id, type: 'VIEW', placement, toda_id: ad.toda_id });
        }
      });
    }, CHECK_MS);
    return () => clearInterval(id);
  }, [ad, focused, placement]);

  return ref;
}
