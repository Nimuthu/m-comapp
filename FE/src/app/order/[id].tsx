import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/common/BackButton';
import { Screen } from '@/components/common/Screen';
import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { SummaryRow } from '@/components/ui/SummaryRow';
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge';
import { useOrder } from '@/features/orders/hooks/useOrder';
import type { OrderLine, OrderStatus } from '@/features/orders/orders.types';
import { getErrorMessage } from '@/services/api/client';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatPrice } from '@/utils/format';
import { toServerUrl } from '@/utils/imageUrl';

const STEPS = ['Placed', 'Packing', 'Delivered'] as const;
const STEP_OF: Record<OrderStatus, number> = { PENDING: 0, PACKING: 1, DELIVERED: 2, CANCELLED: -1 };

// One order: where it is, what was bought, where it goes and what it costs. Pending orders can be cancelled here.
export default function OrderDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { order, isLoading, error, reload, cancel, isCancelling } = useOrder(Number(id));
  const [isConfirming, setIsConfirming] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [justCancelled, setJustCancelled] = useState(false);

  async function onConfirmCancel() {
    setCancelError('');
    try {
      await cancel();
      setJustCancelled(true);
    } catch (err) {
      setCancelError(getErrorMessage(err));
      void reload(); // e.g. a seller started packing meanwhile: show the current state
    } finally {
      setIsConfirming(false);
    }
  }

  if (isLoading && !order) {
    return (
      <Screen>
        <BackButton style={styles.back} />
        <ActivityIndicator size="large" color={colors.primaryDark} style={styles.spinner} />
      </Screen>
    );
  }

  if (!order) {
    return (
      <Screen>
        <BackButton style={styles.back} />
        <StateMessage
          icon="cloud-offline-outline"
          title="Couldn't open this order"
          message={error}
          actionLabel="Try again"
          onAction={() => void reload()}
        />
      </Screen>
    );
  }

  const isCancelled = order.status === 'CANCELLED';
  const isCashOnDelivery = order.paymentMethod === 'Cash on delivery';

  return (
    <Screen>
      <View style={styles.header}>
        <BackButton />
        <AppText variant="title" style={styles.headerTitle} accessibilityRole="header">
          Order {order.orderNumber}
        </AppText>
      </View>

      {justCancelled ? <Notice type="success" message="Order cancelled. Its items are back in stock." /> : null}
      {cancelError ? <Notice type="error" message={cancelError} /> : null}

      <View style={styles.card}>
        <View style={styles.statusRow}>
          <OrderStatusBadge status={order.status} />
          <AppText variant="caption">Placed {order.placedAt}</AppText>
        </View>
        {isCancelled ? (
          <AppText variant="subtitle">This order was cancelled, so nothing will be delivered or charged.</AppText>
        ) : (
          <ProgressSteps current={STEP_OF[order.status]} />
        )}
      </View>

      <Section title={`Items (${order.itemCount})`}>
        <View style={[styles.card, styles.itemsCard]}>
          {order.items.map((line, index) => (
            <View key={line.orderItemId}>
              {index > 0 ? <View style={styles.itemDivider} /> : null}
              <ItemRow
                line={line}
                showStatus={!isCancelled && order.status !== 'PENDING'}
                onOpen={() => router.push({ pathname: '/product/[id]', params: { id: String(line.productId) } })}
              />
            </View>
          ))}
        </View>
      </Section>

      <Section title="Delivery">
        <View style={[styles.card, styles.infoRow]}>
          <Ionicons name="location-outline" size={20} color={colors.primaryDark} />
          <View style={styles.infoText}>
            <AppText>{order.address || 'No address saved with this order.'}</AppText>
            {order.deliveryType ? <AppText variant="caption">{order.deliveryType} delivery</AppText> : null}
          </View>
        </View>
      </Section>

      <Section title="Payment">
        <View style={[styles.card, styles.infoRow]}>
          <Ionicons name="cash-outline" size={20} color={colors.primaryDark} />
          <View style={styles.infoText}>
            <AppText>{order.paymentMethod}</AppText>
            {isCashOnDelivery && !isCancelled && order.status !== 'DELIVERED' ? (
              <AppText variant="caption">Pay {formatPrice(order.total)} when your order arrives.</AppText>
            ) : null}
          </View>
        </View>
      </Section>

      <Section title="Summary">
        <View style={[styles.card, styles.summary]}>
          <SummaryRow label="Subtotal" value={formatPrice(order.subtotal)} />
          <SummaryRow
            label={order.deliveryType ? `Delivery (${order.deliveryType})` : 'Delivery'}
            value={formatPrice(order.deliveryFee)}
          />
          <View style={styles.divider} />
          <SummaryRow label="Total" value={formatPrice(order.total)} emphasis />
        </View>
      </Section>

      {order.canCancel ? (
        isConfirming ? (
          <View style={styles.confirmBox} accessibilityLiveRegion="polite">
            <AppText variant="label">Cancel this order?</AppText>
            <AppText variant="subtitle">The items go back in stock. You can't undo this.</AppText>
            <View style={styles.confirmButtons}>
              <Button
                title="Keep order"
                variant="outline"
                onPress={() => setIsConfirming(false)}
                disabled={isCancelling}
                style={styles.confirmButton}
              />
              <Button
                title="Yes, cancel"
                variant="danger"
                onPress={() => void onConfirmCancel()}
                loading={isCancelling}
                style={styles.confirmButton}
              />
            </View>
          </View>
        ) : (
          <Button
            title="Cancel order"
            variant="outline"
            icon="close-circle-outline"
            onPress={() => setIsConfirming(true)}
            style={styles.cancelButton}
          />
        )
      ) : null}
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="label" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  );
}

// Placed -> Packing -> Delivered, with the steps reached so far filled in.
function ProgressSteps({ current }: { current: number }) {
  return (
    <View style={styles.steps} accessibilityLabel={`Progress: ${STEPS[current] ?? STEPS[0]}`}>
      {STEPS.map((step, index) => {
        const reached = index <= current;
        return (
          <View key={step} style={styles.step}>
            <View style={styles.stepTrack}>
              <View style={[styles.stepLine, index === 0 && styles.hidden, reached && styles.stepLineDone]} />
              <View style={[styles.stepDot, reached && styles.stepDotDone]}>
                {reached ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
              </View>
              <View
                style={[styles.stepLine, index === STEPS.length - 1 && styles.hidden, index < current && styles.stepLineDone]}
              />
            </View>
            <AppText variant="caption" style={[styles.stepLabel, reached && styles.stepLabelDone]}>
              {step}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

function ItemRow({ line, showStatus, onOpen }: { line: OrderLine; showStatus: boolean; onOpen: () => void }) {
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open ${line.title}`} style={styles.itemRow}>
      <View style={styles.itemImageBox}>
        {line.image ? (
          <Image source={{ uri: toServerUrl(line.image) }} style={styles.itemImage} contentFit="contain" transition={150} />
        ) : (
          <Ionicons name="leaf-outline" size={22} color={colors.textMuted} />
        )}
      </View>
      <View style={styles.itemText}>
        <AppText numberOfLines={2} style={styles.itemTitle}>
          {line.title}
        </AppText>
        <AppText variant="caption">
          {line.qty} × {formatPrice(line.price)}
          {showStatus ? ` · ${line.status.charAt(0)}${line.status.slice(1).toLowerCase()}` : ''}
        </AppText>
      </View>
      <AppText style={styles.itemTotal}>{formatPrice(line.lineTotal)}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { marginTop: spacing.md },
  spinner: { marginTop: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, marginBottom: spacing.md },
  headerTitle: { flex: 1, fontSize: 24 },
  card: {
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm },
  section: { gap: spacing.sm + 2, marginTop: spacing.lg },
  divider: { height: 1, backgroundColor: colors.border },
  itemsCard: { gap: 0 },
  itemDivider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm + 2 },
  steps: { flexDirection: 'row' },
  step: { flex: 1, alignItems: 'center', gap: spacing.xs },
  stepTrack: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  stepLine: { flex: 1, height: 3, backgroundColor: colors.border },
  stepLineDone: { backgroundColor: colors.primary },
  hidden: { opacity: 0 },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  stepDotDone: { borderColor: colors.primaryDark, backgroundColor: colors.primaryDark },
  stepLabel: { fontSize: 12 },
  stepLabelDone: { color: colors.brand, fontFamily: fonts.medium },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  itemImageBox: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  itemImage: { width: '100%', height: '100%' },
  itemText: { flex: 1, gap: 2 },
  itemTitle: { fontFamily: fonts.medium, fontSize: 15 },
  itemTotal: { fontFamily: fonts.semiBold, color: colors.brand },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start' },
  infoText: { flex: 1, gap: 2 },
  summary: { gap: spacing.sm },
  cancelButton: { marginTop: spacing.xl },
  confirmBox: {
    gap: spacing.sm,
    marginTop: spacing.xl,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerSoft,
  },
  confirmButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  confirmButton: { flex: 1, paddingHorizontal: spacing.sm },
});
