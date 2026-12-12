import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/common/BackButton';
import { Screen } from '@/components/common/Screen';
import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { AddressForm } from '@/features/addresses/components/AddressForm';
import { useAddressBook } from '@/features/addresses/hooks/useAddressBook';
import { addressService } from '@/features/addresses/services/addressService';
import { colors, spacing } from '@/theme';

// Edit one saved address.
export default function EditAddressScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addresses, isLoading, error, reload } = useAddressBook();
  const address = addresses.find((item) => item.id === Number(id));

  let content;
  if (isLoading) {
    content = <ActivityIndicator size="large" color={colors.primaryDark} style={styles.spinner} />;
  } else if (!address) {
    content = (
      <StateMessage
        icon="location-outline"
        title="Couldn't open this address"
        message={error || 'It may have been deleted.'}
        actionLabel="Try again"
        onAction={() => void reload()}
      />
    );
  } else {
    content = (
      <AddressForm
        key={address.id}
        initial={address}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await addressService.update(address.id, input);
          router.back();
        }}
      />
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <BackButton />
        <AppText variant="title" style={styles.headerTitle} accessibilityRole="header">
          Edit address
        </AppText>
      </View>
      {content}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, marginBottom: spacing.lg },
  headerTitle: { flex: 1, fontSize: 26 },
  spinner: { marginTop: spacing.xxl },
});
