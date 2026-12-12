import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '@/components/common/BackButton';
import { Screen } from '@/components/common/Screen';
import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { useCart } from '@/features/cart/hooks/useCart';
import { FavouriteButton } from '@/features/favourites/components/FavouriteButton';
import type { FavouriteInput } from '@/features/favourites/favourites.types';
import { useFavourites } from '@/features/favourites/hooks/useFavourites';
import { ImageCarousel } from '@/features/products/components/ImageCarousel';
import { useProduct } from '@/features/products/hooks/useProduct';
import type { ProductDetails } from '@/features/products/products.types';
import { getErrorMessage } from '@/services/api/client';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatPrice } from '@/utils/format';
import { htmlToText } from '@/utils/html';

const LOW_STOCK = 10; // show "Only N left" at or below this

type Feedback = { type: 'success' | 'error'; message: string };

// What the favourites list keeps about a product (price of the batch on sale).
function toFavourite(product: ProductDetails): FavouriteInput {
  const stock = product.stockList.find((batch) => batch.quantity > 0) ?? product.stockList[0];
  return { productId: product.id, title: product.title, price: stock?.price ?? 0, image: product.images[0] ?? null };
}

// Product details: photos, price, availability, description, and "Add to cart".
export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { product, isLoading, error, reload } = useProduct(Number(id));
  const { items: cartItems, addToCart } = useCart();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { refreshFavourite } = useFavourites();

  const favourite = useMemo(() => (product ? toFavourite(product) : null), [product]);
  // A saved favourite keeps a copy of the title, price and photo: bring it up to date.
  useEffect(() => {
    if (favourite && favourite.price > 0) refreshFavourite(favourite);
  }, [favourite, refreshFavourite]);

  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primaryDark} />
      </View>
    );
  }

  if (error || !product) {
    return (
      <Screen>
        <BackButton style={styles.inlineBack} />
        <StateMessage
          icon="alert-circle-outline"
          title="Couldn't open this product"
          message={error}
          actionLabel="Try again"
          onAction={reload}
        />
      </Screen>
    );
  }

  // Sell from the first batch that still has stock.
  const stock = product.stockList.find((batch) => batch.quantity > 0) ?? product.stockList[0];
  const inStock = stock?.quantity ?? 0;
  const inCart = cartItems.filter((item) => item.productId === product.id).reduce((sum, item) => sum + item.qty, 0);
  const canAdd = Math.max(inStock - inCart, 0); // the server refuses more than is in stock
  const chosenQuantity = Math.min(quantity, Math.max(canAdd, 1));
  const description = htmlToText(product.description);
  const productId = product.id;

  async function handleAddToCart() {
    setIsAdding(true);
    setFeedback(null);
    try {
      await addToCart(productId, chosenQuantity);
      setFeedback({ type: 'success', message: `Added ${chosenQuantity} to your cart.` });
      setQuantity(1);
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ImageCarousel images={product.images} size={width} title={product.title} />

        <View style={styles.body}>
          {product.category ? (
            <View style={styles.categoryTag}>
              <AppText variant="caption" color={colors.brand}>
                {product.category}
              </AppText>
            </View>
          ) : null}

          <AppText variant="title" style={styles.title}>
            {product.title}
          </AppText>

          <View style={styles.priceRow}>
            <AppText style={styles.price}>{stock ? formatPrice(stock.price) : 'Price not set'}</AppText>
            <Availability quantity={inStock} />
          </View>

          <View style={styles.divider} />

          <AppText variant="label" style={styles.sectionTitle}>
            About this product
          </AppText>
          <AppText style={styles.description}>{description || 'No description yet.'}</AppText>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + spacing.md }]}>
        {feedback ? (
          <View
            style={[styles.feedback, feedback.type === 'error' && styles.feedbackError]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <Ionicons
              name={feedback.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
              size={20}
              color={feedback.type === 'success' ? colors.success : colors.danger}
            />
            <AppText style={styles.feedbackText} color={feedback.type === 'success' ? colors.success : colors.danger}>
              {feedback.message}
            </AppText>
            {feedback.type === 'success' ? (
              <Pressable onPress={() => router.navigate('/cart')} hitSlop={10} accessibilityRole="link">
                <AppText style={styles.viewCart}>View cart</AppText>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {inStock <= 0 ? (
          <Button title="Out of stock" onPress={() => undefined} disabled />
        ) : canAdd <= 0 ? (
          <>
            <AppText variant="caption" center>
              All {inStock} in stock are already in your cart.
            </AppText>
            <Button title="View cart" variant="outline" icon="bag-handle-outline" onPress={() => router.navigate('/cart')} />
          </>
        ) : (
          <>
            {inCart > 0 && !feedback ? (
              <AppText variant="caption" center>
                You have {inCart} in your cart.
              </AppText>
            ) : null}
            <View style={styles.actionRow}>
              <QuantityStepper
                value={chosenQuantity}
                max={canAdd}
                onChange={setQuantity}
                disabled={isAdding}
                label={`Quantity of ${product.title} to add`}
                size="large"
              />
              <Button
                title="Add to cart"
                icon="bag-add-outline"
                onPress={() => void handleAddToCart()}
                loading={isAdding}
                style={styles.addButton}
              />
            </View>
          </>
        )}
      </View>

      <BackButton style={[styles.floatingBack, { top: insets.top + spacing.sm }]} />
      {favourite ? (
        <FavouriteButton product={favourite} size="large" style={[styles.floatingHeart, { top: insets.top + spacing.sm }]} />
      ) : null}
    </View>
  );
}

function Availability({ quantity }: { quantity: number }) {
  if (quantity <= 0) {
    return <Tag text="Out of stock" color={colors.danger} background={colors.dangerSoft} />;
  }
  if (quantity <= LOW_STOCK) {
    return <Tag text={`Only ${quantity} left`} color={colors.primaryDark} background={colors.primarySoft} />;
  }
  return <Tag text="In stock" color={colors.success} background={colors.successSoft} />;
}

function Tag({ text, color, background }: { text: string; color: string; background: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: background }]}>
      <AppText variant="caption" color={color} style={styles.tagText}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  scrollContent: { paddingBottom: spacing.lg },
  floatingBack: { position: 'absolute', left: spacing.md },
  floatingHeart: { position: 'absolute', right: spacing.md },
  inlineBack: { marginTop: spacing.md },
  body: { padding: spacing.lg, gap: spacing.sm },
  categoryTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  title: { fontSize: 24, lineHeight: 31 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  price: { fontFamily: fonts.bold, fontSize: 24, color: colors.primaryDark },
  tag: { paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.xs, borderRadius: radius.pill },
  tagText: { fontFamily: fonts.medium },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  sectionTitle: { fontSize: 18 },
  description: { fontSize: 15, lineHeight: 23, color: colors.text },
  bottomBar: {
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  addButton: { flex: 1 },
  feedback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md - 4,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.successSoft,
  },
  feedbackError: { backgroundColor: colors.dangerSoft },
  feedbackText: { flex: 1 },
  viewCart: { fontFamily: fonts.semiBold, color: colors.primaryDark, textDecorationLine: 'underline' },
});
