import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { SearchBar } from '@/components/ui/SearchBar';
import { colors, fontSize, fonts, radius, spacing } from '@/theme';

import type { City } from '../addresses.types';

type CityPickerProps = {
  label: string;
  cities: City[];
  value: number | null;
  onChange: (cityId: number) => void;
  error?: string;
};

// Looks like a text field; opens a searchable list of cities.
export function CityPicker({ label, cities, value, onChange, error }: CityPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = cities.find((city) => city.id === value);
  const search = query.trim().toLowerCase();
  const visibleCities = search ? cities.filter((city) => city.name.toLowerCase().includes(search)) : cities;

  function close() {
    setIsOpen(false);
    setQuery('');
  }

  return (
    <View style={styles.wrapper}>
      <AppText variant="label" style={styles.label}>
        {label}
      </AppText>
      <Pressable
        onPress={() => setIsOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.name ?? 'not selected'}`}
        accessibilityHint={error ?? 'Opens the list of cities'}
        style={[styles.field, !!error && styles.fieldError]}
      >
        <Ionicons name="location-outline" size={20} color={colors.textMuted} />
        <AppText style={[styles.fieldText, !selected && styles.placeholder]}>{selected?.name ?? 'Select your city'}</AppText>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={styles.message} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}

      <Modal visible={isOpen} animationType="slide" onRequestClose={close}>
        <SafeAreaProvider>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <AppText variant="title" style={styles.sheetTitle}>
                Select city
              </AppText>
              <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
                <Ionicons name="close" size={26} color={colors.brand} />
              </Pressable>
            </View>
            <SearchBar value={query} onChangeText={setQuery} placeholder="Search cities" />
            <FlatList
              data={visibleCities}
              keyExtractor={(city) => String(city.id)}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.list}
              ListEmptyComponent={
                <AppText variant="subtitle" center style={styles.empty}>
                  No city matches "{query.trim()}".
                </AppText>
              }
              renderItem={({ item }) => {
                const isSelected = item.id === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.id);
                      close();
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    style={({ pressed }) => [styles.option, isSelected && styles.optionSelected, pressed && styles.pressed]}
                  >
                    <AppText style={[styles.optionText, isSelected && styles.optionTextSelected]}>{item.name}</AppText>
                    {isSelected ? <Ionicons name="checkmark" size={20} color={colors.primaryDark} /> : null}
                  </Pressable>
                );
              }}
            />
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.md },
  label: { marginBottom: spacing.xs + 2 },
  field: {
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
  fieldError: { borderColor: colors.danger },
  fieldText: { flex: 1, fontSize: fontSize.base },
  placeholder: { color: colors.placeholder },
  message: { marginTop: spacing.xs },
  sheet: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg, gap: spacing.md },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.md },
  sheetTitle: { fontSize: 24 },
  list: { paddingBottom: spacing.xl },
  empty: { marginTop: spacing.xl },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  optionSelected: { backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.7 },
  optionText: { fontSize: fontSize.base },
  optionTextSelected: { fontFamily: fonts.semiBold, color: colors.brand },
});
