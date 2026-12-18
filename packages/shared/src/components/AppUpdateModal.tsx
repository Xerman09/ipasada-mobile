import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { useSharedT } from '../i18n';

import type { AppName } from '../api';
import { useAppUpdateCheck } from '../hooks/useAppUpdateCheck';
import { isStaging } from '../config';
import { useAccent } from '../theme/accent';

/**
 * Task 9.7: the update popup. Mount it once at the root of the app. "Download update" opens
 * the APK from GitHub Releases in the browser; Android then offers to install it. Store builds
 * (Phase 41.5) open the app's Google Play or App Store page instead. A forced update hides
 * "Later", ignores the back button and covers the whole app until it is installed.
 */
export function AppUpdateModal({ app }: { app: AppName }) {
  const { visible, force, latest, url, channel, dismiss } = useAppUpdateCheck(app);
  const [openError, setOpenError] = useState(false);
  const accent = useAccent();
  const tr = useSharedT();

  // Staging builds have their own package name; a production APK would install beside them.
  if (!latest || !url || isStaging()) return null;
  const fromStore = channel !== 'apk';

  const download = async () => {
    setOpenError(false);
    try {
      await Linking.openURL(url);
    } catch {
      setOpenError(true);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      // Android back button: closes only an optional update.
      onRequestClose={force ? () => {} : dismiss}
    >
      <View className="flex-1 items-center justify-center bg-black/70 p-6">
        <View
          className="w-full max-w-sm gap-4 rounded-2xl bg-surface p-6"
          accessibilityViewIsModal
          accessibilityRole="alert"
          accessibilityLabel={force ? tr('update.required') : tr('update.available')}
        >
          <View className="gap-1">
            <Text className={`text-xs font-semibold uppercase tracking-wide ${accent.passenger ? accent.heading : 'text-amber-600 dark:text-amber-300'}`}>{force ? tr('update.required') : tr('update.available')}</Text>
            <Text className="text-xl font-bold text-ink">{tr('update.versionOut', { v: latest.version_name })}</Text>
            <Text className="text-sm text-ink-3">
              {force
                ? tr('update.forceBody')
                : tr('update.body')}
            </Text>
          </View>

          {!!latest.release_notes && (
            <ScrollView className="max-h-40 rounded-xl bg-surface-3 p-3">
              <Text className="mb-1 text-xs font-semibold text-muted">{tr('update.whatsNew')}</Text>
              <Text className="text-sm text-ink-2">{latest.release_notes}</Text>
            </ScrollView>
          )}

          <Text className="text-xs text-muted">
            {fromStore ? tr('update.storeHow') : tr('update.how')}
          </Text>
          {openError && <Text className="text-sm text-red-600 dark:text-red-300">{tr('update.openFailed')}</Text>}

          <View className="gap-2">
            <Pressable onPress={() => void download()} accessibilityRole="button" className={`items-center rounded-xl py-3.5 active:opacity-80 ${accent.passenger ? accent.button : 'bg-amber-500'}`}>
              <Text className={`text-base font-semibold ${accent.passenger ? accent.buttonText : 'text-ink'}`}>{channel === 'play' ? tr('update.openPlay') : channel === 'app_store' ? tr('update.openAppStore') : tr('update.download')}</Text>
            </Pressable>
            {!force && (
              <Pressable onPress={dismiss} accessibilityRole="button" className="items-center rounded-xl py-3 active:opacity-70">
                <Text className="text-sm font-semibold text-muted">{tr('update.later')}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
