import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, spacing } from '@/theme';

import { AppText } from './AppText';

type MenuRowProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  caption?: string;
  onPress: () => void;
};

// A tappable row in a settings-style list: icon, label (and caption), arrow.
export function MenuRow({ icon, label, caption, onPress }: MenuRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={caption}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={20} color={colors.primaryDark} />
      </View>
      <View style={styles.text}>
        <AppText style={styles.label}>{label}</AppText>
        {caption ? <AppText variant="caption">{caption}</AppText> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm + 4 },
  pressed: { opacity: 0.7 },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  text: { flex: 1, gap: 2 },
  label: { fontFamily: fonts.medium },
});
