import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatPrice } from '@/utils/format';
import { toServerUrl } from '@/utils/imageUrl';

import type { CartItem } from '../cart.types';

type CartItemRowProps = {
  item: CartItem;
  isBusy: boolean;
  onChangeQuantity: (qty: number) => void;
  onRemove: () => void;
  onOpen: () => void;
};

// One product in the cart: photo, name, unit price, quantity stepper, line total and remove.
export function CartItemRow({ item, isBusy, onChangeQuantity, onRemove, onOpen }: CartItemRowProps) {
  const photo = item.images[0];
  const tooMany = item.qty > item.availableQty;

  return (
    <View style={[styles.card, tooMany && styles.cardWarning]}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open ${item.title}`} style={styles.imageBox}>
        {photo ? (
          <Image source={{ uri: toServerUrl(photo) }} style={styles.image} contentFit="contain" transition={150} />
        ) : (
          <Ionicons name="leaf-outline" size={28} color={colors.textMuted} />
        )}
      </Pressable>

      <View style={styles.details}>
        <View style={styles.topRow}>
          <Pressable onPress={onOpen} style={styles.titleBox} accessibilityRole="button">
            <AppText numberOfLines={2} style={styles.title}>
              {item.title}
            </AppText>
            <AppText variant="caption">{formatPrice(item.price)} each</AppText>
          </Pressable>
          <Pressable
            onPress={onRemove}
            disabled={isBusy}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.title} from cart`}
            style={styles.removeButton}
          >
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          </Pressable>
        </View>

        <View style={styles.bottomRow}>
          <QuantityStepper
            value={item.qty}
            max={Math.max(item.availableQty, 1)}
            onChange={onChangeQuantity}
            disabled={isBusy || item.availableQty === 0}
            label={`Quantity of ${item.title}`}
          />
          <AppText style={styles.lineTotal}>{formatPrice(item.price * item.qty)}</AppText>
        </View>

        {tooMany ? (
          <AppText variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
            {item.availableQty === 0
              ? 'Out of stock now. Remove it to check out.'
              : `Only ${item.availableQty} left. Lower the quantity to check out.`}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    padding: spacing.sm + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardWarning: { borderColor: colors.danger },
  imageBox: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  details: { flex: 1, gap: spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  titleBox: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.medium },
  removeButton: { padding: 2 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  lineTotal: { fontFamily: fonts.bold, fontSize: 15, color: colors.brand },
});
