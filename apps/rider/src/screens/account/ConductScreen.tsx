import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, type ConductNotice, driverApi } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '@itrike/shared';

import { Badge, Empty, Page } from '../../components/account/RiderUI';

const CATEGORY: Record<ConductNotice['category'], string> = {
  SAFETY: 'Safety',
  RUDENESS: 'Rude or unprofessional',
  OVERCHARGING: 'Overcharging',
  ROUTE: 'Wrong or long route',
  NO_SHOW: 'Missed or abandoned pickup',
  OTHER: 'Other',
};

const when = (iso: string) => new Date(iso).toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/**
 * Account → Conduct notices (GET /driver/conduct): warnings and suspensions from iPasada or the
 * driver's TODA, with the reason. Opening the screen marks them as read.
 */
export function ConductScreen() {
  const queryClient = useQueryClient();
  const conduct = useQuery({ queryKey: ['conduct'], queryFn: driverApi.conduct });
  const ack = useMutation({
    mutationFn: (ids: string[]) => Promise.all(ids.map(driverApi.acknowledgeConduct)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['conduct'] }),
  });

  // Mark unread notices as seen once they are on screen.
  const unreadIds = (conduct.data?.notices ?? []).filter((n) => !n.acknowledged_at).map((n) => n.id).join(',');
  useEffect(() => {
    if (unreadIds) ack.mutate(unreadIds.split(','));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unreadIds]);

  if (conduct.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-slate">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }
  if (conduct.isError || !conduct.data) {
    return (
      <Page>
        <Empty icon="cloud-offline-outline" title="Couldn’t load your notices" body={authErrorMessage(conduct.error)} />
      </Page>
    );
  }

  const { notices, active_suspension: active } = conduct.data;

  return (
    <Page>
      {active && (
        <View className="gap-1 rounded-2xl p-4" style={{ backgroundColor: 'rgba(220,38,38,0.18)' }} accessibilityRole="alert">
          <Text className="font-jakarta-bold text-[16px] text-red-300">You are suspended</Text>
          <Text className="font-jakarta text-[14px] leading-5 text-slate-200">
            {active.suspended_until ? `Until ${when(active.suspended_until)}. ` : ''}It ends by itself. If you think it’s a mistake, contact your TODA or iPasada support.
          </Text>
        </View>
      )}

      {notices.length === 0 ? (
        <Empty icon="shield-checkmark-outline" title="No notices" body="Warnings or suspensions from iPasada or your TODA would show here. Keep it up!" />
      ) : (
        notices.map((n) => (
          <View key={n.id} className="gap-2 rounded-2xl border border-white/10 bg-brand-navy p-4">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-1 flex-row items-center gap-2">
                <Ionicons name={n.action === 'SUSPENSION' ? 'ban-outline' : 'warning-outline'} size={18} color={n.action === 'SUSPENSION' ? '#FCA5A5' : '#FCD34D'} />
                <Text className="flex-1 font-jakarta-bold text-[15px] text-white">{n.action === 'SUSPENSION' ? 'Suspension' : 'Warning'} · {CATEGORY[n.category]}</Text>
              </View>
              {n.active ? (
                <Badge label="In force" tone="crimson" />
              ) : n.lifted_at ? (
                <Badge label={n.action === 'SUSPENSION' ? 'Ended' : 'Withdrawn'} tone="neutral" />
              ) : null}
            </View>
            <Text className="font-jakarta text-[14px] leading-5 text-slate-200">{n.reason}</Text>
            <Text className="font-jakarta text-[12px] text-slate-500">
              {when(n.created_at)}
              {n.suspended_until ? ` · until ${when(n.suspended_until)}` : ''}
            </Text>
          </View>
        ))
      )}
    </Page>
  );
}
