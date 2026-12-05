import Ionicons from '@expo/vector-icons/Ionicons';
import { authErrorMessage, placesApi, type SavedPlace } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

import { AccountPage, ConfirmSheet, EmptyState, type IconName, Row, Section } from '../../components/account/AccountUI';

const coords = (p: SavedPlace) => `${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}`;

/**
 * Saved places from GET /passenger/places: one Home, one Work and up to 8 others.
 * Places are added on the Ride tab (drop a pin, then "Save place"), so "Add" goes there.
 */
export function SavedPlacesScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const places = useQuery({ queryKey: ['places'], queryFn: placesApi.list });
  const [removing, setRemoving] = useState<SavedPlace | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: (id: string) => placesApi.remove(id),
    onSuccess: () => {
      setRemoving(null);
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['places'] });
    },
    onError: (e) => {
      setRemoving(null);
      setError(authErrorMessage(e));
    },
  });

  const saved = places.data?.saved ?? [];
  const home = saved.find((p) => p.label === 'HOME');
  const work = saved.find((p) => p.label === 'WORK');
  const others = saved.filter((p) => p.label === 'OTHER');
  const toMap = () => router.navigate('/');

  if (places.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#F59E0B" size="large" />
      </View>
    );
  }
  if (places.isError) {
    return (
      <AccountPage>
        <EmptyState icon="cloud-offline-outline" title="Couldn’t load your places" body={authErrorMessage(places.error)} action={{ label: 'Try again', onPress: () => places.refetch() }} />
      </AccountPage>
    );
  }

  const removeButton = (p: SavedPlace) => (
    <Pressable onPress={() => setRemoving(p)} accessibilityRole="button" accessibilityLabel={`Remove ${p.name}`} hitSlop={10} className="p-1 active:opacity-60">
      <Ionicons name="trash-outline" size={18} className="text-faint" />
    </Pressable>
  );

  const slot = (label: string, icon: IconName, place: SavedPlace | undefined, last?: boolean) =>
    place ? (
      <Row icon={icon} title={label} subtitle={place.name !== label ? place.name : coords(place)} right={removeButton(place)} last={last} />
    ) : (
      <Row icon={icon} title={`Add ${label.toLowerCase()}`} subtitle="Drop a pin on the map, then tap “Save place”" onPress={toMap} last={last} />
    );

  return (
    <AccountPage>
      <Section>
        {slot('Home', 'home-outline', home)}
        {slot('Work', 'briefcase-outline', work, true)}
      </Section>

      <Section title="Other places" footer={`Up to 8. To add one, drop a pin on the map and tap “Save place”.`}>
        {others.length === 0 ? (
          <Row icon="add" title="Add a place" subtitle="School, market, a friend’s house" onPress={toMap} last />
        ) : (
          others.map((p, i) => <Row key={p.id} icon="bookmark-outline" title={p.name} subtitle={coords(p)} right={removeButton(p)} last={i === others.length - 1} />)
        )}
      </Section>

      {error && <Text className="px-1 font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{error}</Text>}

      <ConfirmSheet
        visible={!!removing}
        title={`Remove ${removing?.name ?? 'this place'}?`}
        body="It won’t show as a shortcut under “Where to?” any more."
        confirmLabel="Remove"
        destructive
        busy={remove.isPending}
        onConfirm={() => removing && remove.mutate(removing.id)}
        onCancel={() => setRemoving(null)}
      />
    </AccountPage>
  );
}
