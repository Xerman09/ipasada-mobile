import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { useSharedT } from '../i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { contentApi, type PublishedLegalDocument } from '../api';
import { useAccent } from '../theme/accent';
import { useTheme } from '../theme/themeStore';
import { useAuthStore } from '../stores/authStore';
import { LegalDocumentView } from './LegalDocumentView';

/**
 * "We updated our Terms": when iPasada publishes a Terms or Privacy Policy version that asks for
 * acceptance again, signed-in users see what changed and must agree (or sign out) before going on.
 * Checked on launch and every 30 minutes. A failed check shows nothing, so it never locks anyone out.
 */
export function ReacceptGate() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const night = useTheme().isDark;
  const accent = useAccent();
  const tr = useSharedT();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [reading, setReading] = useState<PublishedLegalDocument | null>(null);

  const pending = useQuery({
    queryKey: ['consents', 'pending', user?.id],
    queryFn: contentApi.pendingConsents,
    enabled: !!user,
    refetchInterval: 30 * 60_000,
    staleTime: 5 * 60_000,
  });
  const accept = useMutation({
    mutationFn: (docs: ('terms' | 'privacy')[]) => contentApi.acceptConsents(docs),
    onSuccess: (left) => queryClient.setQueryData(['consents', 'pending', user?.id], left),
  });

  const docs = pending.data ?? [];
  if (!user || docs.length === 0) return null;

  const text = 'text-ink';
  const muted = 'text-ink-3';
  const card = 'border-line-soft bg-surface';

  return (
    <Modal visible animationType="slide" onRequestClose={() => setReading(null)}>
      <View className={`flex-1 bg-canvas`} style={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }}>
        {reading ? (
          <>
            <Pressable onPress={() => setReading(null)} accessibilityRole="button" className="flex-row items-center gap-1 px-5 pb-3 active:opacity-60">
              <Ionicons name="chevron-back" size={20} color={night ? '#FFFFFF' : '#0F1E36'} />
              <Text className={`font-jakarta-semibold text-[15px] ${text}`}>{tr('legal.back')}</Text>
            </Pressable>
            <ScrollView contentContainerClassName="px-5 pb-6">
              <LegalDocumentView doc={reading} />
            </ScrollView>
          </>
        ) : (
          <>
            <ScrollView contentContainerClassName="gap-4 px-5 pb-6">
              <View className={`size-12 items-center justify-center rounded-2xl ${accent.logo}`}>
                <Ionicons name="document-text" size={24} color={accent.buttonSpinner} />
              </View>
              <Text accessibilityRole="header" className={`font-jakarta-extrabold text-[26px] tracking-[-0.6px] ${text}`}>
                {docs.length > 1 ? tr('legal.updatedBoth') : tr('legal.updatedOne', { title: docs[0].title })}
              </Text>
              <Text className={`font-jakarta text-[15px] leading-[22px] ${muted}`}>
                {docs.length > 1 ? tr('legal.agreeNewMany') : tr('legal.agreeNewOne')}
              </Text>
              {docs.map((d) => (
                <View key={d.id} className={`gap-2 rounded-2xl border p-4 ${card}`}>
                  <Text className={`font-jakarta-bold text-base ${text}`}>
                    {tr('legal.docVersion', { title: d.title, v: d.version })}
                  </Text>
                  {!!d.change_summary && <Text className={`font-jakarta text-[14px] leading-5 ${muted}`}>{d.change_summary}</Text>}
                  <Pressable onPress={() => setReading(d)} accessibilityRole="button" className="self-start active:opacity-60">
                    <Text className={`font-jakarta-semibold text-[14px] ${accent.noteText}`}>{tr('consent.readFull', { title: d.title })}</Text>
                  </Pressable>
                </View>
              ))}
              {accept.isError && <Text className="font-jakarta text-[13px] text-brand-crimson dark:text-red-400">{tr('legal.failed')}</Text>}
            </ScrollView>
            <View className="gap-2 px-5">
              <Pressable
                onPress={() => accept.mutate(docs.map((d) => d.id))}
                disabled={accept.isPending}
                accessibilityRole="button"
                className={`h-14 items-center justify-center rounded-2xl ${accent.button} active:opacity-80`}
              >
                {accept.isPending ? <ActivityIndicator color={accent.buttonSpinner} /> : <Text className={`font-jakarta-bold text-base ${accent.buttonText}`}>{tr('legal.agree')}</Text>}
              </Pressable>
              <Pressable onPress={() => signOut()} accessibilityRole="button" className="h-12 items-center justify-center active:opacity-60">
                <Text className={`font-jakarta-semibold text-[14px] ${muted}`}>{tr('legal.disagree')}</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}
