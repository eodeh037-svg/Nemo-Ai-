import type { ReactNode } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, cardShadow } from '@/constants/design';
import { Brand, Toast } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

export function AuthCard({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { setAuthPreview, toast } = useNemo();
  const router = useRouter();
  const padding = width >= 640 ? 32 : 20;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }} edges={['top', 'right', 'bottom', 'left']}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 16,
          paddingTop: 16 + insets.top,
          paddingBottom: 16 + insets.bottom,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 448,
            alignSelf: 'center',
            borderRadius: 22,
            borderWidth: 1,
            borderColor: C.line,
            backgroundColor: C.white,
            padding,
            ...cardShadow,
          }}
        >
          <Brand
            onPress={() => {
              setAuthPreview(false);
              router.push('/');
            }}
            style={{ marginBottom: 16 }}
          />
          {children}
        </View>
      </ScrollView>
      <Toast message={toast} />
    </SafeAreaView>
  );
}
