import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { contentApi, type PublishedLegalDocument } from '../api';
import { getConfig } from '../config';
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
  const dark = getConfig().app === 'rider';
  // Passenger app in dark mode: icons take the rider app's colors for dark backgrounds.
  const night = useTheme().isDark;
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

  const text = dark ? 'text-white' : 'text-ink';
  const muted = dark ? 'text-slate-300' : 'text-ink-3';
  const card = dark ? 'border-white/10 bg-brand-slate' : 'border-line-soft bg-surface';

  return (
    <Modal visible animationType="slide" onRequestClose={() => setReading(null)}>
      <View className={`flex-1 ${dark ? 'bg-brand-navy' : 'bg-canvas'}`} style={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }}>
        {reading ? (
          <>
            <Pressable onPress={() => setReading(null)} accessibilityRole="button" className="flex-row items-center gap-1 px-5 pb-3 active:opacity-60">
              <Ionicons name="chevron-back" size={20} color={dark || night ? '#FFFFFF' : '#0F1E36'} />
              <Text className={`font-jakarta-semibold text-[15px] ${text}`}>Back</Text>
            </Pressable>
            <ScrollView contentContainerClassName="px-5 pb-6">
              <LegalDocumentView doc={reading} dark={dark} />
            </ScrollView>
          </>
        ) : (
          <>
            <ScrollView contentContainerClassName="gap-4 px-5 pb-6">
              <View className="size-12 items-center justify-center rounded-2xl bg-brand-amber">
                <Ionicons name="document-text" size={24} color="#0F1E36" />
              </View>
              <Text accessibilityRole="header" className={`font-jakarta-extrabold text-[26px] tracking-[-0.6px] ${text}`}>
                We updated our {docs.length > 1 ? 'terms and privacy policy' : docs[0].title}
              </Text>
              <Text className={`font-jakarta text-[15px] leading-[22px] ${muted}`}>
                Please read what changed. To keep using iPasada, agree to the new {docs.length > 1 ? 'versions' : 'version'}.
              </Text>
              {docs.map((d) => (
                <View key={d.id} className={`gap-2 rounded-2xl border p-4 ${card}`}>
                  <Text className={`font-jakarta-bold text-base ${text}`}>
                    {d.title} · version {d.version}
                  </Text>
                  {!!d.change_summary && <Text className={`font-jakarta text-[14px] leading-5 ${muted}`}>{d.change_summary}</Text>}
                  <Pressable onPress={() => setReading(d)} accessibilityRole="button" className="self-start active:opacity-60">
                    <Text className="font-jakarta-semibold text-[14px] text-brand-sky dark:text-sky-400">Read the full {d.title}</Text>
                  </Pressable>
                </View>
              ))}
              {accept.isError && <Text className="font-jakarta text-[13px] text-brand-crimson dark:text-red-400">That didn’t go through. Check your connection and try again.</Text>}
            </ScrollView>
            <View className="gap-2 px-5">
              <Pressable
                onPress={() => accept.mutate(docs.map((d) => d.id))}
                disabled={accept.isPending}
                accessibilityRole="button"
                className="h-14 items-center justify-center rounded-2xl bg-brand-amber active:opacity-80"
              >
                {accept.isPending ? <ActivityIndicator color="#0F1E36" /> : <Text className="font-jakarta-bold text-base text-brand-navy">I agree</Text>}
              </Pressable>
              <Pressable onPress={() => signOut()} accessibilityRole="button" className="h-12 items-center justify-center active:opacity-60">
                <Text className={`font-jakarta-semibold text-[14px] ${muted}`}>I don’t agree · sign out</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}
