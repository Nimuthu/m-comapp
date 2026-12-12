import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts, radius } from '@/theme';

import { AppText } from './AppText';

type QuantityStepperProps = {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  label: string; // read by screen readers, e.g. "Quantity of Earl Grey"
  size?: 'small' | 'large';
};

// "−  2  +" control. Screen readers treat it as one adjustable value (swipe up/down to change).
export function QuantityStepper({ value, min = 1, max, onChange, disabled = false, label, size = 'small' }: QuantityStepperProps) {
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;
  const buttonSize = size === 'large' ? 48 : 36;

  return (
    <View
      style={[styles.container, disabled && styles.disabled]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: String(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === 'increment' && canIncrease) onChange(value + 1);
        if (nativeEvent.actionName === 'decrement' && canDecrease) onChange(value - 1);
      }}
    >
      <Pressable
        onPress={() => onChange(value - 1)}
        disabled={!canDecrease}
        hitSlop={6}
        style={[styles.button, { width: buttonSize, height: buttonSize }, !canDecrease && styles.buttonOff]}
      >
        <Ionicons name="remove" size={18} color={colors.brand} />
      </Pressable>
      <AppText style={[styles.value, size === 'large' && styles.valueLarge]}>{value}</AppText>
      <Pressable
        onPress={() => onChange(value + 1)}
        disabled={!canIncrease}
        hitSlop={6}
        style={[styles.button, { width: buttonSize, height: buttonSize }, !canIncrease && styles.buttonOff]}
      >
        <Ionicons name="add" size={18} color={colors.brand} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  disabled: { opacity: 0.6 },
  button: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  buttonOff: { opacity: 0.35 },
  value: { minWidth: 28, textAlign: 'center', fontFamily: fonts.semiBold, fontSize: 15, color: colors.text },
  valueLarge: { minWidth: 36, fontSize: 17 },
});
