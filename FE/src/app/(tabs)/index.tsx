import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Screen } from '@/components/common/Screen';
import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { SearchBar } from '@/components/ui/SearchBar';
import { images } from '@/constants/images';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { CategoryChips } from '@/features/categories/components/CategoryChips';
import { useCategories } from '@/features/categories/hooks/useCategories';
import { ProductCard } from '@/features/products/components/ProductCard';
import { useProducts } from '@/features/products/hooks/useProducts';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { colors, spacing } from '@/theme';

const CARD_GAP = spacing.sm + 2; // space between product cards, across and down

// Home tab: search, category filters and the product grid.
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const categories = useCategories();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const searchQuery = useDebouncedValue(search.trim(), 400);

  const { products, totalCount, isLoading, isRefreshing, isLoadingMore, error, refresh, retry, loadMore } =
    useProducts({ searchQuery, category });

  const cardWidth = (width - spacing.lg * 2 - CARD_GAP) / 2;
  const hasFilters = searchQuery !== '' || category !== null;

  // Passed as an element (not a component), so the search field keeps focus while results change.
  const header = (
    <View style={styles.headerBlock}>
      <View style={styles.greetingRow}>
        <View style={styles.greeting}>
          <AppText variant="caption">Welcome back</AppText>
          <AppText variant="title" numberOfLines={1}>
            Hi, {user?.firstName}
          </AppText>
        </View>
        <Image source={images.logo} style={styles.logo} resizeMode="contain" accessibilityLabel="Hercey" />
      </View>
      <SearchBar value={search} onChangeText={setSearch} placeholder="Search teas, remedies and more" />
      <CategoryChips categories={categories} selected={category} onSelect={setCategory} />
      {!isLoading && !error && products.length > 0 ? (
        <AppText variant="caption">
          {totalCount} {totalCount === 1 ? 'product' : 'products'}
          {category ? ` in ${category}` : ''}
        </AppText>
      ) : null}
    </View>
  );

  let emptyState;
  if (isLoading) {
    emptyState = <ActivityIndicator size="large" color={colors.primaryDark} style={styles.spinner} />;
  } else if (error) {
    emptyState = (
      <StateMessage
        icon="cloud-offline-outline"
        title="Couldn't load products"
        message={error}
        actionLabel="Try again"
        onAction={retry}
      />
    );
  } else {
    emptyState = (
      <StateMessage
        icon="leaf-outline"
        title="No products found"
        message={hasFilters ? 'Try a different search or category.' : 'New products are on their way. Check back soon.'}
      />
    );
  }

  return (
    <Screen scroll={false} edges={['top']} contentStyle={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item, index) => `${item.productId}-${index}`}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.list}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        ListFooterComponent={
          isLoadingMore ? <ActivityIndicator color={colors.primaryDark} style={styles.footerSpinner} /> : undefined
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            width={cardWidth}
            onPress={() => router.push({ pathname: '/product/[id]', params: { id: String(item.productId) } })}
          />
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshing={isRefreshing}
        onRefresh={refresh}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: 0 },
  list: { paddingBottom: spacing.xl, gap: CARD_GAP },
  column: { gap: CARD_GAP },
  headerBlock: { gap: spacing.md, paddingTop: spacing.md, marginBottom: spacing.xs },
  greetingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greeting: { flex: 1, marginRight: spacing.md },
  logo: { width: 90, height: 50 },
  spinner: { marginTop: spacing.xxl },
  footerSpinner: { marginVertical: spacing.lg },
});
