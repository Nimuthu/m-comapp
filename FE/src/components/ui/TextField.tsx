import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { colors, fontSize, fonts, radius, spacing } from '@/theme';

import { AppText } from './AppText';

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  hint?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  isPassword?: boolean; // hides the text and adds a show/hide toggle
  ref?: Ref<TextInputInstance>;
};

export function TextField({ label, error, hint, icon, isPassword, ref, onFocus, onBlur, ...inputProps }: TextFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isHidden, setIsHidden] = useState(true);

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" style={styles.label}>
        {label}
      </AppText>
      <View style={[styles.inputRow, isFocused && styles.inputRowFocused, !!error && styles.inputRowError]}>
        {icon ? (
          <Ionicons name={icon} size={20} color={isFocused ? colors.primaryDark : colors.textMuted} />
        ) : null}
        <TextInput
          {...inputProps}
          ref={ref}
          style={styles.input}
          placeholderTextColor={colors.placeholder}
          secureTextEntry={isPassword && isHidden}
          autoCapitalize={isPassword ? 'none' : inputProps.autoCapitalize}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setIsHidden((hidden) => !hidden)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={isHidden ? 'Show password' : 'Hide password'}
          >
            <Ionicons name={isHidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={styles.message} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" style={styles.message}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: { marginBottom: spacing.xs + 2 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  inputRowFocused: { borderColor: colors.primary },
  inputRowError: { borderColor: colors.danger },
  input: {
    flex: 1,
    paddingVertical: spacing.sm + 4,
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.text,
  },
  message: { marginTop: spacing.xs },
});
