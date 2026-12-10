import Ionicons from '@expo/vector-icons/Ionicons';
import { accountApi, authErrorMessage, normalizePhone , Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { Page, Pill, Section } from '../../components/account/RiderUI';
import { TownHotlineSection } from '../../components/TownHotlineRows';
import { useTl } from '../../i18n';

const MAX_CONTACTS = 3;

const input = 'rounded-xl border border-ink/15 px-4 py-3 font-jakarta text-base text-ink';

/** GET/POST/DELETE /me/emergency-contacts: the people texted a live trip link when the driver slides SOS. */
export function EmergencyContactsScreen() {
  const tl = useTl();
  const queryClient = useQueryClient();
  const contacts = useQuery({ queryKey: ['emergency-contacts'], queryFn: accountApi.emergencyContacts });
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['emergency-contacts'] });
  const add = useMutation({
    mutationFn: () => accountApi.addEmergencyContact(name.trim(), normalizePhone(phone), relationship.trim()),
    onSuccess: () => {
      setName('');
      setRelationship('');
      setPhone('');
      setError(null);
      refresh();
    },
    onError: (e) => setError(authErrorMessage(e)),
  });
  const remove = useMutation({ mutationFn: accountApi.removeEmergencyContact, onSuccess: refresh, onError: (e) => setError(authErrorMessage(e)) });

  const list = contacts.data ?? [];

  return (
    <Page>
      <Section title={tl('Your emergency contacts')} footer={tl('If you slide SOS during a trip, iPasada texts these people a live link to the trip. Add up to {MAX_CONTACTS}.', { MAX_CONTACTS })}>
        {contacts.isLoading ? (
          <View className="items-start p-4">
            <ActivityIndicator color="#F59E0B" />
          </View>
        ) : list.length === 0 ? (
          <Text className="p-4 font-jakarta text-[14px] text-muted">{tl('No contacts yet. Add someone who can help if something happens on the road.')}</Text>
        ) : (
          list.map((c, i) => (
            <View key={c.id} className={`flex-row items-center gap-3 px-4 py-3 ${i === list.length - 1 ? '' : 'border-b border-ink/10'}`}>
              <View className="flex-1">
                <Text className="font-jakarta-semibold text-[15px] text-ink">
                  {c.contact_name}
                  {c.relationship ? <Text className="font-jakarta text-muted"> · {c.relationship}</Text> : null}
                </Text>
                <Text className="font-jakarta text-[13px] text-muted">{c.contact_phone}</Text>
              </View>
              <Pressable onPress={() => remove.mutate(c.id)} accessibilityRole="button" accessibilityLabel={tl('Remove {contact_name}', { contact_name: c.contact_name })} hitSlop={10} className="p-1 active:opacity-60">
                <Ionicons name="trash-outline" size={18} className="text-muted" />
              </Pressable>
            </View>
          ))
        )}
      </Section>

      {list.length < MAX_CONTACTS && (
        <Section title={tl('Add a contact')}>
          <View className="gap-3 p-4">
            <TextInput value={name} onChangeText={setName} placeholder={tl('Name, e.g. Maria Dela Cruz')} placeholderTextColor="#64748B" accessibilityLabel={tl('Contact name')} className={input} />
            <TextInput
              value={relationship}
              onChangeText={setRelationship}
              placeholder={tl('Relationship (optional), e.g. Wife')}
              placeholderTextColor="#64748B"
              accessibilityLabel={tl('Relationship')}
              maxLength={50}
              className={input}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder={tl('Mobile number, e.g. 0917 123 4567')}
              placeholderTextColor="#64748B"
              keyboardType="phone-pad"
              accessibilityLabel={tl('Contact mobile number')}
              className={input}
            />
            {error && <Text className="font-jakarta text-[14px] text-red-600 dark:text-red-300">{error}</Text>}
            <Pill label={add.isPending ? tl('Saving…') : tl('Save contact')} onPress={() => add.mutate()} disabled={!name.trim() || !phone.trim() || add.isPending} />
          </View>
        </Section>
      )}
      <TownHotlineSection />
    </Page>
  );
}
