import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, driverApi , Text } from '@itrike/shared';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, View } from 'react-native';

import { Empty, Page, Section, shortDate } from '../../components/account/RiderUI';
import { useTl } from '../../i18n';

/** GET /driver/ratings: the average, a 5-to-1 star breakdown and passengers' latest comments (anonymous). */
export function RatingsScreen() {
  const tl = useTl();
  const ratings = useQuery({ queryKey: ['driver-ratings'], queryFn: driverApi.ratings });

  if (ratings.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }
  if (ratings.isError || !ratings.data) {
    return (
      <Page>
        <Empty icon="cloud-offline-outline" title={tl('Couldn’t load your ratings')} body={authErrorMessage(ratings.error)} />
      </Page>
    );
  }

  const { average, total, breakdown, recent } = ratings.data;
  if (total === 0) {
    return (
      <Page>
        <Empty icon="star-outline" title={tl('No ratings yet')} body={tl('Passengers can rate you after you drop them off. Be on time and drive safely.')} />
      </Page>
    );
  }

  return (
    <Page>
      <View className="flex-row items-center gap-5 rounded-2xl border border-ink/10 bg-surface p-5">
        <View className="items-center">
          <Text className="font-jakarta-extrabold text-[40px] text-ink">{average?.toFixed(2)}</Text>
          <Text className="font-jakarta text-[13px] text-muted">
            {total} rating{total === 1 ? '' : 's'}
          </Text>
        </View>
        <View className="flex-1 gap-1.5">
          {(['5', '4', '3', '2', '1'] as const).map((s) => {
            const n = breakdown[s];
            return (
              <View key={s} className="flex-row items-center gap-2">
                <Text className="w-4 font-jakarta-semibold text-[12px] text-ink-2">{s}</Text>
                <View className="h-2 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}>
                  <View className="h-2 rounded-full bg-brand-amber" style={{ width: `${total ? (n / total) * 100 : 0}%` }} />
                </View>
                <Text className="w-6 text-right font-jakarta text-[12px] text-muted">{n}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <Section title={tl('What passengers said')} footer={tl('Passengers stay anonymous. A low average or a 1-star rating may lead your TODA or iPasada to talk with you.')}>
        {recent.map((r, i) => (
          <View key={`${r.created_at}-${i}`} className={`gap-1 px-4 py-3 ${i === recent.length - 1 ? '' : 'border-b border-ink/10'}`}>
            <View className="flex-row items-center justify-between">
              <View className="flex-row gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Ionicons key={n} name={n <= r.rating ? 'star' : 'star-outline'} size={14} className={n <= r.rating ? 'text-amber-600 dark:text-brand-amber' : 'text-line-strong'} />
                ))}
              </View>
              <Text className="font-jakarta text-[12px] text-faint">{shortDate(r.created_at)}</Text>
            </View>
            <Text className={`font-jakarta text-[14px] leading-5 ${r.comment ? 'text-ink-2' : 'text-faint'}`}>{r.comment ?? tl('No comment.')}</Text>
          </View>
        ))}
      </Section>
    </Page>
  );
}
