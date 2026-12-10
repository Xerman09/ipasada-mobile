import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, type ConductNotice, driverApi } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '@itrike/shared';

import { Badge, Empty, Page } from '../../components/account/RiderUI';
import { useTl } from '../../i18n';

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
  const tl = useTl();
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
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }
  if (conduct.isError || !conduct.data) {
    return (
      <Page>
        <Empty icon="cloud-offline-outline" title={tl('Couldn’t load your notices')} body={authErrorMessage(conduct.error)} />
      </Page>
    );
  }

  const { notices, active_suspension: active } = conduct.data;

  return (
    <Page>
      {active && (
        <View className="gap-1 rounded-2xl p-4" style={{ backgroundColor: 'rgba(220,38,38,0.18)' }} accessibilityRole="alert">
          <Text className="font-jakarta-bold text-[16px] text-red-600 dark:text-red-300">{tl('You are suspended')}</Text>
          <Text className="font-jakarta text-[14px] leading-5 text-ink-2">
            {active.suspended_until
              ? tl('Until {suspended_until}. It ends by itself. If you think it’s a mistake, contact your TODA or iPasada support.', { suspended_until: when(active.suspended_until) })
              : tl('It ends by itself. If you think it’s a mistake, contact your TODA or iPasada support.')}
          </Text>
        </View>
      )}

      {notices.length === 0 ? (
        <Empty icon="shield-checkmark-outline" title={tl('No notices')} body={tl('Warnings or suspensions from iPasada or your TODA would show here. Keep it up!')} />
      ) : (
        notices.map((n) => (
          <View key={n.id} className="gap-2 rounded-2xl border border-ink/10 bg-surface p-4">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-1 flex-row items-center gap-2">
                <Ionicons name={n.action === 'SUSPENSION' ? 'ban-outline' : 'warning-outline'} size={18} className={n.action === 'SUSPENSION' ? 'text-red-600 dark:text-red-300' : 'text-amber-600 dark:text-amber-300'} />
                <Text className="flex-1 font-jakarta-bold text-[15px] text-ink">{n.action === 'SUSPENSION' ? tl('Suspension') : tl('Warning')} · {CATEGORY[n.category]}</Text>
              </View>
              {n.active ? (
                <Badge label={tl('In force')} tone="crimson" />
              ) : n.lifted_at ? (
                <Badge label={n.action === 'SUSPENSION' ? tl('Ended') : tl('Withdrawn')} tone="neutral" />
              ) : null}
            </View>
            <Text className="font-jakarta text-[14px] leading-5 text-ink-2">{n.reason}</Text>
            <Text className="font-jakarta text-[12px] text-faint">
              {when(n.created_at)}
              {n.suspended_until ? tl(' · until {suspended_until}', { suspended_until: when(n.suspended_until) }) : ''}
            </Text>
          </View>
        ))
      )}
    </Page>
  );
}
