import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatPrice } from '@/utils/format';
import { toServerUrl } from '@/utils/imageUrl';

import type { OrderSummary } from '../orders.types';

import { OrderStatusBadge } from './OrderStatusBadge';

type OrderCardProps = {
  order: OrderSummary;
  onPress: () => void;
};

// One row of "My orders": photo, order number, total, what was bought, date and status.
export function OrderCard({ order, onPress }: OrderCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.orderNumber}, ${formatPrice(order.total)}. Open details`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.imageBox}>
        {order.image ? (
          <Image source={{ uri: toServerUrl(order.image) }} style={styles.image} contentFit="contain" transition={150} />
        ) : (
          <Ionicons name="receipt-outline" size={26} color={colors.textMuted} />
        )}
      </View>

      <View style={styles.details}>
        <View style={styles.row}>
          <AppText style={styles.number}>{order.orderNumber}</AppText>
          <AppText style={styles.total}>{formatPrice(order.total)}</AppText>
        </View>
        <AppText numberOfLines={1} style={styles.summary}>
          {order.itemSummary}
        </AppText>
        <AppText variant="caption">
          {order.placedAt} · {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
        </AppText>
        <OrderStatusBadge status={order.status} />
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    padding: spacing.sm + 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.75 },
  imageBox: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  details: { flex: 1, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  number: { fontFamily: fonts.semiBold },
  summary: { fontSize: 14 },
  total: { flexShrink: 0, fontFamily: fonts.bold, color: colors.brand },
});
