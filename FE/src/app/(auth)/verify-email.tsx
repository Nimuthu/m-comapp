import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { CodeInput } from '@/components/ui/CodeInput';
import { Notice } from '@/components/ui/Notice';
import { AuthHeader } from '@/features/auth/components/AuthHeader';
import { authService } from '@/features/auth/services/authService';
import { useCountdown } from '@/hooks/useCountdown';
import { getErrorMessage } from '@/services/api/client';
import { colors, spacing } from '@/theme';
import { validateCode } from '@/utils/validation';

const RESEND_WAIT_SECONDS = 60;

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();
  const resendTimer = useCountdown();

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  if (!email) {
    return <Redirect href="/login" />;
  }

  const verify = async (value: string) => {
    const codeError = validateCode(value);
    if (codeError) {
      setError(codeError);
      return;
    }
    setError('');
    setInfo('');
    setIsSubmitting(true);
    try {
      await authService.verifyAccount(email, value);
      router.dismissTo({ pathname: '/login', params: { email, notice: 'verified' } });
    } catch (err) {
      setError(getErrorMessage(err));
      setCode('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const onChangeCode = (value: string) => {
    setCode(value);
    setError('');
    if (value.length === 6 && !isSubmitting) void verify(value); // submit as soon as all digits are in
  };

  const resend = async () => {
    setError('');
    setInfo('');
    setIsResending(true);
    try {
      const result = await authService.resendVerificationCode(email);
      setInfo(result.message);
      resendTimer.start(RESEND_WAIT_SECONDS);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Screen>
      <AuthHeader title="Verify your email" subtitle="Enter the 6-digit code we emailed to" />
      <AppText variant="label" center style={styles.email}>
        {email}
      </AppText>

      {error ? <Notice type="error" message={error} /> : null}
      {info ? <Notice type="success" message={info} /> : null}

      <CodeInput value={code} onChangeText={onChangeCode} hasError={!!error} />

      <Button title="Verify email" onPress={() => verify(code)} loading={isSubmitting} style={styles.submit} />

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
      <AppText variant="caption" center>
        Check your spam folder too. If you ask for a new code, only the newest one works.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  email: { marginTop: -spacing.md, marginBottom: spacing.lg, color: colors.brand },
  submit: { marginTop: spacing.lg },
  resendRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
});
