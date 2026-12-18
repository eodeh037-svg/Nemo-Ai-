import { useEffect, type ReactNode } from 'react';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { AuthGate } from '@/components/AuthGate';
import { C } from '@/constants/design';
import { NemoProvider, useNemo } from '@/context/NemoContext';

SplashScreen.preventAutoHideAsync();

function AppContent({ fontsReady, children }: { fontsReady: boolean; children: ReactNode }) {
  const { authStatus } = useNemo();

  useEffect(() => {
    if (fontsReady && authStatus !== 'loading') SplashScreen.hideAsync();
  }, [authStatus, fontsReady]);

  if (!fontsReady || authStatus === 'loading') return null;

  return <AuthGate>{children}</AuthGate>;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Manrope_400Regular: require('@expo-google-fonts/manrope/400Regular/Manrope_400Regular.ttf'),
    Manrope_500Medium: require('@expo-google-fonts/manrope/500Medium/Manrope_500Medium.ttf'),
    Manrope_600SemiBold: require('@expo-google-fonts/manrope/600SemiBold/Manrope_600SemiBold.ttf'),
    Manrope_700Bold: require('@expo-google-fonts/manrope/700Bold/Manrope_700Bold.ttf'),
    Manrope_800ExtraBold: require('@expo-google-fonts/manrope/800ExtraBold/Manrope_800ExtraBold.ttf'),
    DMSans_400Regular: require('@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf'),
    DMSans_500Medium: require('@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf'),
    DMSans_600SemiBold: require('@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf'),
    DMSans_700Bold: require('@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf'),
  });

  return (
    <NemoProvider>
      <AppContent fontsReady={loaded || Boolean(error)}>
        <View style={{ flex: 1, backgroundColor: C.paper }}>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
        </View>
      </AppContent>
    </NemoProvider>
  );
}
