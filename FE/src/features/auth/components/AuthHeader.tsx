import { useCanGoBack } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/common/BackButton';
import { AppText } from '@/components/ui/AppText';
import { images } from '@/constants/images';
import { spacing } from '@/theme';

type AuthHeaderProps = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
};

// Logo, title and subtitle at the top of every account screen.
export function AuthHeader({ title, subtitle, showBack = true }: AuthHeaderProps) {
  const canGoBack = useCanGoBack(); // updates when the navigation history changes

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>{showBack && canGoBack ? <BackButton /> : null}</View>
      <Image
        source={images.logo}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel="Hercey Organic Store"
      />
      <AppText variant="title" center>
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="subtitle" center style={styles.subtitle}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginBottom: spacing.lg },
  topRow: { alignSelf: 'stretch', height: 44, justifyContent: 'center' },
  logo: { width: 170, height: 94, marginBottom: spacing.md },
  subtitle: { marginTop: spacing.sm, paddingHorizontal: spacing.md },
});
