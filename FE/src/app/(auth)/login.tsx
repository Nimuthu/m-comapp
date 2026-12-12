import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type TextInputInstance } from 'react-native';

import { Screen } from '@/components/common/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { StorageKeys } from '@/constants/storageKeys';
import type { LoginErrorData } from '@/features/auth/auth.types';
import { AuthHeader } from '@/features/auth/components/AuthHeader';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { ApiError, getErrorMessage } from '@/services/api/client';
import { appStorage } from '@/services/storage/appStorage';
import { colors, spacing } from '@/theme';
import { isValid, validateEmail } from '@/utils/validation';

// Messages other screens can ask the login screen to show (passed as ?notice=...).
const notices: Record<string, string> = {
  verified: 'Your email is verified. Log in to start shopping.',
  'password-reset': 'Your password was changed. Log in with your new password.',
};

type Errors = { email?: string; password?: string };

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; notice?: string }>();
  const { signIn } = useAuth();
  const passwordRef = useRef<TextInputInstance>(null);

  const [email, setEmail] = useState(params.email ?? '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // "Remember me" also remembers the email, so it is filled in next time.
  useEffect(() => {
    appStorage.get<string>(StorageKeys.rememberedEmail).then((saved) => {
      if (!saved) return;
      setRememberMe(true);
      setEmail((current) => current || saved);
    });
  }, []);

  // Coming back from verification or password reset: use that email.
  useEffect(() => {
    if (params.email) setEmail(params.email);
  }, [params.email]);

  const onSubmit = async () => {
    const nextErrors: Errors = {
      email: validateEmail(email),
      password: password ? undefined : 'Password is required.',
    };
    setErrors(nextErrors);
    setServerError('');
    if (!isValid(nextErrors)) return;

    setIsSubmitting(true);
    try {
      await signIn({ email, password, rememberMe });
      // Success: the root layout sees the new state and opens the shop.
    } catch (error) {
      const data = error instanceof ApiError ? (error.data as LoginErrorData | undefined) : undefined;
      if (data?.needsVerification) {
        router.push({ pathname: '/verify-email', params: { email: email.trim().toLowerCase() } });
      } else {
        setServerError(getErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const notice = params.notice ? notices[params.notice] : undefined;

  return (
    <Screen>
      <AuthHeader title="Welcome back" subtitle="Log in to your Hercey account" showBack={false} />

      {notice && !serverError ? <Notice type="success" message={notice} /> : null}
      {serverError ? <Notice type="error" message={serverError} /> : null}

      <TextField
        label="Email"
        icon="mail-outline"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={passwordRef}
        label="Password"
        icon="lock-closed-outline"
        placeholder="Your password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        isPassword
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={onSubmit}
      />

      <View style={styles.row}>
        <Checkbox label="Remember me" checked={rememberMe} onChange={setRememberMe} />
        <Pressable
          onPress={() => router.push({ pathname: '/forgot-password', params: { email: email.trim() } })}
          hitSlop={8}
          accessibilityRole="link"
        >
          <AppText variant="label" color={colors.primaryDark}>
            Forgot password?
          </AppText>
        </Pressable>
      </View>

      <Button title="Log in" onPress={onSubmit} loading={isSubmitting} style={styles.submit} />

      <View style={styles.footer}>
        <AppText color={colors.textMuted}>New to Hercey?</AppText>
        <Pressable onPress={() => router.push('/register')} hitSlop={8} accessibilityRole="link">
          <AppText variant="label" color={colors.primaryDark}>
            Create an account
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  submit: { marginBottom: spacing.lg },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs, marginTop: 'auto', paddingTop: spacing.md },
});
