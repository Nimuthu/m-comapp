import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { BackButton } from '@/components/common/BackButton';
import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import type { PasswordInput } from '@/features/profile/profile.types';
import { profileService } from '@/features/profile/services/profileService';
import { getErrorMessage } from '@/services/api/client';
import { spacing } from '@/theme';
import { PASSWORD_HINT, isValid, validateNewPassword, validatePasswordMatch } from '@/utils/validation';

type Errors = Partial<Record<keyof PasswordInput, string>>;

const EMPTY_FORM: PasswordInput = { password: '', newPassword: '', confirmPassword: '' };

// Change password: needs the current one. Other devices signed in to the account are signed out.
export default function ChangePasswordScreen() {
  const [form, setForm] = useState<PasswordInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<Errors>({});
  const [result, setResult] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const newRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const setField = (field: keyof PasswordInput) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSave = async () => {
    let newPasswordError = validateNewPassword(form.newPassword);
    if (!newPasswordError && form.newPassword === form.password) {
      newPasswordError = 'The new password must be different from the current one.';
    }
    const nextErrors: Errors = {
      password: form.password ? undefined : 'Enter your current password.',
      newPassword: newPasswordError,
      confirmPassword: validatePasswordMatch(form.newPassword, form.confirmPassword),
    };
    setErrors(nextErrors);
    setResult(null);
    if (!isValid(nextErrors)) return;

    setIsSaving(true);
    try {
      const res = await profileService.changePassword(form);
      setForm(EMPTY_FORM);
      setResult({ type: 'success', message: res.message });
    } catch (error) {
      setResult({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <BackButton />
        <AppText variant="title" style={styles.headerTitle} accessibilityRole="header">
          Change password
        </AppText>
      </View>

      {result ? <Notice type={result.type} message={result.message} /> : null}

      <TextField
        label="Current password"
        icon="lock-closed-outline"
        value={form.password}
        onChangeText={setField('password')}
        error={errors.password}
        isPassword
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="next"
        onSubmitEditing={() => newRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={newRef}
        label="New password"
        icon="key-outline"
        value={form.newPassword}
        onChangeText={setField('newPassword')}
        error={errors.newPassword}
        hint={PASSWORD_HINT}
        isPassword
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={confirmRef}
        label="Confirm new password"
        icon="key-outline"
        value={form.confirmPassword}
        onChangeText={setField('confirmPassword')}
        error={errors.confirmPassword}
        isPassword
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={onSave}
      />

      <AppText variant="caption" style={styles.note}>
        You stay signed in on this phone. Any other devices using your account will be signed out.
      </AppText>
      <Button title="Change password" icon="shield-checkmark-outline" onPress={onSave} loading={isSaving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, marginBottom: spacing.lg },
  headerTitle: { flex: 1, fontSize: 26 },
  note: { marginBottom: spacing.md },
});
