import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/theme';

import { AppText } from './AppText';

type SummaryRowProps = {
  label: string;
  value: string;
  emphasis?: boolean; // bigger and bold, for the total
};

// "Subtotal ........ Rs. 4,500.00" line of a price summary.
export function SummaryRow({ label, value, emphasis = false }: SummaryRowProps) {
  return (
    <View style={styles.row}>
      <AppText style={[styles.label, emphasis && styles.labelEmphasis]}>{label}</AppText>
      <AppText style={[styles.value, emphasis && styles.valueEmphasis]}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { flexShrink: 1, color: colors.textMuted, fontSize: 15 },
  labelEmphasis: { fontFamily: fonts.semiBold, color: colors.text, fontSize: 17 },
  value: { fontFamily: fonts.medium, color: colors.text, fontSize: 15 },
  valueEmphasis: { fontFamily: fonts.bold, color: colors.brand, fontSize: 19 },
});
