import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthCard } from '@/components/AuthCard';
import { Nemo } from '@/components/Nemo';
import { Button, T } from '@/components/ui';
import { C } from '@/constants/design';

export default function WelcomeScreen() {
  const router = useRouter();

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
        <Button style={{ width: '100%', marginTop: 24 }} onPress={() => router.push('/create-account')}>
          Get started
        </Button>
        <Button variant="secondary" style={{ width: '100%', marginTop: 8 }} onPress={() => router.push('/sign-in')}>
          Sign in
        </Button>
      </View>
    </AuthCard>
  );
}
