import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { colors, fonts, radius, spacing } from '@/theme';

import type { SavedAddress } from '../addresses.types';

type AddressCardProps = {
  address: SavedAddress;
  isBusy: boolean;
  isConfirmingDelete: boolean;
  onEdit: () => void;
  onMakeDefault: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
};

// One saved address with its actions: edit, make default, delete (asks first).
export function AddressCard({
  address,
  isBusy,
  isConfirmingDelete,
  onEdit,
  onMakeDefault,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: AddressCardProps) {
  return (
    <View style={[styles.card, address.isPrimary && styles.cardPrimary]}>
      <View style={styles.top}>
        <View style={styles.iconCircle}>
          <Ionicons name={address.isPrimary ? 'home' : 'location-outline'} size={20} color={colors.primaryDark} />
        </View>
        <View style={styles.text}>
          <AppText style={styles.lineOne}>{address.lineOne}</AppText>
          {address.lineTwo ? <AppText>{address.lineTwo}</AppText> : null}
          <AppText variant="caption">
            {address.cityName} {address.postalCode}
          </AppText>
        </View>
        {address.isPrimary ? (
          <View style={styles.defaultBadge}>
            <AppText style={styles.defaultText}>Default</AppText>
          </View>
        ) : null}
      </View>

      {isConfirmingDelete ? (
        <View style={styles.confirm} accessibilityLiveRegion="polite">
          <AppText variant="label">Delete this address?</AppText>
          <View style={styles.confirmButtons}>
            <Button title="Keep" variant="outline" onPress={onCancelDelete} disabled={isBusy} style={styles.confirmButton} />
            <Button title="Delete" variant="danger" onPress={onConfirmDelete} loading={isBusy} style={styles.confirmButton} />
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          <Action icon="create-outline" label="Edit" onPress={onEdit} disabled={isBusy} />
          {!address.isPrimary ? (
            <Action icon="home-outline" label="Make default" onPress={onMakeDefault} disabled={isBusy} />
          ) : null}
          <Action icon="trash-outline" label="Delete" onPress={onAskDelete} disabled={isBusy} danger />
          {isBusy ? <ActivityIndicator size="small" color={colors.primaryDark} /> : null}
        </View>
      )}
    </View>
  );
}

type ActionProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  disabled: boolean;
  danger?: boolean;
};

function Action({ icon, label, onPress, disabled, danger = false }: ActionProps) {
  const color = danger ? colors.danger : colors.primaryDark;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.action, (pressed || disabled) && styles.actionDimmed]}
    >
      <Ionicons name={icon} size={16} color={color} />
      <AppText style={[styles.actionText, { color }]}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardPrimary: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm + 4 },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  text: { flex: 1, gap: 2 },
  lineOne: { fontFamily: fonts.medium },
  defaultBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryDark,
  },
  defaultText: { fontFamily: fonts.medium, fontSize: 12, color: colors.white },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 },
  actionDimmed: { opacity: 0.5 },
  actionText: { fontFamily: fonts.medium, fontSize: 14 },
  confirm: { gap: spacing.sm, paddingTop: spacing.sm + 2, borderTopWidth: 1, borderTopColor: colors.border },
  confirmButtons: { flexDirection: 'row', gap: spacing.sm },
  confirmButton: { flex: 1, minHeight: 44 },
});
