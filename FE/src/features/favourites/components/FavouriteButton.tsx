import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme';

import type { FavouriteInput } from '../favourites.types';
import { useFavourites } from '../hooks/useFavourites';

type FavouriteButtonProps = {
  product: FavouriteInput;
  size?: 'small' | 'large'; // small on product cards, large on the product screen
  style?: StyleProp<ViewStyle>;
};

// Heart that saves a product to (or removes it from) the favourites on this phone.
export function FavouriteButton({ product, size = 'small', style }: FavouriteButtonProps) {
  const { isFavourite, toggleFavourite } = useFavourites();
  const isSaved = isFavourite(product.productId);
  const isLarge = size === 'large';

  return (
    <Pressable
      onPress={() => toggleFavourite(product)}
      hitSlop={isLarge ? 12 : 8}
      accessibilityRole="button"
      accessibilityLabel={isSaved ? `Remove ${product.title} from favourites` : `Save ${product.title} to favourites`}
      accessibilityState={{ selected: isSaved }}
      style={({ pressed }) => [styles.button, isLarge ? styles.large : styles.small, pressed && styles.pressed, style]}
    >
      <Ionicons
        name={isSaved ? 'heart' : 'heart-outline'}
        size={isLarge ? 22 : 18}
        color={isSaved ? colors.danger : colors.brand}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  small: { width: 34, height: 34, borderRadius: 17 },
  large: { width: 44, height: 44, borderRadius: 22 },
  pressed: { opacity: 0.7 },
});
