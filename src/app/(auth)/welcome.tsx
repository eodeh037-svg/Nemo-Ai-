import { View } from 'react-native';

import { AuthCard } from '@/components/AuthCard';
import { Nemo } from '@/components/Nemo';
import { Button, T } from '@/components/ui';
import { C } from '@/constants/design';
import { useNemo } from '@/context/NemoContext';

export default function WelcomeScreen() {
  const { go } = useNemo();

  return (
    <AuthCard>
      <View style={{ alignItems: 'center' }}>
        <View
          style={{
            width: '100%',
            minHeight: 180,
            borderRadius: 24,
            backgroundColor: C.illustration,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Nemo size={192} />
        </View>
        <T display size={30} weight={800} style={{ marginTop: 24 }}>
          Meet Nemo AI
        </T>
        <T size={16} color={C.muted} style={{ marginTop: 8 }}>
          Your Smart Financial Companion.
        </T>
        <Button style={{ width: '100%', marginTop: 24 }} onPress={() => go('Create account')}>
          Get started
        </Button>
        <Button variant="secondary" style={{ width: '100%', marginTop: 8 }} onPress={() => go('Sign in')}>
          Sign in to the demo
        </Button>
      </View>
    </AuthCard>
  );
}
