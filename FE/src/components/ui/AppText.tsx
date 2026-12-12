import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, fontSize, fonts } from '@/theme';

type Variant = 'title' | 'subtitle' | 'body' | 'label' | 'caption';

type AppTextProps = TextProps & {
  variant?: Variant;
  color?: string;
  center?: boolean;
};

// Text in the Hercey font, so every screen uses the same type scale.
export function AppText({ variant = 'body', color, center, style, ...rest }: AppTextProps) {
  return (
    <Text
      style={[styles[variant], color ? { color } : null, center ? styles.center : null, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: fontSize.xxl, color: colors.brand, lineHeight: 36 },
  subtitle: { fontFamily: fonts.regular, fontSize: fontSize.base, color: colors.textMuted, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: fontSize.md, color: colors.text, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: fontSize.md, color: colors.text },
  caption: { fontFamily: fonts.regular, fontSize: fontSize.sm, color: colors.textMuted, lineHeight: 17 },
  center: { textAlign: 'center' },
});
