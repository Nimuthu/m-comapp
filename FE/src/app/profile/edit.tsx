import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { BackButton } from '@/components/common/BackButton';
import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { ProfileInput } from '@/features/profile/profile.types';
import { profileService } from '@/features/profile/services/profileService';
import { getErrorMessage } from '@/services/api/client';
import { spacing } from '@/theme';
import { isValid, validateMobile, validateName } from '@/utils/validation';

type Errors = Partial<Record<keyof ProfileInput, string>>;

// Edit profile: first name, last name and mobile. The email is the login, so it can't be changed here.
export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState<ProfileInput>({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    mobile: user?.mobile ?? '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const lastNameRef = useRef<TextInputInstance>(null);
  const mobileRef = useRef<TextInputInstance>(null);

  if (!user) return null;

  const isChanged =
    form.firstName.trim() !== user.firstName || form.lastName.trim() !== user.lastName || form.mobile.trim() !== user.mobile;

  const setField = (field: keyof ProfileInput) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSave = async () => {
    const nextErrors: Errors = {
      firstName: validateName(form.firstName, 'First name'),
      lastName: validateName(form.lastName, 'Last name'),
      mobile: validateMobile(form.mobile),
    };
    setErrors(nextErrors);
    setServerError('');
    if (!isValid(nextErrors)) return;

    setIsSaving(true);
    try {
      const res = await profileService.updateProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        mobile: form.mobile.trim(),
      });
      await updateUser(res.user);
      router.back(); // the Account tab shows the new details
    } catch (error) {
      setServerError(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <BackButton />
        <AppText variant="title" style={styles.headerTitle} accessibilityRole="header">
          Edit profile
        </AppText>
      </View>

      {serverError ? <Notice type="error" message={serverError} /> : null}

      <TextField
        label="First name"
        value={form.firstName}
        onChangeText={setField('firstName')}
        error={errors.firstName}
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        maxLength={50}
        returnKeyType="next"
        onSubmitEditing={() => lastNameRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={lastNameRef}
        label="Last name"
        value={form.lastName}
        onChangeText={setField('lastName')}
        error={errors.lastName}
        autoCapitalize="words"
        autoComplete="family-name"
        textContentType="familyName"
        maxLength={50}
        returnKeyType="next"
        onSubmitEditing={() => mobileRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={mobileRef}
        label="Mobile number"
        icon="call-outline"
        placeholder="0771234567"
        value={form.mobile}
        onChangeText={setField('mobile')}
        error={errors.mobile}
        hint="The rider calls this number when delivering."
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={10}
        returnKeyType="done"
        onSubmitEditing={onSave}
      />
      <TextField label="Email" icon="mail-outline" value={user.email} editable={false} hint="Your email is your login and can't be changed." />

      <Button title="Save changes" icon="checkmark" onPress={onSave} loading={isSaving} disabled={!isChanged} style={styles.save} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, marginBottom: spacing.lg },
  headerTitle: { flex: 1, fontSize: 26 },
  save: { marginTop: spacing.sm },
});
