import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { MenuRow } from '@/components/ui/MenuRow';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { colors, fonts, radius, spacing } from '@/theme';

export default function AccountScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  if (!user) return null;

  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();

  const onSignOut = async () => {
    setIsSigningOut(true);
    await signOut(); // the router then returns to the login screen
  };

  return (
    <Screen edges={['top']}>
      <AppText variant="title" style={styles.heading}>
        My account
      </AppText>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <AppText style={styles.initials}>{initials}</AppText>
        </View>
        <AppText variant="label" style={styles.name}>
          {user.firstName} {user.lastName}
        </AppText>
        {user.isSeller ? (
          <View style={styles.badge}>
            <AppText variant="caption" color={colors.brand}>
              Approved seller
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.details}>
        <DetailRow icon="mail-outline" label="Email" value={user.email} />
        <DetailRow icon="call-outline" label="Mobile" value={user.mobile} />
      </View>

      <AppText variant="label" style={styles.sectionTitle}>
        Shopping
      </AppText>
      <View style={styles.menu}>
        <MenuRow
          icon="receipt-outline"
          label="My orders"
          caption="Track or cancel your orders"
          onPress={() => router.push('/orders')}
        />
        <MenuRow
          icon="heart-outline"
          label="Favourites"
          caption="Products you saved with the heart"
          onPress={() => router.push('/favourites')}
        />
      </View>

      <AppText variant="label" style={styles.sectionTitle}>
        Account settings
      </AppText>
      <View style={styles.menu}>
        <MenuRow
          icon="person-outline"
          label="Edit profile"
          caption="Name and mobile number"
          onPress={() => router.push('/profile/edit')}
        />
        <MenuRow
          icon="location-outline"
          label="My addresses"
          caption="Delivery addresses and your default"
          onPress={() => router.push('/addresses')}
        />
        <MenuRow
          icon="lock-closed-outline"
          label="Change password"
          onPress={() => router.push('/profile/password')}
        />
      </View>

      <Button
        title="Sign out"
        variant="outline"
        icon="log-out-outline"
        onPress={onSignOut}
        loading={isSigningOut}
        style={styles.signOut}
      />
    </Screen>
  );
}

type DetailRowProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
};

function DetailRow({ icon, label, value }: DetailRowProps) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={20} color={colors.primaryDark} />
      <View style={styles.detailText}>
        <AppText variant="caption">{label}</AppText>
        <AppText>{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { paddingTop: spacing.md, marginBottom: spacing.lg },
  profileCard: { alignItems: 'center', marginBottom: spacing.lg },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
  },
  initials: { fontFamily: fonts.bold, fontSize: 32, color: colors.brand },
  name: { fontSize: 20 },
  badge: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  details: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  detailText: { flex: 1, gap: 2 },
  sectionTitle: { marginTop: spacing.lg, marginBottom: spacing.sm },
  menu: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  signOut: { marginTop: spacing.xl },
});
