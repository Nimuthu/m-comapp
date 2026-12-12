import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { Screen } from '@/components/common/Screen';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { AuthHeader } from '@/features/auth/components/AuthHeader';
import { authService } from '@/features/auth/services/authService';
import { getErrorMessage } from '@/services/api/client';
import { spacing } from '@/theme';
import { validateEmail } from '@/utils/validation';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(params.email ?? '');
  const [emailError, setEmailError] = useState<string>();
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async () => {
    const error = validateEmail(email);
    setEmailError(error);
    setServerError('');
    if (error) return;

    const cleanEmail = email.trim().toLowerCase();
    setIsSubmitting(true);
    try {
      // The server gives the same answer whether or not the email has an account,
      // so this screen cannot be used to find out who shops at Hercey.
      await authService.forgotPassword(cleanEmail);
      router.push({ pathname: '/reset-password', params: { email: cleanEmail } });
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Screen>
      <AuthHeader
        title="Forgot password?"
        subtitle="Enter your account email and we'll send you a code to reset your password."
      />

      {serverError ? <Notice type="error" message={serverError} /> : null}

      <TextField
        label="Email"
        icon="mail-outline"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={onSubmit}
        autoFocus={!params.email}
      />

      <Button title="Send reset code" onPress={onSubmit} loading={isSubmitting} style={{ marginTop: spacing.sm }} />
    </Screen>
  );
}
