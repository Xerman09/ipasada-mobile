import { cssInterop } from 'nativewind';
import { StyleSheet, Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { create } from 'zustand';

import type { TextSize } from '../api';

/** Phase 27: how much bigger text is at each setting. The phone's own text size still applies on top. */
export const TEXT_SCALE: Record<TextSize, number> = { NORMAL: 1, LARGE: 1.15, XLARGE: 1.3 };

/** The text size chosen in the app (Settings → Text size). Each app syncs it from the account. */
export const useTextSizeStore = create<{ size: TextSize; setSize: (size: TextSize) => void }>((set) => ({
  size: 'NORMAL',
  setSize: (size) => set({ size }),
}));

/**
 * Every app screen uses this in place of React Native's Text, so the chosen text size reaches
 * them all. Only text with its own font size is scaled: nested text without one inherits the
 * already-scaled size from its parent.
 */
export function Text({ style, ...props }: TextProps) {
  const scale = useTextSizeStore((s) => TEXT_SCALE[s.size]);
  if (scale === 1) return <RNText style={style} {...props} />;

  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  const bigger: TextStyle = {
    ...(typeof flat.fontSize === 'number' ? { fontSize: Math.round(flat.fontSize * scale) } : {}),
    ...(typeof flat.lineHeight === 'number' ? { lineHeight: Math.round(flat.lineHeight * scale) } : {}),
  };

  return <RNText style={[flat, bigger]} {...props} />;
}

// Tailwind classes become the style prop before Text sees it, so the font size can be read.
cssInterop(Text, { className: 'style' });
