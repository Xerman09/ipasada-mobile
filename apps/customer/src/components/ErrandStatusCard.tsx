import Ionicons from '@expo/vector-icons/Ionicons';
import { ERRAND_LABELS, type Errand } from '@itrike/shared';
import { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';
import { useTl } from '../i18n';
import { useLightMode } from '../services/lightMode';

const peso = (n: number) => `₱${n.toFixed(2)}`;

/** Phase 40.3: in light mode a photo loads only when tapped. */
function Photo({ url, label }: { url: string | null | undefined; label: string }) {
  const tl = useTl();
  const light = useLightMode();
  const [show, setShow] = useState(false);
  if (!url) return null;
  if (light && !show) {
    return (
      <Pressable onPress={() => setShow(true)} accessibilityRole="button" className="flex-1 gap-1">
        <View style={{ width: '100%', aspectRatio: 1.2, borderRadius: 12 }} className="items-center justify-center gap-1 bg-surface-3">
          <Ionicons name="image-outline" size={24} className="text-muted" />
          <Text className="text-center text-xs text-muted">{tl('Tap to load the photo')}</Text>
        </View>
        <Text className="text-xs text-muted">{label}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={() => void Linking.openURL(url)} accessibilityRole="imagebutton" accessibilityLabel={tl('{label}. Opens the full photo.', { label })} className="flex-1 gap-1">
      <Image source={{ uri: url }} style={{ width: '100%', aspectRatio: 1.2, borderRadius: 12 }} resizeMode="cover" />
      <Text className="text-xs text-muted">{label}</Text>
    </Pressable>
  );
}

/**
 * Phase 24: where a pabili or padala is, in place of the boarding PIN (nobody boards). Shows what
 * was asked, what the items cost once bought, what to pay at delivery, and the proof photos.
 */
export function ErrandStatusCard({ errand }: { errand: Errand }) {
  const tl = useTl();
  const pabili = errand.kind === 'PABILI';
  const step = errand.delivered_at
    ? 'Delivered'
    : errand.picked_up_at
      ? pabili
        ? 'Bought, on the way to you'
        : 'Picked up, on the way'
      : pabili
        ? 'Your driver will buy your items'
        : 'Your driver will pick up the parcel';

  return (
    <View className="gap-3 rounded-2xl border border-primary/30 bg-surface p-4" accessibilityLiveRegion="polite">
      <View className="flex-row items-center gap-3">
        <View className="size-9 items-center justify-center rounded-xl bg-gold-tint">
          <Ionicons name={pabili ? 'bag-handle-outline' : 'cube-outline'} size={18} className="text-gold-icon" />
        </View>
        <Text className="flex-1 font-jakarta-semibold text-[15px] text-ink">
          {ERRAND_LABELS[errand.kind]} · {step}
        </Text>
      </View>
      {errand.items && <Text className="text-sm text-ink-2">{errand.items}</Text>}
      {!pabili && errand.recipient_name && (
        <Text className="text-sm text-ink-3">{tl('For {recipient_name}{recipient_phone}', { recipient_name: errand.recipient_name, recipient_phone: errand.recipient_phone ? ` · ${errand.recipient_phone}` : '' })}</Text>
      )}
      {!pabili && errand.delivery_code && !errand.delivered_at && (
        <View className="gap-1 rounded-xl bg-surface-2 p-3">
          <Text className="text-sm text-ink-2">{tl('Delivery code')}</Text>
          <Text className="font-jakarta-semibold text-2xl tracking-[6px] text-ink" accessibilityLabel={tl('Delivery code {code}', { code: errand.delivery_code.split('').join(' ') })}>
            {errand.delivery_code}
          </Text>
          <Text className="text-xs text-muted">{tl('The receiver gets this by text and gives it to the driver. Share it with them if the text does not arrive.')}</Text>
        </View>
      )}
      {pabili && (
        <View className="gap-1 rounded-xl bg-surface-2 p-3">
          {errand.item_cost != null ? (
            <>
              <Text className="text-sm text-ink-2">{tl('Items cost {item_cost} (receipt in the photo)', { item_cost: peso(errand.item_cost) })}</Text>
              {errand.amount_due != null && (
                <Text className="font-jakarta-semibold text-[15px] text-ink">{tl('Pay {amount_due} in cash at delivery', { amount_due: peso(errand.amount_due) })}</Text>
              )}
            </>
          ) : (
            <Text className="text-sm text-ink-2">{tl('Budget up to {budget}. You pay the items back in cash with the fare.', { budget: peso(errand.budget ?? 0) })}</Text>
          )}
        </View>
      )}
      {(errand.pickup_photo_url || errand.delivery_photo_url) && (
        <View className="flex-row gap-3">
          <Photo url={errand.pickup_photo_url} label={pabili ? tl('Items and receipt') : tl('At pickup')} />
          <Photo url={errand.delivery_photo_url} label={tl('At delivery')} />
        </View>
      )}
    </View>
  );
}
