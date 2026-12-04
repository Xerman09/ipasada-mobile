import { driverApi, type DriverLostItem } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '@itrike/shared';

import { Badge, Empty, Page, Row, Section, shortDate } from '../../components/account/RiderUI';
import { useT } from '../../i18n';

const TONE: Record<DriverLostItem['status'], 'amber' | 'emerald' | 'neutral'> = {
  REPORTED: 'amber',
  FOUND: 'emerald',
  RETURNED: 'emerald',
  NOT_FOUND: 'neutral',
};

/**
 * Lost and found for the driver: items passengers said they left in this tricycle, and the
 * driver's own "I found something" reports, with where each stands. Reporting goes through the
 * support form with the trip chosen, so the right passenger is told.
 */
export function LostItemsScreen() {
  const t = useT();
  const router = useRouter();
  const items = useQuery({ queryKey: ['driver-lost-items'], queryFn: driverApi.lostItems });
  const list = items.data ?? [];

  return (
    <Page>
      <Section>
        <Row
          icon="add-circle-outline"
          title={t('lost.found')}
          subtitle={t('lost.found.sub')}
          onPress={() => router.push({ pathname: '/me/support/new', params: { category: 'LOST_ITEM' } })}
          last
        />
      </Section>

      {items.isLoading ? (
        <ActivityIndicator color="#F59E0B" />
      ) : list.length === 0 ? (
        <Empty icon="briefcase-outline" title={t('lost.empty.title')} body={t('lost.empty.body')} />
      ) : (
        <Section footer={t('lost.footer')}>
          {list.map((item, i) => (
            <View key={item.id} className={`gap-1.5 px-4 py-3.5 ${i === list.length - 1 ? '' : 'border-b border-white/10'}`}>
              <View className="flex-row items-start gap-3">
                <Text className="flex-1 font-jakarta-semibold text-[15px] text-white" numberOfLines={3}>
                  {item.description}
                </Text>
                <Badge label={t(`lost.status.${item.status}`)} tone={TONE[item.status]} />
              </View>
              <Text className="font-jakarta text-[12px] text-slate-400">
                {item.reported_by_me ? t('lost.mine') : t('lost.passenger')}
                {item.ride?.date ? ` · ${t('lost.ride', { date: shortDate(item.ride.date) })}` : ` · ${shortDate(item.reported_at)}`}
              </Text>
              {item.note && <Text className="font-jakarta text-[14px] leading-5 text-slate-300">{item.note}</Text>}
            </View>
          ))}
        </Section>
      )}
    </Page>
  );
}
