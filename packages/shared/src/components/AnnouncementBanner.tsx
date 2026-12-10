import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Text';
import { useSharedT } from '../i18n';

import { type Announcement, announcementApi } from '../api';
import { useTheme } from '../theme/themeStore';

/**
 * The newest announcement from iPasada or the TODA, as a dismissible banner. Tap to read the
 * whole message. Follows light and dark mode. Shows nothing when there is
 * nothing to say (or the request fails), so it never blocks the screen it sits on.
 */
export function AnnouncementBanner({ className = '' }: { className?: string }) {
  const night = useTheme().isDark;
  const tr = useSharedT();
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ['announcements'], queryFn: announcementApi.list, refetchInterval: 5 * 60_000, staleTime: 60_000 });
  const [open, setOpen] = useState(false);

  const dismiss = useMutation({
    mutationFn: (id: string) => announcementApi.dismiss(id),
    // Hide it at once; a failed request just lets it come back on the next refresh.
    onMutate: (id) => {
      queryClient.setQueryData<Announcement[]>(['announcements'], (old) => (old ?? []).filter((a) => a.id !== id));
      setOpen(false);
    },
  });

  const top = list.data?.[0];
  if (!top) return null;
  const promo = top.kind === 'PROMO';
  const more = (list.data?.length ?? 1) - 1;

  return (
    <View
      className={`flex-row items-start gap-3 rounded-2xl p-3.5 ${className}`}
      style={{ backgroundColor: night ? (promo ? 'rgba(2,132,199,0.2)' : 'rgba(245,158,11,0.15)') : promo ? '#E0F2FE' : '#FEF3C7' }}
      accessibilityRole="summary"
    >
      <Ionicons name={promo ? 'pricetag' : 'megaphone'} size={18} color={night ? (promo ? '#7DD3FC' : '#FCD34D') : promo ? '#0369A1' : '#B45309'} style={{ marginTop: 1 }} />
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={`${top.title}. ${open ? tr('ann.showLess') : tr('ann.readMore')}`} className="flex-1">
        <Text className={`font-jakarta-bold text-[14px] text-ink`}>{top.title}</Text>
        <Text className={`mt-0.5 font-jakarta text-[13px] leading-[19px] text-ink-2`} numberOfLines={open ? undefined : 2}>
          {top.body}
        </Text>
        {more > 0 && <Text className={`mt-1 font-jakarta-semibold text-[12px] text-muted`}>{tr('ann.more', { n: more })}</Text>}
      </Pressable>
      <Pressable onPress={() => dismiss.mutate(top.id)} accessibilityRole="button" accessibilityLabel={tr('ann.dismiss')} hitSlop={10} className="p-0.5 active:opacity-60">
        <Ionicons name="close" size={18} color={night ? '#94A3B8' : '#64748B'} />
      </Pressable>
    </View>
  );
}
