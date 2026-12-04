import { View } from 'react-native';
import { Text } from '../ui/Text';

import type { LegalDocument } from './documents';

/**
 * A full legal document as readable sections. `dark` matches the navy Rider app; the passenger
 * app is light. The caller provides the scroll container.
 */
export function LegalDocumentView({ doc, dark = false }: { doc: LegalDocument; dark?: boolean }) {
  const heading = dark ? 'text-white' : 'text-brand-navy';
  const body = dark ? 'text-slate-300' : 'text-slate-700';
  const card = dark ? 'border-white/10 bg-brand-slate' : 'border-slate-100 bg-white';

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text accessibilityRole="header" className={`font-jakarta-extrabold text-[26px] tracking-[-0.6px] ${heading}`}>
          {doc.title}
        </Text>
        <Text className="font-jakarta-medium text-[13px] text-slate-400">
          Version {doc.version} · Effective {doc.effective}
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
                <View className="rounded-full bg-brand-amber" style={{ width: 6, height: 6, marginTop: 8 }} />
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
