import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation } from '@tanstack/react-query';
import { ActivityIndicator, Alert, Pressable } from 'react-native';

import { safetyApi } from '../api';
import { useSharedT } from '../i18n';
import { authErrorMessage } from '../stores/authStore';
import { Text } from '../ui/Text';

/**
 * Phase 39.5: calls the other side of the ride through the iPasada number. The server rings this
 * phone first and then connects the call, so neither person sees the other's number. Shown only
 * when the server says calls are on (can_call).
 */
export function MaskedCallButton({ bookingId, name, className = '' }: { bookingId: string; name: string; className?: string }) {
  const tr = useSharedT();
  const call = useMutation({
    mutationFn: () => safetyApi.call(bookingId),
    onSuccess: (r) => Alert.alert(tr('call.title', { name }), r.message),
    onError: (e) => Alert.alert(tr('call.title', { name }), authErrorMessage(e)),
  });

  return (
    <Pressable
      onPress={() => !call.isPending && call.mutate()}
      disabled={call.isPending}
      accessibilityRole="button"
      accessibilityLabel={tr('call.a11y', { name })}
      className={`flex-row items-center gap-1.5 self-start rounded-full border border-line-strong px-3 py-1.5 active:opacity-70 ${className}`}
    >
      {call.isPending ? <ActivityIndicator size="small" /> : <Ionicons name="call-outline" size={15} color="#10B981" />}
      <Text className="font-jakarta-semibold text-[13px] text-ink">{tr('call.button')}</Text>
    </Pressable>
  );
}
