import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { AuthHeader } from '@/features/auth/components/AuthHeader';
import { authService } from '@/features/auth/services/authService';
import { useCountdown } from '@/hooks/useCountdown';
import { getErrorMessage } from '@/services/api/client';
import { colors, spacing } from '@/theme';
import { PASSWORD_HINT, validateCode, validateNewPassword, validatePasswordMatch } from '@/utils/validation';

const RESEND_WAIT_SECONDS = 60; // the server also refuses a new code within 60 seconds

// Two steps on one screen: 1) check the emailed code, 2) choose a new password.
export default function ResetPasswordScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();
  const resendTimer = useCountdown();
  const confirmRef = useRef<TextInputInstance>(null);

  const [step, setStep] = useState<'code' | 'password'>('code');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirmPassword?: string }>({});
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  if (!email) {
    return <Redirect href="/forgot-password" />;
  }

  const checkCode = async (value: string) => {
    const codeError = validateCode(value);
    if (codeError) {
      setError(codeError);
      return;
    }
    setError('');
    setInfo('');
    setIsSubmitting(true);
    try {
      await authService.verifyResetCode(email, value);
      setStep('password');
    } catch (err) {
      setError(getErrorMessage(err)); // e.g. "Incorrect code. 4 attempts left."
      setCode('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const onChangeCode = (value: string) => {
    setCode(value);
    setError('');
    if (value.length === 6 && !isSubmitting) void checkCode(value);
  };

  const resend = async () => {
    setError('');
    setInfo('');
    setIsResending(true);
    try {
      const result = await authService.forgotPassword(email);
      setInfo(result.message);
      resendTimer.start(RESEND_WAIT_SECONDS);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsResending(false);
    }
  };

  const savePassword = async () => {
    const nextErrors = {
      password: validateNewPassword(password),
      confirmPassword: validatePasswordMatch(password, confirmPassword),
    };
    setFieldErrors(nextErrors);
    setError('');
    if (nextErrors.password || nextErrors.confirmPassword) return;

    setIsSubmitting(true);
    try {
      await authService.resetPassword({ email, verificationCode: code, password, confirmPassword });
      router.dismissTo({ pathname: '/login', params: { email, notice: 'password-reset' } });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 'code') {
    return (
      <Screen>
        <AuthHeader
          title="Check your email"
          subtitle="If an account exists for this email, we sent a 6-digit code to"
        />
        <AppText variant="label" center style={styles.email}>
          {email}
        </AppText>

        {error ? <Notice type="error" message={error} /> : null}
        {info ? <Notice type="success" message={info} /> : null}

        <CodeInput value={code} onChangeText={onChangeCode} hasError={!!error} />
        <AppText variant="caption" center style={styles.caption}>
          The code is valid for 15 minutes.
        </AppText>

        <Button title="Continue" onPress={() => checkCode(code)} loading={isSubmitting} style={styles.submit} />

        <View style={styles.resendRow}>
          <AppText color={colors.textMuted}>Didn't get the code?</AppText>
          <Button
            variant="ghost"
            title={resendTimer.isRunning ? `Resend in ${resendTimer.secondsLeft}s` : 'Resend code'}
            onPress={resend}
            loading={isResending}
            disabled={resendTimer.isRunning}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <AuthHeader title="Set a new password" subtitle="Choose a strong password you haven't used before." />

      {error ? <Notice type="error" message={error} /> : null}

      <TextField
        label="New password"
        icon="lock-closed-outline"
        placeholder="Create a password"
        value={password}
        onChangeText={setPassword}
        error={fieldErrors.password}
        hint={PASSWORD_HINT}
        isPassword
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        submitBehavior="submit"
        autoFocus
      />
      <TextField
        ref={confirmRef}
        label="Confirm new password"
        icon="lock-closed-outline"
        placeholder="Type it again"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={fieldErrors.confirmPassword}
        isPassword
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={savePassword}
      />

      <Button title="Save new password" onPress={savePassword} loading={isSubmitting} style={styles.submit} />
      <AppText variant="caption" center style={styles.caption}>
        For your safety, this signs you out on all your devices.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  email: { marginTop: -spacing.md, marginBottom: spacing.lg, color: colors.brand },
  caption: { marginTop: spacing.md },
  submit: { marginTop: spacing.lg },
  resendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
});
