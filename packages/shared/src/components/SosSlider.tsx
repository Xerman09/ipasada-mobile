import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Animated, PanResponder, View } from 'react-native';
import { Text } from '../ui/Text';

const KNOB = 56;
const PAD = 4;

/** Haptics are unavailable on web and some devices; feedback is a nice-to-have, never a blocker. */
function buzz(kind: 'grab' | 'fire') {
  const p = kind === 'grab' ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium) : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  p.catch(() => {});
}

/**
 * Emergency SOS (Task 9.4): slide the knob all the way to send, so it is hard to press by
 * accident in a pocket. Screen readers get a "Send SOS" action instead of the drag.
 * Used on the passenger's and the driver's trip screens.
 */
export function SosSlider({
  onTrigger,
  busy,
  hint = 'Sends your location to the iPasada command center and texts your emergency contacts.',
}: {
  onTrigger: () => void;
  busy: boolean;
  /** What sending does, read out by screen readers. */
  hint?: string;
}) {
  const [x] = useState(() => new Animated.Value(0));
  const [width, setWidth] = useState(0);
  const travel = Math.max(0, width - KNOB - PAD * 2);

  // Dragging only moves the Animated value, so nothing re-renders (and rebuilds this) mid-drag.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !busy,
        onMoveShouldSetPanResponder: () => !busy,
        onPanResponderGrant: () => buzz('grab'),
        onPanResponderMove: (_, g) => x.setValue(Math.min(Math.max(0, g.dx), travel)),
        onPanResponderRelease: (_, g) => {
          if (travel > 0 && g.dx >= travel * 0.85) {
            buzz('fire');
            onTrigger();
          }
          Animated.spring(x, { toValue: 0, useNativeDriver: false, bounciness: 4 }).start();
        },
        onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(),
      }),
    [busy, onTrigger, travel, x],
  );

  const send = () => {
    if (busy) return;
    buzz('fire');
    onTrigger();
  };

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      className="h-16 justify-center overflow-hidden rounded-full bg-brand-crimson"
      accessible
      accessibilityRole="button"
      accessibilityLabel="Emergency SOS"
      accessibilityHint={hint}
      accessibilityActions={[{ name: 'activate', label: 'Send SOS' }]}
      onAccessibilityAction={(e) => e.nativeEvent.actionName === 'activate' && send()}
    >
      <Text className="text-center text-base font-semibold text-white" style={{ paddingLeft: KNOB }}>
        {busy ? 'Sending SOS…' : 'Slide to send SOS  ›››'}
      </Text>
      <Animated.View
        {...pan.panHandlers}
        style={{ position: 'absolute', left: PAD, width: KNOB, height: KNOB, borderRadius: KNOB / 2, transform: [{ translateX: x }], cursor: 'grab' } as object}
        className="items-center justify-center bg-white"
      >
        {busy ? <ActivityIndicator color="#DC2626" /> : <Text className="text-base font-bold text-brand-crimson">SOS</Text>}
      </Animated.View>
    </View>
  );
}
