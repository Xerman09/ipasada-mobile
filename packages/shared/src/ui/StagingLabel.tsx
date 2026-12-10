import { StyleSheet, View } from 'react-native';

import { isStaging } from '../config';
import { sharedT } from '../i18n';
import { Text } from './Text';

/**
 * A "STAGING" ribbon across the top-right corner of every screen in staging builds, so a test
 * build is never taken for the real app. Taps pass through it. Renders nothing in real builds.
 */
export function StagingLabel() {
  if (!isStaging()) return null;

  return (
    <View pointerEvents="none" style={styles.corner} accessibilityLabel={sharedT('staging.label')} accessible>
      <View style={styles.ribbon}>
        <Text style={styles.text}>STAGING</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  corner: { position: 'absolute', top: 0, right: 0, width: 64, height: 64, overflow: 'hidden', zIndex: 9999, elevation: 9999 },
  ribbon: {
    position: 'absolute',
    top: 12,
    right: -30,
    width: 110,
    paddingVertical: 2,
    backgroundColor: 'rgba(245, 158, 11, 0.9)',
    transform: [{ rotate: '45deg' }],
    alignItems: 'center',
  },
  text: { color: '#111827', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
});
