import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/common/BackButton';
import { Screen } from '@/components/common/Screen';
import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { RadioCard } from '@/components/ui/RadioCard';
import { SummaryRow } from '@/components/ui/SummaryRow';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useCart } from '@/features/cart/hooks/useCart';
import type { NewAddress, PlaceOrderInput } from '@/features/checkout/checkout.types';
import { CityPicker } from '@/features/checkout/components/CityPicker';
import { useCheckoutData } from '@/features/checkout/hooks/useCheckoutData';
import { useCheckoutSummary } from '@/features/checkout/hooks/useCheckoutSummary';
import { checkoutService } from '@/features/checkout/services/checkoutService';
import { getErrorMessage } from '@/services/api/client';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatPrice } from '@/utils/format';
import { isValid, validateAddressLine, validatePostalCode } from '@/utils/validation';

type AddressErrors = Partial<Record<keyof NewAddress, string>>;

const EMPTY_ADDRESS: NewAddress = { lineOne: '', lineTwo: '', cityId: null, postalCode: '' };

// Checkout: delivery address, payment method (cash on delivery) and the final price.
export default function CheckoutScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, itemCount, subtotal, clearCart, refresh: refreshCart } = useCart();
  const { cities, addresses, isLoading, error: loadError, reload } = useCheckoutData();

  // null = not chosen yet: use the primary saved address, or the form when there is none.
  const [addressChoice, setAddressChoice] = useState<number | 'new' | null>(null);
  const [newAddress, setNewAddress] = useState<NewAddress>(EMPTY_ADDRESS);
  const [errors, setErrors] = useState<AddressErrors>({});
  const [isPlacing, setIsPlacing] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const choice = addressChoice ?? addresses[0]?.id ?? 'new';
  const deliveryCityId = choice === 'new' ? newAddress.cityId : (addresses.find((a) => a.id === choice)?.cityId ?? null);
  const cartVersion = items.map((item) => `${item.cartId}x${item.qty}`).join(',');
  const { summary, isLoading: isPricing, error: summaryError } = useCheckoutSummary(deliveryCityId, cartVersion);

  function updateField<K extends keyof NewAddress>(key: K, value: NewAddress[K]) {
    setNewAddress((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function placeOrder() {
    setSubmitError('');
    let input: PlaceOrderInput;
    if (choice === 'new') {
      const nextErrors: AddressErrors = {
        lineOne: validateAddressLine(newAddress.lineOne, 'Address line 1', true),
        lineTwo: validateAddressLine(newAddress.lineTwo, 'Address line 2', false),
        cityId: newAddress.cityId === null ? 'Please select your city.' : undefined,
        postalCode: validatePostalCode(newAddress.postalCode),
      };
      setErrors(nextErrors);
      if (!isValid(nextErrors) || newAddress.cityId === null) {
        setSubmitError('Please check the delivery address above.');
        return;
      }
      input = {
        lineOne: newAddress.lineOne.trim(),
        lineTwo: newAddress.lineTwo.trim(),
        cityId: newAddress.cityId,
        postalCode: newAddress.postalCode.trim(),
      };
    } else {
      input = { addressId: choice };
    }

    setIsPlacing(true);
    try {
      const order = await checkoutService.placeOrder(input);
      router.replace({
        pathname: '/order-placed',
        params: {
          orderId: String(order.orderId),
          orderNumber: order.orderNumber,
          total: String(order.total),
          itemCount: String(order.itemCount),
          address: order.address,
          status: order.status,
        },
      });
      clearCart(); // the server emptied it as part of the order
    } catch (err) {
      setSubmitError(getErrorMessage(err));
      setIsPlacing(false);
      void refreshCart({ silent: true }); // e.g. something sold out: show the latest stock in the cart
    }
  }

  if (items.length === 0 && !isPlacing) {
    return (
      <Screen>
        <BackButton style={styles.back} />
        <StateMessage
          icon="bag-handle-outline"
          title="Your cart is empty"
          message="Add something to your cart before checking out."
          actionLabel="Back to shop"
          onAction={() => router.dismissTo('/')}
        />
      </Screen>
    );
  }

  const total = summary?.total;
  const placeLabel = total !== undefined ? `Place order · ${formatPrice(total)}` : 'Place order';

  return (
    <Screen>
      <View style={styles.header}>
        <BackButton />
        <AppText variant="title" style={styles.headerTitle}>
          Checkout
        </AppText>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primaryDark} style={styles.spinner} />
      ) : loadError ? (
        <StateMessage
          icon="cloud-offline-outline"
          title="Couldn't load checkout"
          message={loadError}
          actionLabel="Try again"
          onAction={() => void reload()}
        />
      ) : (
        <>
          <Section title="Delivery address">
            {addresses.map((address) => (
              <RadioCard
                key={address.id}
                icon="home-outline"
                title={address.lineOne}
                description={[address.lineTwo, address.cityName, address.postalCode].filter(Boolean).join(', ')}
                selected={choice === address.id}
                onPress={() => setAddressChoice(address.id)}
              />
            ))}
            {addresses.length > 0 ? (
              <RadioCard
                icon="add"
                title="Deliver to a new address"
                selected={choice === 'new'}
                onPress={() => setAddressChoice('new')}
              />
            ) : null}

            {choice === 'new' ? (
              <View style={addresses.length > 0 ? styles.form : undefined}>
                <TextField
                  label="Address line 1"
                  icon="home-outline"
                  placeholder="House no. and street"
                  value={newAddress.lineOne}
                  onChangeText={(text) => updateField('lineOne', text)}
                  error={errors.lineOne}
                  maxLength={45}
                  autoComplete="street-address"
                />
                <TextField
                  label="Address line 2 (optional)"
                  icon="navigate-outline"
                  placeholder="Area or landmark"
                  value={newAddress.lineTwo}
                  onChangeText={(text) => updateField('lineTwo', text)}
                  error={errors.lineTwo}
                  maxLength={45}
                />
                <CityPicker
                  label="City"
                  cities={cities}
                  value={newAddress.cityId}
                  onChange={(cityId) => updateField('cityId', cityId)}
                  error={errors.cityId}
                />
                <TextField
                  label="Postal code"
                  icon="mail-outline"
                  placeholder="e.g. 00300"
                  value={newAddress.postalCode}
                  onChangeText={(text) => updateField('postalCode', text.replace(/\D/g, ''))}
                  error={errors.postalCode}
                  keyboardType="number-pad"
                  maxLength={5}
                  autoComplete="postal-code"
                />
              </View>
            ) : null}
          </Section>

          <Section title="Contact">
            <View style={styles.contact}>
              <AppText variant="label">
                {user?.firstName} {user?.lastName}
              </AppText>
              <AppText variant="caption">{user?.mobile} · The rider calls this number on delivery.</AppText>
            </View>
          </Section>

          <Section title="Payment method">
            <RadioCard
              icon="cash-outline"
              title="Cash on delivery"
              description="Pay in cash when your order arrives."
              selected
            />
          </Section>

          <Section title="Order summary">
            <View style={styles.summaryCard}>
              {items.map((item) => (
                <View key={item.cartId} style={styles.line}>
                  <AppText style={styles.lineTitle} numberOfLines={2}>
                    <AppText style={styles.lineQty}>{item.qty} × </AppText>
                    {item.title}
                  </AppText>
                  <AppText style={styles.linePrice}>{formatPrice(item.price * item.qty)}</AppText>
                </View>
              ))}
              <View style={styles.divider} />
              <SummaryRow label={`Subtotal (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`} value={formatPrice(subtotal)} />
              <SummaryRow
                label={summary?.deliveryType ? `Delivery (${summary.deliveryType})` : 'Delivery'}
                value={
                  isPricing
                    ? '...'
                    : summary?.deliveryFee !== undefined
                      ? formatPrice(summary.deliveryFee)
                      : 'Choose a city'
                }
              />
              <View style={styles.divider} />
              <SummaryRow
                label="Total"
                value={isPricing ? '...' : total !== undefined ? formatPrice(total) : '—'}
                emphasis
              />
              {summaryError ? (
                <AppText variant="caption" color={colors.danger}>
                  {summaryError}
                </AppText>
              ) : null}
            </View>
          </Section>

          {submitError ? <Notice type="error" message={submitError} /> : null}
          <Button title={placeLabel} icon="checkmark-circle-outline" onPress={() => void placeOrder()} loading={isPlacing} />
          <AppText variant="caption" center style={styles.footnote}>
            You pay the rider in cash when your order arrives.
          </AppText>
        </>
      )}
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="label" style={styles.sectionTitle}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  back: { marginTop: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, marginBottom: spacing.sm },
  headerTitle: { fontSize: 26 },
  spinner: { marginTop: spacing.xxl },
  section: { gap: spacing.sm + 2, marginTop: spacing.md, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 17, fontFamily: fonts.semiBold },
  form: { marginTop: spacing.sm },
  contact: {
    gap: 2,
    padding: spacing.md - 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  summaryCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  line: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md },
  lineTitle: { flex: 1 },
  lineQty: { fontFamily: fonts.semiBold, color: colors.primaryDark },
  linePrice: { fontFamily: fonts.medium },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
  footnote: { marginTop: spacing.sm },
});
