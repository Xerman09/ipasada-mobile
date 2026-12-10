import { accountApi, authErrorMessage, normalizePhone, useTheme, Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';


import { TownHotlineSection } from '../components/TownHotlineRows';
import { useT } from '../i18n';

const MAX_CONTACTS = 3;

/**
 * Emergency contacts: the people texted a live tracking link when this passenger presses SOS.
 */
export function SafetyScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const t = useT();
  const contacts = useQuery({ queryKey: ['emergency-contacts'], queryFn: accountApi.emergencyContacts });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [error, setError] = useState<string | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['emergency-contacts'] });
  const add = useMutation({
    mutationFn: () => accountApi.addEmergencyContact(name.trim(), normalizePhone(phone), relationship.trim()),
    onSuccess: () => {
      setName('');
      setPhone('');
      setRelationship('');
      setError(null);
      refresh();
    },
    onError: (e) => setError(authErrorMessage(e)),
  });
  const remove = useMutation({ mutationFn: accountApi.removeEmergencyContact, onSuccess: refresh });

  const list = contacts.data ?? [];
  const full = list.length >= MAX_CONTACTS;

  return (
    <ScrollView className="flex-1 bg-canvas" contentContainerClassName="gap-4 p-4" keyboardShouldPersistTaps="handled">
      <View className="rounded-2xl border border-line bg-surface p-4">
        <Text className="text-base font-semibold text-ink">{t('account.contacts')}</Text>
        <Text className="mt-1 text-sm text-ink-3">{t('safety.about', { max: MAX_CONTACTS })}</Text>

        {contacts.isLoading ? (
          <ActivityIndicator className="mt-4 self-start" color={colors.primary} />
        ) : list.length === 0 ? (
          <Text className="mt-4 text-sm text-muted">{t('safety.none')}</Text>
        ) : (
          list.map((c) => (
            <View key={c.id} className="mt-3 flex-row items-center justify-between rounded-xl bg-surface-2 px-3 py-2.5">
              <View>
                <Text className="text-sm font-medium text-ink">
                  {c.contact_name}
                  {c.relationship ? <Text className="font-normal text-muted"> · {c.relationship}</Text> : null}
                </Text>
                <Text className="text-sm text-muted">{c.contact_phone}</Text>
              </View>
              <Pressable onPress={() => remove.mutate(c.id)} accessibilityRole="button" accessibilityLabel={t('safety.removeName', { name: c.contact_name })} hitSlop={8}>
                <Text className="text-sm font-medium text-brand-crimson dark:text-red-400">{t('safety.remove')}</Text>
              </Pressable>
            </View>
          ))
        )}
      </View>

      {!full && (
        <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
          <Text className="text-base font-semibold text-ink">{t('safety.add')}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('safety.name')}
            placeholderTextColor="#94A3B8"
            accessibilityLabel={t('safety.name')}
            className="rounded-xl border border-line-strong px-3 py-3 text-base text-ink"
          />
          <TextInput
            value={relationship}
            onChangeText={setRelationship}
            placeholder={t('safety.relationship')}
            placeholderTextColor="#94A3B8"
            accessibilityLabel={t('safety.relationship')}
            maxLength={50}
            className="rounded-xl border border-line-strong px-3 py-3 text-base text-ink"
          />
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder={t('safety.phone')}
            placeholderTextColor="#94A3B8"
            keyboardType="phone-pad"
            accessibilityLabel={t('safety.phone')}
            className="rounded-xl border border-line-strong px-3 py-3 text-base text-ink"
          />
          {error && <Text className="text-sm text-brand-crimson dark:text-red-400">{error}</Text>}
          <Pressable
            onPress={() => add.mutate()}
            disabled={!name.trim() || !phone.trim() || add.isPending}
            accessibilityRole="button"
            className={`items-center rounded-xl px-3 py-3 ${!name.trim() || !phone.trim() ? 'bg-line' : 'bg-primary active:scale-[0.98]'}`}
          >
            <Text className={`text-base font-semibold ${!name.trim() || !phone.trim() ? 'text-muted' : 'text-on-primary'}`}>{add.isPending ? t('common.saving') : t('safety.save')}</Text>
          </Pressable>
        </View>
      )}

      <TownHotlineSection />
    </ScrollView>
  );
}
