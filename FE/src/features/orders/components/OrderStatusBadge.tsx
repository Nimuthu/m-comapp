import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, fonts, radius, spacing } from '@/theme';

import type { OrderStatus } from '../orders.types';

export const orderStatusLook = {
  PENDING: { label: 'Order placed', icon: 'time-outline', color: colors.warning, background: colors.warningSoft },
  PACKING: { label: 'Being packed', icon: 'cube-outline', color: colors.info, background: colors.infoSoft },
  DELIVERED: { label: 'Delivered', icon: 'checkmark-circle-outline', color: colors.success, background: colors.successSoft },
  CANCELLED: { label: 'Cancelled', icon: 'close-circle-outline', color: colors.danger, background: colors.dangerSoft },
} as const;

// Small coloured pill with the order's status, e.g. "Being packed".
export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const look = orderStatusLook[status] ?? orderStatusLook.PENDING;
  return (
    <View style={[styles.badge, { backgroundColor: look.background }]} accessibilityLabel={`Status: ${look.label}`}>
      <Ionicons name={look.icon} size={14} color={look.color} />
      <AppText style={[styles.text, { color: look.color }]}>{look.label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  text: { fontFamily: fonts.medium, fontSize: 12 },
});
