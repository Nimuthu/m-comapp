import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatPrice } from '@/utils/format';

type OrderPlacedParams = {
  orderId: string;
  orderNumber: string;
  total: string;
  itemCount: string;
  address: string;
  status: string;
};

// Shown after checkout. Opened with router.replace, so "back" can't return to the finished checkout.
export default function OrderPlacedScreen() {
  const router = useRouter();
  const { orderId, orderNumber, total, itemCount, address, status } = useLocalSearchParams<OrderPlacedParams>();
  const amount = formatPrice(Number(total));
  const count = Number(itemCount);

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.badge}>
        <Ionicons name="checkmark" size={48} color={colors.white} />
      </View>
      <AppText variant="title" center accessibilityRole="header">
        Order placed!
      </AppText>
      <AppText variant="subtitle" center style={styles.subtitle}>
        Thank you for shopping with Hercey. Please keep {amount} ready to pay when your order arrives.
      </AppText>

      <View style={styles.card}>
        <Row label="Order number" value={orderNumber} />
        <Row label="Status" value={status ? status.charAt(0) + status.slice(1).toLowerCase() : 'Pending'} />
        <Row label="Items" value={String(count)} />
        <Row label="Payment" value="Cash on delivery" />
        <Row label="Deliver to" value={address} />
        <View style={styles.divider} />
        <Row label="Total to pay" value={amount} emphasis />
      </View>

      <Button title="Continue shopping" icon="leaf-outline" onPress={() => router.dismissTo('/')} style={styles.button} />
      {orderId ? (
        <Button
          title="View order"
          variant="outline"
          icon="receipt-outline"
          onPress={() => router.replace({ pathname: '/order/[id]', params: { id: orderId } })}
          style={styles.secondButton}
        />
      ) : null}
    </Screen>
  );
}

function Row({ label, value, emphasis = false }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <View style={styles.row}>
      <AppText variant="caption" style={styles.rowLabel}>
        {label}
      </AppText>
      <AppText style={[styles.rowValue, emphasis && styles.rowValueEmphasis]}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center', paddingVertical: spacing.xl },
  badge: {
    alignSelf: 'center',
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.success,
    marginBottom: spacing.lg,
  },
  subtitle: { marginTop: spacing.sm, marginBottom: spacing.lg },
  card: {
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.md },
  rowLabel: { fontSize: 14, paddingTop: 1 },
  rowValue: { flex: 1, textAlign: 'right', fontFamily: fonts.medium },
  rowValueEmphasis: { fontFamily: fonts.bold, fontSize: 18, color: colors.brand },
  divider: { height: 1, backgroundColor: colors.border },
  button: { marginTop: spacing.xl },
  secondButton: { marginTop: spacing.sm },
});
