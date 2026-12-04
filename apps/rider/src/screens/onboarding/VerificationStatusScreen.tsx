import { authErrorMessage, ErrorBox, onboardingApi, PrimaryButton, TextLink, useAuthStore , Text } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';

/** The stage names used by the checklist, from the backend's verification_status. */
const STAGES: Record<string, { stage: string; title: string; body: string; tone: string }> = {
  DRAFT: { stage: 'DRAFT', title: 'Finish your application', body: 'Complete the 4 steps below, then send your application to your TODA.', tone: 'bg-slate-500' },
  REJECTED: { stage: 'NEEDS_CHANGES', title: 'Your application needs changes', body: 'Fix what was asked below, then send it again.', tone: 'bg-brand-crimson' },
  SUBMITTED: { stage: 'PENDING_VETTING', title: 'Waiting for your TODA president', body: 'Your TODA president is reviewing your application. This page updates on its own.', tone: 'bg-brand-amber' },
  ENDORSED_BY_TODA: { stage: 'TODA_ENDORSED', title: 'Endorsed by your TODA', body: 'An iPasada administrator gives the final approval. You can drive once approved.', tone: 'bg-brand-sky' },
  APPROVED: { stage: 'APPROVED_ACTIVE', title: 'You are approved', body: 'Opening your driver dashboard…', tone: 'bg-brand-emerald' },
};

const DOCUMENT_NAMES: Record<string, string> = {
  LTO_LICENSE: 'license',
  NBI_CLEARANCE: 'NBI clearance',
  MTOP_FRANCHISE: 'MTOP',
  VEHICLE_OR: 'OR',
  VEHICLE_CR: 'CR',
  TODA_ENDORSEMENT: 'TODA endorsement',
};

const STEPS: { gate: 'profile' | 'kyc' | 'documents' | 'vehicle'; label: string; detail: string; href: Href }[] = [
  { gate: 'profile', label: 'Profile', detail: 'Personal details, license and TODA', href: '/profile' },
  { gate: 'kyc', label: 'Selfie check', detail: 'A live selfie and a photo of your license', href: '/liveness' },
  { gate: 'documents', label: 'Documents', detail: 'License, NBI clearance, MTOP, OR and CR', href: '/documents' },
  { gate: 'vehicle', label: 'Tricycle', detail: 'Plate, MTOP and engine details', href: '/vehicle' },
];

/** Status hub for applying drivers: where the application stands and what is left to do. */
export function VerificationStatusScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const signOut = useAuthStore((s) => s.signOut);

  const progress = useQuery({
    queryKey: ['onboarding'],
    queryFn: onboardingApi.progress,
    // While the TODA or admin is reviewing, check now and then so approval shows up on its own.
    refetchInterval: (q) => (['SUBMITTED', 'ENDORSED_BY_TODA'].includes(q.state.data?.verification_status ?? '') ? 30_000 : false),
  });
  const submit = useMutation({
    mutationFn: onboardingApi.submit,
    onSuccess: (data) => queryClient.setQueryData(['onboarding'], data),
  });

  const status = progress.data?.verification_status ?? 'DRAFT';

  // Approved: refresh /auth/me so the app switches to the driver dashboard.
  useEffect(() => {
    if (status === 'APPROVED') queryClient.invalidateQueries({ queryKey: ['me'] });
  }, [status, queryClient]);

  if (progress.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-navy">
        <ActivityIndicator color="#F59E0B" />
      </View>
    );
  }

  const stage = STAGES[status] ?? STAGES.DRAFT;
  const editable = status === 'DRAFT' || status === 'REJECTED';
  const gates = progress.data?.gates;
  const allDone = !!gates && Object.values(gates).every(Boolean);

  return (
    <ScrollView
      className="flex-1 bg-brand-navy"
      contentContainerClassName="gap-4 p-5"
      refreshControl={<RefreshControl refreshing={progress.isRefetching} onRefresh={() => void progress.refetch()} tintColor="#F59E0B" />}
    >
      <View className="gap-2 rounded-2xl border border-white/10 bg-brand-slate p-4">
        <Text className={`self-start rounded-full px-2.5 py-0.5 text-xs font-semibold text-white ${stage.tone}`}>{stage.stage.replace('_', ' ')}</Text>
        <Text className="text-xl font-semibold text-white">{stage.title}</Text>
        <Text className="text-sm text-slate-300">{stage.body}</Text>
        {status === 'REJECTED' && progress.data?.rejection_reason && (
          <View className="mt-1 rounded-xl border border-brand-crimson/40 bg-brand-crimson/10 p-3">
            <Text className="text-xs font-semibold uppercase tracking-wide text-red-200">Reason</Text>
            <Text className="mt-1 text-sm text-red-100">{progress.data.rejection_reason}</Text>
          </View>
        )}
        {progress.data?.toda && (
          <Text className="text-sm text-slate-400">
            {progress.data.toda.name} · requested body number {progress.data.toda.requested_body_number}
          </Text>
        )}
      </View>

      <View className="overflow-hidden rounded-2xl border border-white/10 bg-brand-slate">
        {STEPS.map((step, i) => {
          const done = !!gates?.[step.gate];
          return (
            <Pressable
              key={step.gate}
              onPress={() => router.push(step.href)}
              disabled={!editable}
              accessibilityRole="button"
              accessibilityLabel={`Step ${i + 1}, ${step.label}, ${done ? 'done' : 'to do'}`}
              className={`flex-row items-center gap-3 px-4 py-4 active:bg-white/5 ${i > 0 ? 'border-t border-white/10' : ''}`}
            >
              <View className={`h-8 w-8 items-center justify-center rounded-full ${done ? 'bg-brand-emerald' : 'border-2 border-slate-500'}`}>
                <Text className={`text-sm font-bold ${done ? 'text-white' : 'text-slate-400'}`}>{done ? '✓' : i + 1}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-base font-medium text-white">{step.label}</Text>
                <Text className="text-sm text-slate-400">
                  {step.gate === 'documents' && !done && progress.data?.missing_documents.length
                    ? `Missing: ${progress.data.missing_documents.map((d) => DOCUMENT_NAMES[d] ?? d).join(', ')}`
                    : step.detail}
                </Text>
              </View>
              {editable && <Text className="text-lg text-slate-500">›</Text>}
            </Pressable>
          );
        })}
      </View>

      {editable && (
        <>
          <ErrorBox message={submit.error ? authErrorMessage(submit.error) : null} />
          <PrimaryButton
            label={status === 'REJECTED' ? 'Send application again' : 'Send application to my TODA'}
            busyLabel="Sending"
            onPress={() => submit.mutate()}
            disabled={!allDone}
            busy={submit.isPending}
          />
          {!allDone && <Text className="text-center text-sm text-slate-400">Finish all 4 steps to send your application.</Text>}
        </>
      )}

      <TextLink label="Sign out" onPress={signOut} />
    </ScrollView>
  );
}
