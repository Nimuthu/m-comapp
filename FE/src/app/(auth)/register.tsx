import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';

import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import type { RegisterInput } from '@/features/auth/auth.types';
import { AuthHeader } from '@/features/auth/components/AuthHeader';
import { authService } from '@/features/auth/services/authService';
import { getErrorMessage } from '@/services/api/client';
import { colors, spacing } from '@/theme';
import {
  PASSWORD_HINT,
  isValid,
  validateEmail,
  validateMobile,
  validateName,
  validateNewPassword,
  validatePasswordMatch,
} from '@/utils/validation';

type Errors = Partial<Record<keyof RegisterInput, string>>;

const emptyForm: RegisterInput = {
  firstName: '',
  lastName: '',
  email: '',
  mobile: '',
  password: '',
  confirmPassword: '',
};

function validate(form: RegisterInput): Errors {
  return {
    firstName: validateName(form.firstName, 'First name'),
    lastName: validateName(form.lastName, 'Last name'),
    email: validateEmail(form.email),
    mobile: validateMobile(form.mobile),
    password: validateNewPassword(form.password),
    confirmPassword: validatePasswordMatch(form.password, form.confirmPassword),
  };
}

export default function RegisterScreen() {
  const router = useRouter();
  const [form, setForm] = useState<RegisterInput>(emptyForm);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lastNameRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const mobileRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  // Updates one field, and clears its error once the user starts fixing it.
  const setField = (field: keyof RegisterInput) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSubmit = async () => {
    const nextErrors = validate(form);
    setErrors(nextErrors);
    setServerError('');
    if (!isValid(nextErrors)) return;

    const email = form.email.trim().toLowerCase();
    setIsSubmitting(true);
    try {
      await authService.register({
        ...form,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email,
        mobile: form.mobile.trim(),
      });
      // Replace this screen, so "back" from verification returns to login, not to an old form.
      router.replace({ pathname: '/verify-email', params: { email } });
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Screen>
      <AuthHeader title="Create account" subtitle="Join Hercey and shop natural products" />

      {serverError ? <Notice type="error" message={serverError} /> : null}

      <View style={styles.nameRow}>
        <View style={styles.nameField}>
          <TextField
            label="First name"
            placeholder="Kamal"
            value={form.firstName}
            onChangeText={setField('firstName')}
            error={errors.firstName}
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="next"
            onSubmitEditing={() => lastNameRef.current?.focus()}
            submitBehavior="submit"
          />
        </View>
        <View style={styles.nameField}>
          <TextField
            ref={lastNameRef}
            label="Last name"
            placeholder="Perera"
            value={form.lastName}
            onChangeText={setField('lastName')}
            error={errors.lastName}
            autoCapitalize="words"
            autoComplete="family-name"
            textContentType="familyName"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            submitBehavior="submit"
          />
        </View>
      </View>

      <TextField
        ref={emailRef}
        label="Email"
        icon="mail-outline"
        placeholder="you@example.com"
        value={form.email}
        onChangeText={setField('email')}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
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
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={10}
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={passwordRef}
        label="Password"
        icon="lock-closed-outline"
        placeholder="Create a password"
        value={form.password}
        onChangeText={setField('password')}
        error={errors.password}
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
        label="Confirm password"
        icon="lock-closed-outline"
        placeholder="Type it again"
        value={form.confirmPassword}
        onChangeText={setField('confirmPassword')}
        error={errors.confirmPassword}
        isPassword
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />

      <Button title="Create account" onPress={onSubmit} loading={isSubmitting} style={styles.submit} />

      <View style={styles.footer}>
        <AppText color={colors.textMuted}>Already have an account?</AppText>
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="link">
          <AppText variant="label" color={colors.primaryDark}>
            Log in
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  nameRow: { flexDirection: 'row', gap: spacing.md },
  nameField: { flex: 1 },
  submit: { marginTop: spacing.sm, marginBottom: spacing.lg },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs, marginTop: 'auto' },
});
