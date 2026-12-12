import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { SummaryRow } from '@/components/ui/SummaryRow';
import { CartItemRow } from '@/features/cart/components/CartItemRow';
import { useCart } from '@/features/cart/hooks/useCart';
import { getErrorMessage } from '@/services/api/client';
import { colors, spacing } from '@/theme';
import { formatPrice } from '@/utils/format';

// Cart tab: change quantities, remove items, then go to checkout.
export default function CartScreen() {
  const router = useRouter();
  const { items, itemCount, subtotal, isLoading, isRefreshing, error, busyCartIds, refresh, setQuantity, removeItem } =
    useCart();
  const [actionError, setActionError] = useState('');

  // Stock can change while the user is elsewhere: get fresh numbers each time the tab opens.
  useFocusEffect(
    useCallback(() => {
      void refresh({ silent: true });
    }, [refresh]),
  );

  async function run(action: () => Promise<void>) {
    setActionError('');
    try {
      await action();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  const hasStockProblem = items.some((item) => item.qty > item.availableQty);
  const isEmpty = items.length === 0;

  let emptyState;
  if (isLoading) {
    emptyState = <ActivityIndicator size="large" color={colors.primaryDark} style={styles.spinner} />;
  } else if (error) {
    emptyState = (
      <StateMessage
        icon="cloud-offline-outline"
        title="Couldn't load your cart"
        message={error}
        actionLabel="Try again"
        onAction={() => void refresh()}
      />
    );
  } else {
    emptyState = (
      <StateMessage
        icon="bag-handle-outline"
        title="Your cart is empty"
        message="Add a tea or remedy you like and it will show up here."
        actionLabel="Start shopping"
        onAction={() => router.navigate('/')}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <AppText variant="title">My cart</AppText>
        {!isEmpty ? (
          <AppText variant="caption">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </AppText>
        ) : null}
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.cartId)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            {actionError ? <Notice type="error" message={actionError} /> : null}
            {error && !isEmpty ? <Notice type="error" message={`Showing your saved cart. ${error}`} /> : null}
          </>
        }
        ListEmptyComponent={emptyState}
        renderItem={({ item }) => (
          <CartItemRow
            item={item}
            isBusy={busyCartIds.includes(item.cartId)}
            onChangeQuantity={(qty) => void run(() => setQuantity(item.cartId, qty))}
            onRemove={() => void run(() => removeItem(item.cartId))}
            onOpen={() => router.push({ pathname: '/product/[id]', params: { id: String(item.productId) } })}
          />
        )}
        refreshing={isRefreshing}
        onRefresh={() => void refresh()}
        showsVerticalScrollIndicator={false}
      />

      {!isEmpty ? (
        <View style={styles.footer}>
          <SummaryRow label="Subtotal" value={formatPrice(subtotal)} emphasis />
          <AppText variant="caption">
            {hasStockProblem ? 'Fix the items marked in red to continue.' : 'Delivery fee is added at checkout.'}
          </AppText>
          <Button
            title="Proceed to checkout"
            icon="bag-check-outline"
            onPress={() => router.push('/checkout')}
            disabled={hasStockProblem || busyCartIds.length > 0}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  list: { flexGrow: 1, gap: spacing.sm + 2, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  spinner: { marginTop: spacing.xxl },
  footer: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
