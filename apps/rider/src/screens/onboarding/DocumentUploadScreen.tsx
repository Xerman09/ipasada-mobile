import { authErrorMessage, type DocumentType, ErrorBox, Field, isFutureDate, onboardingApi, type PhotoSource, PrimaryButton } from '@itrike/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@itrike/shared';
import { msg, useTl } from '../../i18n';

const DOCUMENTS: { type: DocumentType; label: string; hint: string; expires: boolean; optional?: boolean }[] = [
  { type: 'LTO_LICENSE', label: msg('Driver’s license'), hint: msg('Front of your LTO professional license'), expires: true },
  { type: 'NBI_CLEARANCE', label: msg('NBI clearance'), hint: msg('Your current NBI clearance'), expires: true },
  { type: 'MTOP_FRANCHISE', label: msg('MTOP franchise'), hint: msg('Motorized Tricycle Operator’s Permit'), expires: true },
  { type: 'VEHICLE_OR', label: msg('Official Receipt (OR)'), hint: msg('LTO registration receipt of your tricycle'), expires: false },
  { type: 'VEHICLE_CR', label: msg('Certificate of Registration (CR)'), hint: msg('LTO CR of your tricycle'), expires: false },
  { type: 'TODA_ENDORSEMENT', label: msg('TODA endorsement letter'), hint: msg('Optional: your president can endorse you in the app instead'), expires: false, optional: true },
];

function DocumentRow({ doc, uploadedOn, onUploaded }: { doc: (typeof DOCUMENTS)[number]; uploadedOn?: string; onUploaded: () => void }) {
  const tl = useTl();
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<PhotoSource | null>(null);
  const [expiry, setExpiry] = useState('');
  const [pickError, setPickError] = useState<string | null>(null);

  const upload = useMutation({
    mutationFn: () => onboardingApi.uploadDocument(doc.type, photo!, doc.expires ? expiry : undefined),
    onSuccess: () => {
      setOpen(false);
      setPhoto(null);
      setExpiry('');
      onUploaded();
    },
  });

  const pick = async (source: 'camera' | 'library') => {
    setPickError(null);
    try {
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (!result.canceled) {
        const a = result.assets[0];
        setPhoto({ uri: a.uri, name: a.fileName ?? undefined, mimeType: a.mimeType ?? undefined, file: a.file });
      }
    } catch {
      setPickError('Could not open the camera. Choose a photo from your gallery instead.');
    }
  };

  const ready = !!photo && (!doc.expires || isFutureDate(expiry));

  return (
    <View className="gap-3 border-t border-ink/10 px-4 py-4 first:border-t-0">
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} className="flex-row items-center gap-3">
        <View className={`h-7 w-7 items-center justify-center rounded-full ${uploadedOn ? 'bg-brand-emerald' : 'border-2 border-line-strong'}`}>
          {uploadedOn && <Text className="text-xs font-bold text-white">✓</Text>}
        </View>
        <View className="flex-1">
          <Text className="text-base font-medium text-ink">
            {tl(doc.label)}
            {doc.optional ? tl(' (optional)') : ''}
          </Text>
          <Text className="text-sm text-muted">{uploadedOn ? tl('Uploaded {toLocaleDateString} · tap to replace', { toLocaleDateString: new Date(uploadedOn).toLocaleDateString() }) : tl(doc.hint)}</Text>
        </View>
        <Text className="text-lg text-faint">{open ? '⌄' : '›'}</Text>
      </Pressable>

      {open && (
        <View className="gap-3 pl-10">
          {photo ? (
            <Image source={{ uri: photo.uri }} className="h-40 w-full rounded-xl" resizeMode="contain" accessibilityLabel={tl('{label} photo', { label: tl(doc.label) })} />
          ) : (
            <View className="flex-row gap-3">
              <Pressable onPress={() => pick('camera')} accessibilityRole="button" className="flex-1 items-center rounded-xl border border-ink/20 py-3 active:opacity-70">
                <Text className="text-sm font-medium text-ink">{tl('Take photo')}</Text>
              </Pressable>
              <Pressable onPress={() => pick('library')} accessibilityRole="button" className="flex-1 items-center rounded-xl border border-ink/20 py-3 active:opacity-70">
                <Text className="text-sm font-medium text-ink">{tl('From gallery')}</Text>
              </Pressable>
            </View>
          )}
          {doc.expires && (
            <Field
              label={tl('Expiry date on the document')}
              value={expiry}
              onChangeText={setExpiry}
              placeholder="YYYY-MM-DD"
              maxLength={10}
              hint={expiry.length === 10 && !isFutureDate(expiry) ? tl('This document must still be valid.') : undefined}
            />
          )}
          <ErrorBox message={pickError ?? (upload.error ? authErrorMessage(upload.error) : null)} />
          <PrimaryButton label={tl('Upload')} busyLabel={tl('Uploading')} onPress={() => upload.mutate()} disabled={!ready} busy={upload.isPending} />
        </View>
      )}
    </View>
  );
}

/** Step 3: photos of the compliance documents, stored in the private vault. */
export function DocumentUploadScreen() {
  const tl = useTl();
  const queryClient = useQueryClient();
  const progress = useQuery({ queryKey: ['onboarding'], queryFn: onboardingApi.progress });

  if (progress.isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color="#F59E0B" />
      </View>
    );
  }

  const uploaded = new Map((progress.data?.documents ?? []).map((d) => [d.document_type, d.uploaded_at]));

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="gap-4 p-5">
      <Text className="text-sm text-ink-2">{tl('Clear photos of each document. They are stored encrypted. Only iPasada reviewers can open them; your TODA president sees which documents you sent and when they expire.')}</Text>
      <View className="overflow-hidden rounded-2xl border border-ink/10 bg-canvas">
        {DOCUMENTS.map((doc) => (
          <DocumentRow key={doc.type} doc={doc} uploadedOn={uploaded.get(doc.type)} onUploaded={() => queryClient.invalidateQueries({ queryKey: ['onboarding'] })} />
        ))}
      </View>
    </ScrollView>
  );
}
