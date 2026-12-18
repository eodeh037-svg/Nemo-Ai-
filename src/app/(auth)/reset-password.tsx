import { useState } from 'react';
import { View } from 'react-native';

import { AuthCard } from '@/components/AuthCard';
import { Button, Field, Input, LinkButton, T } from '@/components/ui';
import { C } from '@/constants/design';
import { useNemo } from '@/context/NemoContext';

const emailLooksValid = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export default function ResetPasswordScreen() {
  const { go, announce } = useNemo();
  const [email, setEmail] = useState('');

  const submit = () => {
    if (!emailLooksValid(email)) {
      announce('Enter a valid email address.');
      return;
    }
    go('Sign in');
    announce('Recovery flow previewed. No email was sent.');
  };

  return (
    <AuthCard>
      <View>
        <T display size={24} weight={800}>
          Reset password
        </T>
        <T size={14} color={C.muted} style={{ marginTop: 12, marginBottom: 12 }}>
          Demo only. No account is created and no email is sent. Use sample credentials.
        </T>
        <View style={{ gap: 12 }}>
          <Field label="Email">
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Field>
          <Button onPress={submit}>Preview reset request</Button>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
          <LinkButton onPress={() => go('Sign in')}>Back to sign in</LinkButton>
        </View>
      </View>
    </AuthCard>
  );
}
