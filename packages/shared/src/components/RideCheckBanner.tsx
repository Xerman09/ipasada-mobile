import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from '../ui/Text';

import { type RideCheck, safetyApi } from '../api';
import { getConfig } from '../config';
import { useTheme } from '../theme/themeStore';
import { authErrorMessage } from '../stores/authStore';

/**
 * "Is everything OK?" (Phase 19), shown on the live trip when the tricycle stopped for a while
 * or left the usual route. OK closes it for this person; Help raises an SOS at once (the SOS team
 * and the person's emergency contacts are alerted). Light in the passenger app, dark in the rider app.
 */
export function RideCheckBanner({ check, refreshKey }: { check: RideCheck; refreshKey: readonly unknown[] }) {
  const dark = getConfig().app === 'rider';
  // Passenger app in dark mode: icons take the rider app's colors for dark backgrounds.
  const night = useTheme().isDark;
  const queryClient = useQueryClient();
  const [done, setDone] = useState<string | null>(null);
  const answer = useMutation({
    mutationFn: (a: 'OK' | 'HELP') => safetyApi.answerRideCheck(check.id, a),
    onSuccess: (r) => {
      setDone(r.message);
      queryClient.invalidateQueries({ queryKey: refreshKey });
    },
  });

  if (done) {
    return (
      <View className={`flex-row items-center gap-2 rounded-2xl p-3.5 ${dark ? 'bg-white/10' : 'bg-emerald-50 dark:bg-emerald-400/10'}`} accessibilityLiveRegion="polite">
        <Ionicons name="checkmark-circle" size={18} color={dark || night ? '#6EE7B7' : '#047857'} />
        <Text className={`flex-1 font-jakarta text-[14px] ${dark ? 'text-white' : 'text-emerald-900 dark:text-emerald-300'}`}>{done}</Text>
      </View>
    );
  }

  return (
    <View
      className="gap-3 rounded-2xl p-4"
      style={{ backgroundColor: dark ? 'rgba(245,158,11,0.18)' : '#FEF3C7' }}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
    >
      <View className="flex-row items-start gap-3">
        <Ionicons name="shield-checkmark" size={22} color={dark || night ? '#FCD34D' : '#B45309'} />
        <View className="flex-1">
          <Text className={`font-jakarta-bold text-[16px] ${dark ? 'text-white' : 'text-ink'}`}>Is everything OK?</Text>
          <Text className={`mt-0.5 font-jakarta text-[14px] leading-5 ${dark ? 'text-slate-200' : 'text-ink-2'}`}>{check.message}</Text>
        </View>
      </View>
      <View className="flex-row gap-2">
        <Pressable
          onPress={() => answer.mutate('OK')}
          disabled={answer.isPending}
          accessibilityRole="button"
          className="h-12 flex-1 items-center justify-center rounded-full bg-brand-emerald active:opacity-80"
        >
          {answer.isPending && answer.variables === 'OK' ? <ActivityIndicator color="#FFFFFF" /> : <Text className="font-jakarta-bold text-[15px] text-white">I’m OK</Text>}
        </Pressable>
        <Pressable
          onPress={() => answer.mutate('HELP')}
          disabled={answer.isPending}
          accessibilityRole="button"
          accessibilityHint="Alerts the SOS team and your emergency contacts"
          className="h-12 flex-1 items-center justify-center rounded-full bg-brand-crimson active:opacity-80"
        >
          {answer.isPending && answer.variables === 'HELP' ? <ActivityIndicator color="#FFFFFF" /> : <Text className="font-jakarta-bold text-[15px] text-white">I need help</Text>}
        </Pressable>
      </View>
      {answer.isError && <Text className="font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{authErrorMessage(answer.error)}</Text>}
    </View>
  );
}
