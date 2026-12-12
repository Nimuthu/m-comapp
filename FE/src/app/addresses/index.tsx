import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/common/BackButton';
import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { AddressCard } from '@/features/addresses/components/AddressCard';
import { useAddressBook } from '@/features/addresses/hooks/useAddressBook';
import { getErrorMessage } from '@/services/api/client';
import { colors, spacing } from '@/theme';

const MAX_ADDRESSES = 10; // the server allows 10 saved addresses

// My addresses: the saved delivery addresses. The default one is picked first at checkout.
export default function AddressesScreen() {
  const router = useRouter();
  const { addresses, isLoading, error, busyId, reload, setPrimary, remove } = useAddressBook();
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [result, setResult] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const isFirstFocus = useRef(true);

  // Back from adding or editing an address: show the new list.
  useFocusEffect(
    useCallback(() => {
      if (isFirstFocus.current) {
        isFirstFocus.current = false;
        return;
      }
      setResult(null);
      void reload();
    }, [reload]),
  );

  async function run(change: () => Promise<string>) {
    setResult(null);
    try {
      setResult({ type: 'success', message: await change() });
    } catch (err) {
      setResult({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setConfirmingId(null);
    }
  }

  const isFull = addresses.length >= MAX_ADDRESSES;

  let emptyState;
  if (isLoading) {
    emptyState = <ActivityIndicator size="large" color={colors.primaryDark} style={styles.spinner} />;
  } else if (error) {
    emptyState = (
      <StateMessage
        icon="cloud-offline-outline"
        title="Couldn't load your addresses"
        message={error}
        actionLabel="Try again"
        onAction={() => void reload()}
      />
    );
  } else {
    emptyState = (
      <StateMessage
        icon="location-outline"
        title="No saved addresses"
        message="Save your home or work address to check out faster."
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <BackButton />
        <AppText variant="title" style={styles.headerTitle}>
          My addresses
        </AppText>
      </View>

      <FlatList
        data={addresses}
        keyExtractor={(address) => String(address.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={result ? <Notice type={result.type} message={result.message} /> : undefined}
        ListEmptyComponent={emptyState}
        renderItem={({ item }) => (
          <AddressCard
            address={item}
            isBusy={busyId === item.id}
            isConfirmingDelete={confirmingId === item.id}
            onEdit={() => router.push({ pathname: '/addresses/[id]', params: { id: String(item.id) } })}
            onMakeDefault={() => void run(() => setPrimary(item.id))}
            onAskDelete={() => setConfirmingId(item.id)}
            onCancelDelete={() => setConfirmingId(null)}
            onConfirmDelete={() => void run(() => remove(item.id))}
          />
        )}
        showsVerticalScrollIndicator={false}
      />

      {!isLoading && !error ? (
        <View style={styles.footer}>
          {isFull ? (
            <AppText variant="caption" center>
              You can save up to {MAX_ADDRESSES} addresses. Delete one to add another.
            </AppText>
          ) : null}
          <Button
            title="Add a new address"
            icon="add"
            onPress={() => router.push('/addresses/new')}
            disabled={isFull}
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
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  headerTitle: { fontSize: 26 },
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
