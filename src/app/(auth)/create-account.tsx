import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthCard } from '@/components/AuthCard';
import { Button, Field, Input, LinkButton, T } from '@/components/ui';
import { C } from '@/constants/design';
import { baseProfile } from '@/constants/data';
import { useNemo } from '@/context/NemoContext';
import { apiErrorMessage } from '@/lib/api';

const emailLooksValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export default function CreateAccountScreen() {
  const {
    announce,
    setDraft,
    setStep,
    authBusy,
    authError,
    clearAuthError,
    isAuthPreview,
    register,
    resetFinancialDraft,
  } = useNemo();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    if (authBusy) return;

    setError('');
    clearAuthError();

    if (!name.trim()) {
      announce('Enter your full name.');
      return;
    }
    if (!emailLooksValid(email)) {
      announce('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      announce('Password must be at least 8 characters.');
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (isAuthPreview) {
      setDraft({ ...baseProfile, name: cleanName, email: cleanEmail });
      resetFinancialDraft();
      setStep(0);
      router.push('/onboarding');
      return;
    }

    try {
      // AuthGate routes new users to onboarding once the session is active.
      await register({ name: cleanName, email: cleanEmail, password });
    } catch (submitError) {
      setError(apiErrorMessage(submitError));
    }
  };

  const message = error || authError;

  return (
    <AuthCard>
      <View>
        <T display size={24} weight={800}>
          Create account
        </T>
        <T size={14} color={C.muted} style={{ marginTop: 12, marginBottom: 12 }}>
          Create your free account to start tracking your finances with Nemo.
        </T>
        <View style={{ gap: 12 }}>
          <Field label="Full name">
            <Input
              value={name}
              onChangeText={(value) => {
                setName(value);
                setError('');
                clearAuthError();
              }}
              placeholder="Adaeze Okafor"
              autoCapitalize="words"
              editable={!authBusy}
            />
          </Field>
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
            {authBusy ? 'Creating account…' : 'Create account'}
          </Button>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
          <LinkButton onPress={() => router.push('/sign-in')}>Back to sign in</LinkButton>
        </View>
      </View>
    </AuthCard>
  );
}
