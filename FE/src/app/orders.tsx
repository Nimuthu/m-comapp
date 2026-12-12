import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/common/BackButton';
import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { Notice } from '@/components/ui/Notice';
import { OrderCard } from '@/features/orders/components/OrderCard';
import { useOrders } from '@/features/orders/hooks/useOrders';
import { colors, spacing } from '@/theme';

// "My orders": every order the user has placed, newest first.
export default function OrdersScreen() {
  const router = useRouter();
  const { orders, isLoading, isRefreshing, error, refresh } = useOrders();
  const isFirstFocus = useRef(true);

  // Coming back from an order (maybe just cancelled) shows its new status.
  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false; // the hook already loads once on mount
        return;
      }
      void refresh({ silent: true });
    }, [refresh]),
  );

  let emptyState;
  if (isLoading) {
    emptyState = <ActivityIndicator size="large" color={colors.primaryDark} style={styles.spinner} />;
  } else if (error) {
    emptyState = (
      <StateMessage
        icon="cloud-offline-outline"
        title="Couldn't load your orders"
        message={error}
        actionLabel="Try again"
        onAction={() => void refresh()}
      />
    );
  } else {
    emptyState = (
      <StateMessage
        icon="receipt-outline"
        title="No orders yet"
        message="When you place an order, you can follow it here."
        actionLabel="Start shopping"
        onAction={() => router.dismissTo('/')}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <BackButton />
        <AppText variant="title" style={styles.headerTitle}>
          My orders
        </AppText>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(order) => String(order.orderId)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={error && orders.length > 0 ? <Notice type="error" message={error} /> : undefined}
        ListEmptyComponent={emptyState}
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            onPress={() => router.push({ pathname: '/order/[id]', params: { id: String(item.orderId) } })}
          />
        )}
        refreshing={isRefreshing}
        onRefresh={() => void refresh()}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerTitle: { fontSize: 26 },
  list: { flexGrow: 1, gap: spacing.sm + 2, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  spinner: { marginTop: spacing.xxl },
});
