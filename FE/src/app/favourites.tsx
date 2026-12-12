import { useRouter } from 'expo-router';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '@/components/common/BackButton';
import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { FavouriteRow } from '@/features/favourites/components/FavouriteRow';
import { useFavourites } from '@/features/favourites/hooks/useFavourites';
import { colors, spacing } from '@/theme';

// Favourites: products the user saved with the heart, newest first. Saved on this phone only.
export default function FavouritesScreen() {
  const router = useRouter();
  const { favourites, isLoaded } = useFavourites();

  const count = favourites.length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <BackButton />
        <View style={styles.headerText}>
          <AppText variant="title" style={styles.headerTitle}>
            Favourites
          </AppText>
          {count > 0 ? <AppText variant="caption">{count} saved on this phone</AppText> : null}
        </View>
      </View>

      <FlatList
        data={favourites}
        keyExtractor={(item) => String(item.productId)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <FavouriteRow
            product={item}
            onPress={() => router.push({ pathname: '/product/[id]', params: { id: String(item.productId) } })}
          />
        )}
        ListEmptyComponent={
          isLoaded ? (
            <StateMessage
              icon="heart-outline"
              title="No favourites yet"
              message="Tap the heart on a product to keep it here for later."
              actionLabel="Browse products"
              onAction={() => router.dismissTo('/')}
            />
          ) : (
            <ActivityIndicator size="large" color={colors.primaryDark} style={styles.spinner} />
          )
        }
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
  headerText: { flex: 1 },
  headerTitle: { fontSize: 26 },
  list: {
    flexGrow: 1,
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  spinner: { marginTop: spacing.xxl },
});
