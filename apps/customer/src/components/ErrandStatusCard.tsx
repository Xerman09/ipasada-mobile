import Ionicons from '@expo/vector-icons/Ionicons';
import { ERRAND_LABELS, type Errand } from '@itrike/shared';
import { Image, Linking, Pressable, View } from 'react-native';
import { Text } from '@itrike/shared';

const peso = (n: number) => `₱${n.toFixed(2)}`;

function Photo({ url, label }: { url: string | null | undefined; label: string }) {
  if (!url) return null;
  return (
    <Pressable onPress={() => void Linking.openURL(url)} accessibilityRole="imagebutton" accessibilityLabel={`${label}. Opens the full photo.`} className="flex-1 gap-1">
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
        <Text className="text-sm text-ink-3">
          For {errand.recipient_name}
          {errand.recipient_phone ? ` · ${errand.recipient_phone}` : ''}
        </Text>
      )}
      {pabili && (
        <View className="gap-1 rounded-xl bg-surface-2 p-3">
          {errand.item_cost != null ? (
            <>
              <Text className="text-sm text-ink-2">Items cost {peso(errand.item_cost)} (receipt in the photo)</Text>
              {errand.amount_due != null && (
                <Text className="font-jakarta-semibold text-[15px] text-ink">Pay {peso(errand.amount_due)} in cash at delivery</Text>
              )}
            </>
          ) : (
            <Text className="text-sm text-ink-2">
              Budget up to {peso(errand.budget ?? 0)}. You pay the items back in cash with the fare.
            </Text>
          )}
        </View>
      )}
      {(errand.pickup_photo_url || errand.delivery_photo_url) && (
        <View className="flex-row gap-3">
          <Photo url={errand.pickup_photo_url} label={pabili ? 'Items and receipt' : 'At pickup'} />
          <Photo url={errand.delivery_photo_url} label="At delivery" />
        </View>
      )}
    </View>
  );
}
