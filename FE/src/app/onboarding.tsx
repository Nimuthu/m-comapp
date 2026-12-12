import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { images } from '@/constants/images';
import { useOnboarding } from '@/features/onboarding/context/OnboardingProvider';
import { onboardingSlides, type OnboardingSlide } from '@/features/onboarding/onboardingSlides';
import { colors, radius, spacing } from '@/theme';

const LEAF_IMAGE_RATIO = 2400 / 1400; // height / width of leaf-wave.jpg

// Intro slides, shown once on the first launch. Finishing or skipping them
// saves a flag in AsyncStorage, and the router then opens the login screen.
export default function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const { completeOnboarding } = useOnboarding();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [index, setIndex] = useState(0);
  const isLast = index === onboardingSlides.length - 1;
  const isCompact = height < 700; // small phones: shrink the art so text stays above the leaves
  const iconSize = isCompact ? 110 : 150;

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  const goNext = () => {
    if (isLast) {
      void completeOnboarding();
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1 });
    setIndex(index + 1);
  };

  return (
    <View style={styles.container}>
      {/* Leaves along the bottom, like the Hercey website's sign-in page */}
      <View style={[styles.leaves, { height: Math.min(height * 0.38, width * 0.9) }]} pointerEvents="none">
        <Image
          source={images.leafWave}
          style={{ width, height: width * LEAF_IMAGE_RATIO, position: 'absolute', bottom: 0 }}
          resizeMode="cover"
        />
      </View>

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topRow}>
          <Image source={images.logo} style={styles.logo} resizeMode="contain" accessibilityLabel="Hercey" />
          {!isLast ? (
            <Pressable onPress={() => void completeOnboarding()} hitSlop={12} accessibilityRole="button">
              <AppText variant="label" color={colors.primaryDark}>
                Skip
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <FlatList
          ref={listRef}
          data={onboardingSlides}
          keyExtractor={(slide) => slide.key}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          renderItem={({ item }) => (
            <View style={[styles.slide, { width, paddingTop: isCompact ? spacing.md : spacing.xl }]}>
              <View
                style={[
                  styles.iconCircle,
                  { width: iconSize, height: iconSize, borderRadius: iconSize / 2 },
                  isCompact && { marginBottom: spacing.lg },
                ]}
              >
                <Ionicons name={item.icon} size={iconSize * 0.43} color={colors.primaryDark} />
              </View>
              <AppText variant="title" center>
                {item.title}
              </AppText>
              <AppText variant="subtitle" center style={styles.description}>
                {item.description}
              </AppText>
            </View>
          )}
        />

        <View style={styles.footer}>
          <View style={styles.dots} accessibilityLabel={`Slide ${index + 1} of ${onboardingSlides.length}`}>
            {onboardingSlides.map((slide, i) => (
              <View key={slide.key} style={[styles.dot, i === index && styles.dotActive]} />
            ))}
          </View>
          <Button title={isLast ? 'Get started' : 'Next'} onPress={goNext} icon={isLast ? 'arrow-forward' : undefined} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  leaves: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  safeArea: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  logo: { width: 110, height: 60 },
  slide: { alignItems: 'center', paddingHorizontal: spacing.xl },
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.xl,
  },
  description: { marginTop: spacing.md },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.lg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.brand,
  },
  dotActive: { width: 28, backgroundColor: colors.brand },
});
