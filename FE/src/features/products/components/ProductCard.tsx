import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { FavouriteButton } from '@/features/favourites/components/FavouriteButton';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatPrice } from '@/utils/format';
import { toServerUrl } from '@/utils/imageUrl';

import type { ProductSummary } from '../products.types';

type ProductCardProps = {
  product: ProductSummary;
  width: number;
  onPress: () => void;
};

export function ProductCard({ product, width, onPress }: ProductCardProps) {
  const isInStock = product.qty > 0;
  const photo = product.images[0];
  const favourite = { productId: product.productId, title: product.title, price: product.price, image: photo ?? null };

  // The heart sits on top of the card rather than inside it: a button can't hold another button.
  return (
    <View style={{ width }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${product.title}, ${formatPrice(product.price)}${isInStock ? '' : ', out of stock'}`}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={[styles.imageBox, { height: width }]}>
          {photo ? (
            <Image
              source={{ uri: toServerUrl(photo) }}
              style={styles.image}
              contentFit="contain"
              transition={200}
              recyclingKey={`${product.productId}-${photo}`}
            />
          ) : (
            <Ionicons name="leaf-outline" size={40} color={colors.textMuted} />
          )}
          {!isInStock ? (
            <View style={styles.badge}>
              <AppText variant="caption" color={colors.white}>
                Out of stock
              </AppText>
            </View>
          ) : null}
        </View>
        <View style={styles.info}>
          <AppText numberOfLines={2} style={styles.title}>
            {product.title}
          </AppText>
          <AppText style={styles.price}>{formatPrice(product.price)}</AppText>
        </View>
      </Pressable>
      <FavouriteButton product={favourite} style={styles.heart} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.85 },
  imageBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    padding: spacing.sm,
  },
  image: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.danger,
  },
  heart: { position: 'absolute', top: spacing.sm, right: spacing.sm },
  info: {
    padding: spacing.sm + 4,
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  title: { minHeight: 40 }, // room for 2 lines, so every card in a row lines up
  price: { fontFamily: fonts.bold, fontSize: 16, color: colors.brand },
});
