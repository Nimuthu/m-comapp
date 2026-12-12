import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, fonts, radius, spacing } from '@/theme';
import { toServerUrl } from '@/utils/imageUrl';

import type { Category } from '../categories.types';

type CategoryChipsProps = {
  categories: Category[];
  selected: string | null; // category name, or null for "All"
  onSelect: (name: string | null) => void;
};

// Horizontal row of category filters: "All", then one chip per category.
export function CategoryChips({ categories, selected, onSelect }: CategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroller}
      contentContainerStyle={styles.row}
    >
      <Chip label="All" isSelected={selected === null} onPress={() => onSelect(null)} />
      {categories.map((category) => (
        <Chip
          key={category.id}
          label={category.name}
          iconPath={category.icon}
          isSelected={selected === category.name}
          onPress={() => onSelect(category.name)}
        />
      ))}
    </ScrollView>
  );
}

type ChipProps = {
  label: string;
  iconPath?: string;
  isSelected: boolean;
  onPress: () => void;
};

function Chip({ label, iconPath, isSelected, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} category`}
      accessibilityState={{ selected: isSelected }}
      style={[styles.chip, isSelected && styles.chipSelected]}
    >
      {iconPath ? <Image source={{ uri: toServerUrl(iconPath) }} style={styles.icon} contentFit="contain" /> : null}
      <AppText style={[styles.label, isSelected && styles.labelSelected]}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Bleed to the screen edges so chips scroll under the page padding.
  scroller: { marginHorizontal: -spacing.lg },
  row: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  icon: { width: 20, height: 20 },
  label: { fontFamily: fonts.medium, color: colors.text },
  labelSelected: { color: colors.brand },
});
