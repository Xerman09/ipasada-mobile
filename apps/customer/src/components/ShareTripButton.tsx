import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Share, View } from 'react-native';
import { Text } from '@itrike/shared';

/**
 * "Share live trip" (Task 9.4): copies the public live-view link (/track/{share_token}) so a
 * family member can follow the ride. On phones it also offers the system share sheet.
 */
export function ShareTripButton({ url, driverName, plate }: { url: string; driverName: string | null; plate: string | null }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(t);
  }, [copied]);

  const message = `I'm on an iPasada ride${driverName ? ` with ${driverName}` : ''}${plate ? ` (plate ${plate})` : ''}. Follow it live: ${url}`;

  return (
    <View className="flex-row gap-2">
      <Pressable
        onPress={async () => setCopied(await Clipboard.setStringAsync(url))}
        accessibilityRole="button"
        accessibilityLabel={copied ? 'Live trip link copied' : 'Share live trip: copy the link'}
        className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-brand-sky bg-brand-sky/10 px-3 py-3 active:opacity-80"
      >
        <Text className="text-base font-semibold text-brand-sky dark:text-sky-400" accessibilityLiveRegion="polite">
          {copied ? '✓ Link copied' : 'Share live trip'}
        </Text>
      </Pressable>
      {Platform.OS !== 'web' && (
        <Pressable
          onPress={() => Share.share({ message })}
          accessibilityRole="button"
          accessibilityLabel="Send the live trip link"
          className="items-center justify-center rounded-xl border border-line-strong px-4 active:opacity-80"
        >
          <Text className="text-base font-semibold text-ink">Send…</Text>
        </Pressable>
      )}
    </View>
  );
}
