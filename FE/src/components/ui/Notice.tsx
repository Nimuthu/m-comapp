import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

type NoticeProps = {
  type: 'error' | 'success';
  message: string;
};

const look = {
  error: { icon: 'alert-circle', color: colors.danger, background: colors.dangerSoft },
  success: { icon: 'checkmark-circle', color: colors.success, background: colors.successSoft },
} as const;

// A coloured message box for results from the server ("Invalid email or password", etc.).
export function Notice({ type, message }: NoticeProps) {
  const { icon, color, background } = look[type];
  return (
    <View
      style={[styles.box, { backgroundColor: background, borderColor: color }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Ionicons name={icon} size={20} color={color} />
      <AppText style={styles.text} color={color}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md - 4,
    borderWidth: 1,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  text: { flex: 1 },
});
