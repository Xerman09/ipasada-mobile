import Ionicons from '@expo/vector-icons/Ionicons';
import { vars } from 'nativewind';
import { type ReactNode, useMemo } from 'react';
import { Image, Pressable, View } from 'react-native';

import { useSharedLocaleStore, useSharedT } from '../i18n';
import { roles } from '../theme/roles';
import { useTheme } from '../theme/themeStore';
import { Text } from '../ui/Text';
import { useSeasonArt } from './art';
import { accentColors, accentVars, seasonText } from './pick';
import { seasonRun, useSeason, useSeasonStore } from './store';

/**
 * Gives every screen inside it the season's accent, for classes such as border-accent. useTheme()
 * returns the same colors. The variables are always set: adding them later would remount the app.
 */
export function SeasonColors({ children }: { children: ReactNode }) {
  const season = useSeason();
  const { scheme } = useTheme();
  const style = useMemo(() => vars(accentVars(accentColors(season, scheme, roles[scheme]))), [season, scheme]);
  return (
    <View className="flex-1" style={style}>
      {children}
    </View>
  );
}

/** The greeting on the passenger's home screen. It can be closed until the next season. */
export function SeasonBanner({ className = '' }: { className?: string }) {
  const season = useSeason();
  const art = useSeasonArt();
  const closed = useSeasonStore((s) => s.closed);
  const close = useSeasonStore((s) => s.close);
  const locale = useSharedLocaleStore((s) => s.locale);
  const tr = useSharedT();
  if (!season || closed === seasonRun(season)) return null;
  const { greeting, message } = seasonText(season, locale);

  return (
    <View className={`flex-row items-stretch overflow-hidden rounded-2xl ${className}`} style={{ backgroundColor: season.banner_color }}>
      <View accessible accessibilityRole="summary" className="min-h-[72px] flex-1 justify-center py-3 pl-4 pr-2">
        <Text className="font-jakarta-bold text-[15px]" style={{ color: season.text_color }}>
          {greeting}
        </Text>
        {message && (
          <Text className="mt-0.5 font-jakarta text-[13px] leading-[18px]" style={{ color: season.text_color }}>
            {message}
          </Text>
        )}
      </View>
      {art && <Image source={art.banner} style={{ width: 96, height: 72, alignSelf: 'flex-end' }} accessibilityElementsHidden importantForAccessibility="no" />}
      <Pressable onPress={() => close(season)} accessibilityRole="button" accessibilityLabel={tr('season.close')} hitSlop={8} className="p-2 active:opacity-60">
        <Ionicons name="close" size={18} color={season.text_color} />
      </Pressable>
    </View>
  );
}

/** A small decoration at the right end of a header. Shows nothing outside a season. */
export function SeasonGarland({ top = 0 }: { top?: number }) {
  const art = useSeasonArt();
  if (!art) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top, right: 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={art.garland} style={{ width: 120, height: 26 }} />
    </View>
  );
}
