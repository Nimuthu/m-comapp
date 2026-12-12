import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { StateMessage } from '@/components/common/StateMessage';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Notice } from '@/components/ui/Notice';
import { getErrorMessage } from '@/services/api/client';
import { colors, spacing } from '@/theme';

import type { AddressInput, NewAddress, SavedAddress } from '../addresses.types';
import { useCities } from '../hooks/useCities';

import { AddressFields, EMPTY_ADDRESS, checkAddress, type AddressErrors } from './AddressFields';

type AddressFormProps = {
  initial?: SavedAddress; // editing this address; adding a new one when missing
  submitLabel: string;
  onSubmit: (input: AddressInput) => Promise<void>; // throws the server's message
};

// The address book form, for both "Add address" and "Edit address".
export function AddressForm({ initial, submitLabel, onSubmit }: AddressFormProps) {
  const { cities, isLoading, error, reload } = useCities();
  const [address, setAddress] = useState<NewAddress>(
    initial
      ? { lineOne: initial.lineOne, lineTwo: initial.lineTwo, cityId: initial.cityId, postalCode: initial.postalCode }
      : EMPTY_ADDRESS,
  );
  const [makeDefault, setMakeDefault] = useState(false);
  const [errors, setErrors] = useState<AddressErrors>({});
  const [serverError, setServerError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  function updateField<K extends keyof NewAddress>(key: K, value: NewAddress[K]) {
    setAddress((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function save() {
    const checked = checkAddress(address);
    setErrors(checked.errors);
    setServerError('');
    if (!checked.input) return;

    setIsSaving(true);
    try {
      await onSubmit({ ...checked.input, primary: makeDefault });
    } catch (err) {
      setServerError(getErrorMessage(err));
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <ActivityIndicator size="large" color={colors.primaryDark} style={styles.spinner} />;
  }
  if (error) {
    return (
      <StateMessage
        icon="cloud-offline-outline"
        title="Couldn't load the list of cities"
        message={error}
        actionLabel="Try again"
        onAction={() => void reload()}
      />
    );
  }

  return (
    <View>
      {serverError ? <Notice type="error" message={serverError} /> : null}
      <AddressFields value={address} errors={errors} cities={cities} onChange={updateField} />

      {initial?.isPrimary ? (
        <AppText variant="caption" style={styles.defaultNote}>
          This is your default delivery address.
        </AppText>
      ) : (
        <Checkbox label="Use as my default delivery address" checked={makeDefault} onChange={setMakeDefault} />
      )}

      <Button title={submitLabel} icon="checkmark" onPress={() => void save()} loading={isSaving} style={styles.save} />
    </View>
  );
}

const styles = StyleSheet.create({
  spinner: { marginTop: spacing.xxl },
  defaultNote: { marginTop: spacing.xs },
  save: { marginTop: spacing.lg },
});
