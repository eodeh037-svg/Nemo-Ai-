import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthCard } from '@/components/AuthCard';
import { Button, Field, Input, LinkButton, T } from '@/components/ui';
import { C } from '@/constants/design';
import { useNemo } from '@/context/NemoContext';
import { apiErrorMessage } from '@/lib/api';

const emailLooksValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export default function SignInScreen() {
  const {
    announce,
    authBusy,
    authError,
    clearAuthError,
    isAuthPreview,
    setAuthPreview,
    signIn,
  } = useNemo();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    if (authBusy) return;

    setError('');
    clearAuthError();

    if (!emailLooksValid(email)) {
      announce('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      announce('Password must be at least 8 characters.');
      return;
    }

    if (isAuthPreview) {
      setAuthPreview(false);
      router.push('/');
      announce('You’re exploring Nemo. Create an account to save your progress.');
      return;
    }

    try {
      // AuthGate is the single source of truth for post-auth routing.
      await signIn({ email: email.trim(), password });
    } catch (submitError) {
      setError(apiErrorMessage(submitError));
    }
  };

  const message = error || authError;

  return (
    <AuthCard>
      <View>
        <T display size={24} weight={800}>
          Sign in
        </T>
        <T size={14} color={C.muted} style={{ marginTop: 12, marginBottom: 12 }}>
          Welcome back! Sign in to continue managing your finances with Nemo.
        </T>
        <View style={{ gap: 12 }}>
          <Field label="Email">
            <Input
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setError('');
                clearAuthError();
              }}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!authBusy}
            />
          </Field>
          <Field label="Password">
            <Input
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError('');
                clearAuthError();
              }}
              placeholder="At least 8 characters"
              secureTextEntry
              autoCapitalize="none"
              editable={!authBusy}
            />
          </Field>
          {message ? <T size={13} color={C.danger}>{message}</T> : null}
          <Button disabled={authBusy} onPress={submit}>
            {authBusy ? 'Signing in…' : 'Sign in'}
          </Button>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
          <LinkButton onPress={() => router.push('/create-account')}>Create account</LinkButton>
        </View>
      </View>
    </AuthCard>
  );
}
