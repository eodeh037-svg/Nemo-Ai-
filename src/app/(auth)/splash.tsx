import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { AuthCard } from '@/components/AuthCard';
import { Nemo } from '@/components/Nemo';
import { Button, T } from '@/components/ui';
import { C } from '@/constants/design';

export default function SplashScreen() {
  const router = useRouter();

  return (
    <AuthCard>
      <View style={{ alignItems: 'center' }}>
        <View
          style={{
            width: '100%',
            minHeight: 200,
            borderRadius: 24,
            backgroundColor: C.illustration,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 8,
          }}
        >
          <Nemo size={200} />
        </View>
        <T display size={30} weight={800} style={{ marginTop: 24, textAlign: 'center' }}>
          Meet Nemo AI
        </T>
        <T size={17} weight={700} color={C.forest} style={{ marginTop: 8, textAlign: 'center' }}>
          Your personal finance companion.
        </T>
        <T size={15} color={C.muted} style={{ marginTop: 12, textAlign: 'center', lineHeight: 22 }}>
          Take control of your money, understand your spending, build better savings habits, and make
          smarter financial decisions with AI.
        </T>
        <Button style={{ width: '100%', marginTop: 24 }} onPress={() => router.push('/welcome')}>
          Continue
        </Button>
        <Button variant="secondary" style={{ width: '100%', marginTop: 8 }} onPress={() => router.push('/sign-in')}>
          Sign in
        </Button>
      </View>
    </AuthCard>
  );
}
