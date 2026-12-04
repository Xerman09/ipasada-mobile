import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';

import { safetyApi, type TripChatMessage } from '../api';
import { getConfig } from '../config';
import { useChannel } from '../services/useChannel';
import { authErrorMessage, useAuthStore } from '../stores/authStore';

const QUICK = {
  customer: ['I’m at the pickup point.', 'Please wait 2 minutes.', 'Where are you now?', 'I have bags.'],
  rider: ['I’m here at the pickup.', 'On my way, about 3 minutes.', 'Where exactly are you?', 'I can’t find you. Please wave.'],
} as const;

/**
 * Chat between a passenger and their driver during the ride (Phase 19), so neither needs the
 * other's phone number. Opens from the live trip; new messages arrive over Reverb, with polling
 * as a fallback. Light in the passenger app, dark in the rider app.
 */
export function TripChatSheet({ visible, bookingId, title, onClose }: { visible: boolean; bookingId: string; title: string; onClose: () => void }) {
  const app = getConfig().app;
  const dark = app === 'rider';
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const key = ['trip-chat', bookingId];
  const [text, setText] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const chat = useQuery({ queryKey: key, queryFn: () => safetyApi.messages(bookingId), enabled: visible, refetchInterval: visible ? 5000 : false });

  useChannel<{ booking_id: string }>(user ? (dark ? `driver.${user.id}` : `App.Models.User.${user.id}`) : null, 'TripMessageSent', (e) => {
    if (e.booking_id === bookingId && visible) queryClient.invalidateQueries({ queryKey: key });
  });

  const send = useMutation({
    mutationFn: (body: string) => safetyApi.sendMessage(bookingId, body),
    onSuccess: (m) => {
      setText('');
      queryClient.setQueryData<{ can_send: boolean; data: TripChatMessage[] }>(key, (old) => (old ? { ...old, data: [...old.data, m] } : old));
    },
  });

  const messages = chat.data?.data ?? [];
  useEffect(() => {
    if (visible) setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  }, [messages.length, visible]);

  const canSend = chat.data?.can_send ?? true;
  const go = (body: string) => body.trim() && !send.isPending && send.mutate(body.trim());

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView className={`flex-1 ${dark ? 'bg-brand-slate' : 'bg-brand-canvas'}`} edges={['top', 'bottom']}>
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View className={`flex-row items-center gap-3 border-b px-4 py-3 ${dark ? 'border-white/10 bg-brand-navy' : 'border-slate-200 bg-white'}`}>
            <View className="flex-1">
              <Text className={`font-jakarta-bold text-[17px] ${dark ? 'text-white' : 'text-brand-navy'}`}>{title}</Text>
              <Text className={`font-jakarta text-[12px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Phone numbers stay private.</Text>
            </View>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close chat" hitSlop={10} className="p-1 active:opacity-60">
              <Ionicons name="close" size={24} color={dark ? '#CBD5E1' : '#475569'} />
            </Pressable>
          </View>

          <ScrollView ref={scroll} className="flex-1" contentContainerClassName="gap-2 p-4">
            {chat.isLoading && <ActivityIndicator color="#F59E0B" />}
            {!chat.isLoading && messages.length === 0 && (
              <Text className={`py-6 text-center font-jakarta text-[14px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>No messages yet. Tap a quick reply or type one.</Text>
            )}
            {messages.map((m) => (
              <View key={m.id} className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 ${m.mine ? 'self-end bg-brand-amber' : dark ? 'self-start bg-white/10' : 'self-start bg-white'}`}>
                <Text className={`font-jakarta text-[15px] ${m.mine ? 'text-brand-navy' : dark ? 'text-white' : 'text-brand-navy'}`}>{m.body}</Text>
                <Text className={`mt-0.5 text-right font-jakarta text-[11px] ${m.mine ? 'text-brand-navy/70' : dark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {new Date(m.created_at).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}
                </Text>
              </View>
            ))}
          </ScrollView>

          {canSend ? (
            <View className={`gap-2 border-t p-3 ${dark ? 'border-white/10 bg-brand-navy' : 'border-slate-200 bg-white'}`}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
                {QUICK[app].map((q) => (
                  <Pressable key={q} onPress={() => go(q)} accessibilityRole="button" className={`rounded-full border px-3 py-1.5 active:opacity-70 ${dark ? 'border-white/20' : 'border-slate-300'}`}>
                    <Text className={`font-jakarta-medium text-[13px] ${dark ? 'text-white' : 'text-brand-navy'}`}>{q}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <View className="flex-row items-end gap-2">
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder="Message"
                  placeholderTextColor="#94A3B8"
                  maxLength={300}
                  multiline
                  accessibilityLabel="Message"
                  className={`max-h-28 flex-1 rounded-2xl px-4 py-2.5 font-jakarta text-[15px] ${dark ? 'bg-white/10 text-white' : 'bg-slate-100 text-brand-navy'}`}
                />
                <Pressable
                  onPress={() => go(text)}
                  disabled={!text.trim() || send.isPending}
                  accessibilityRole="button"
                  accessibilityLabel="Send"
                  className={`size-11 items-center justify-center rounded-full ${text.trim() ? 'bg-brand-amber' : dark ? 'bg-white/10' : 'bg-slate-200'}`}
                >
                  {send.isPending ? <ActivityIndicator color="#0F1E36" /> : <Ionicons name="send" size={18} color="#0F1E36" />}
                </Pressable>
              </View>
              {send.isError && <Text className="font-jakarta text-[13px] text-brand-crimson">{authErrorMessage(send.error)}</Text>}
            </View>
          ) : (
            <Text className={`p-4 text-center font-jakarta text-[13px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Chat for this ride has closed.</Text>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
