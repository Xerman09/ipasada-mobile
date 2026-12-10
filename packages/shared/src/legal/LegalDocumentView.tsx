import { View } from 'react-native';
import { Text } from '../ui/Text';
import { useSharedT } from '../i18n';

import type { LegalDocument } from './documents';
import { useAccent } from '../theme/accent';

/**
 * A full legal document as readable sections, in the theme's colors. The caller provides the
 * scroll container.
 */
export function LegalDocumentView({ doc }: { doc: LegalDocument }) {
  const accent = useAccent();
  const tr = useSharedT();
  const heading = 'text-ink';
  const body = 'text-ink-2';
  const card = 'border-line-soft bg-surface';

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text accessibilityRole="header" className={`font-jakarta-extrabold text-[26px] tracking-[-0.6px] ${heading}`}>
          {doc.title}
        </Text>
        <Text className="font-jakarta-medium text-[13px] text-muted">
          {tr('legal.versionLine', { v: doc.version, d: doc.effective })}
        </Text>
      </View>
      <Text className={`font-jakarta text-[15px] leading-[22px] ${body}`}>{doc.intro}</Text>
      {doc.sections.map((s) => (
        <View key={s.heading} className={`gap-2.5 rounded-2xl border p-4 ${card}`}>
          <Text accessibilityRole="header" className={`font-jakarta-bold text-base ${heading}`}>
            {s.heading}
          </Text>
          {s.body.map((p) =>
            p.startsWith('• ') ? (
              <View key={p} className="flex-row gap-2.5">
                <View className={`rounded-full ${accent.dot}`} style={{ width: 6, height: 6, marginTop: 8 }} />
                <Text className={`flex-1 font-jakarta text-[15px] leading-[22px] ${body}`}>{p.slice(2)}</Text>
              </View>
            ) : (
              <Text key={p} className={`font-jakarta text-[15px] leading-[22px] ${body}`}>
                {p}
              </Text>
            ),
          )}
        </View>
      ))}
    </View>
  );
}
