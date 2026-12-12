import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/common/BackButton';
import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { AddressForm } from '@/features/addresses/components/AddressForm';
import { addressService } from '@/features/addresses/services/addressService';
import { spacing } from '@/theme';

// Add an address to the address book.
export default function NewAddressScreen() {
  const router = useRouter();

  return (
    <Screen>
      <View style={styles.header}>
        <BackButton />
        <AppText variant="title" style={styles.headerTitle} accessibilityRole="header">
          New address
        </AppText>
      </View>
      <AddressForm
        submitLabel="Save address"
        onSubmit={async (input) => {
          await addressService.add(input);
          router.back(); // the address book reloads when it is shown again
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, marginBottom: spacing.lg },
  headerTitle: { flex: 1, fontSize: 26 },
});
