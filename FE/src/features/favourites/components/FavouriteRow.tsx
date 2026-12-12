import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatPrice } from '@/utils/format';
import { toServerUrl } from '@/utils/imageUrl';

import type { FavouriteProduct } from '../favourites.types';

import { FavouriteButton } from './FavouriteButton';

type FavouriteRowProps = {
  product: FavouriteProduct;
  onPress: () => void;
};

// One saved product: photo, name and price. The heart removes it from the list.
export function FavouriteRow({ product, onPress }: FavouriteRowProps) {
  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${product.title}, ${formatPrice(product.price)}. Open product`}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <View style={styles.imageBox}>
          {product.image ? (
            <Image
              source={{ uri: toServerUrl(product.image) }}
              style={styles.image}
              contentFit="contain"
              transition={150}
            />
          ) : (
            <Ionicons name="leaf-outline" size={26} color={colors.textMuted} />
          )}
        </View>
        <View style={styles.details}>
          <AppText numberOfLines={2} style={styles.title}>
            {product.title}
          </AppText>
          <AppText style={styles.price}>{formatPrice(product.price)}</AppText>
        </View>
      </Pressable>
      <FavouriteButton product={product} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 4,
    paddingLeft: spacing.sm + 4,
    paddingRight: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
  },
  pressed: { opacity: 0.75 },
  imageBox: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  details: { flex: 1, gap: 4 },
  title: { fontFamily: fonts.medium },
  price: { fontFamily: fonts.bold, color: colors.brand },
});
