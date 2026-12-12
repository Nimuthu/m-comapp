import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';
import { toServerUrl } from '@/utils/imageUrl';

type ImageCarouselProps = {
  images: string[];
  size: number; // the carousel is square: size x size
  title: string; // used to describe the photos to screen readers
};

// Swipeable product photos with dots showing which one is visible.
export function ImageCarousel({ images, size, title }: ImageCarouselProps) {
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <View style={[styles.empty, { width: size, height: size }]}>
        <Ionicons name="image-outline" size={56} color={colors.textMuted} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(path, i) => `${i}-${path}`}
        getItemLayout={(_, i) => ({ length: size, offset: size * i, index: i })}
        onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / size))}
        renderItem={({ item, index: i }) => (
          <Image
            source={{ uri: toServerUrl(item) }}
            style={{ width: size, height: size }}
            contentFit="contain"
            transition={200}
            accessibilityLabel={`${title}, photo ${i + 1} of ${images.length}`}
          />
        )}
      />
      {images.length > 1 ? (
        <View style={styles.dots}>
          {images.map((path, i) => (
            <View key={`${i}-${path}`} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.white },
  empty: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  dots: {
    position: 'absolute',
    bottom: spacing.md,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 20, backgroundColor: colors.brand },
});
