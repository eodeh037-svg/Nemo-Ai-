import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C } from '@/constants/design';
import { nav, plans } from '@/constants/data';
import { GlobalSheet } from '@/components/GlobalSheet';
import { Icon } from '@/components/Icon';
import { Brand, LinkButton, T, Toast } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

export function AppShell({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { view, unread, setUnread, openModal, profile, toast, isAuthPreview, setAuthPreview } = useNemo();
  const router = useRouter();
  const pathname = usePathname();
  const goHome = () => {
    setAuthPreview(false);
    router.push('/');
  };
  const desktop = Platform.OS === 'web' && width >= 1024;
  // The chat screen owns its own scroll (the message list). Nesting it inside
  // this page ScrollView causes Android to steal upward swipes from the inner
  // message list, so the conversation cannot be scrolled through.
  const isChatRoute = pathname === '/nemo-ai';
  const profileName = profile?.name ?? 'Guest';
  const wide = width >= 1280;
  const sidebarWidth = wide ? 242 : 226;
  const horizontal = width >= 1280 ? 32 : width >= 640 ? 28 : 16;

  const desktopNavButton = (item: (typeof nav)[number] | (typeof plans)[number]) => {
    const active = view === item.label;
    return (
      <Pressable
        key={item.label}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={() => router.push(item.route)}
        style={({ hovered, pressed }: any) => [
          {
            minHeight: 44,
            width: '100%',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            borderRadius: 12,
            paddingHorizontal: 12,
          },
          active && { backgroundColor: '#def1e6' },
          !active && hovered && { backgroundColor: C.paper },
          pressed && { opacity: 0.8 },
        ]}
      >
        <View
          style={
            item.label === 'Nemo AI'
              ? {
                  width: 28,
                  height: 28,
                  marginLeft: -4,
                  borderRadius: 8,
                  backgroundColor: '#dff4e9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }
              : { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }
          }
        >
          <Icon name={item.icon} size={19} color={active ? C.forest : C.muted} />
        </View>
        <T size={14} weight={700} color={active ? C.forest : C.muted}>
          {item.label}
        </T>
        {active ? <View style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: 3, backgroundColor: '#38775e' }} /> : null}
      </Pressable>
    );
  };

  const mobileNavButton = (item: (typeof nav)[number] | (typeof plans)[number]) => {
    const active = view === item.label;
    return (
      <Pressable
        key={item.label}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={() => router.push(item.route)}
        style={({ pressed }: any) => [
          { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 8 },
          pressed && { opacity: 0.7 },
        ]}
      >
        <View
          style={
            item.label === 'Nemo AI'
              ? {
                  width: 24,
                  height: 24,
                  borderRadius: 8,
                  backgroundColor: '#dff4e9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }
              : { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }
          }
        >
          <Icon name={item.icon} size={18} color={active ? C.forest : C.muted} />
        </View>
        <T size={12} weight={700} color={active ? C.forest : C.muted}>
          {item.label}
        </T>
      </Pressable>
    );
  };

  const initials = profileName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      {desktop ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            width: sidebarWidth,
            zIndex: 20,
            backgroundColor: C.white,
            borderRightWidth: 1,
            borderRightColor: C.line,
            paddingHorizontal: wide ? 20 : 16,
            paddingTop: 24 + insets.top,
            paddingBottom: 24,
          }}
        >
          <Brand onPress={goHome} style={{ marginBottom: 40, paddingHorizontal: 8, gap: 10 }} />
          <T size={12} weight={700} color={C.muted} letterSpacing={1.68} style={{ marginBottom: 8, paddingHorizontal: 12 }}>
            WORKSPACE
          </T>
          <View style={{ gap: 4 }}>{nav.map(desktopNavButton)}</View>
          <T size={12} weight={700} color={C.muted} letterSpacing={1.68} style={{ marginTop: 32, marginBottom: 8, paddingHorizontal: 12 }}>
            FINANCIAL TOOLS
          </T>
          <View style={{ gap: 4 }}>{plans.map(desktopNavButton)}</View>
          <View
            style={{
              marginTop: 'auto',
              borderRadius: 18,
              borderWidth: 1,
              borderColor: '#dcebe0',
              backgroundColor: '#eff7ef',
              padding: 14,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#d9eee0', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="spark" size={17} color={C.forest} />
              </View>
              <T size={14} weight={700}>Little steps, big change.</T>
            </View>
            <T size={14} color={C.muted} style={{ marginTop: 8, lineHeight: 20 }}>
              Small money habits add up.
            </T>
            <LinkButton onPress={() => router.push('/nemo-ai')}>Ask Nemo</LinkButton>
          </View>
        </View>
      ) : null}

      <View style={{ flex: 1, marginLeft: desktop ? sidebarWidth : 0 }}>
        <View
          style={{
            borderBottomWidth: 1,
            borderBottomColor: C.line,
            backgroundColor: 'rgba(255,255,255,0.9)',
            paddingTop: insets.top,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 1440,
              height: 68,
              alignSelf: 'center',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              paddingHorizontal: horizontal,
            }}
          >
            {desktop ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T size={14} color={C.muted}>Workspace</T>
                <Icon name="right" size={13} color={C.muted} />
                <T size={14} weight={700}>{view === 'Home' ? 'Overview' : view}</T>
              </View>
            ) : (
              <Brand onPress={goHome} />
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: width >= 640 ? 12 : 8 }}>
              {width >= 640 && isAuthPreview ? (
                <View style={{ borderRadius: 999, borderWidth: 1, borderColor: '#daebdf', backgroundColor: '#eef7ee', paddingHorizontal: 10, paddingVertical: 4 }}>
                  <T size={12} weight={700} color="#2b604c">PREVIEW</T>
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={unread ? 'Notifications, unread' : 'Notifications'}
                onPress={() => {
                  setUnread(false);
                  openModal('notifications');
                }}
                style={({ hovered }: any) => [
                  {
                    position: 'relative',
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: C.line,
                    backgroundColor: C.white,
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                  hovered && { backgroundColor: C.paper },
                ]}
              >
                <Icon name="bell" size={19} color={C.ink} />
                {unread ? (
                  <View style={{ position: 'absolute', top: 8, right: 10, width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: C.white, backgroundColor: '#d9a445' }} />
                ) : null}
              </Pressable>
              {width >= 640 ? <View style={{ width: 1, height: 32, backgroundColor: C.line }} /> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open profile"
                onPress={() => router.push('/profile')}
                style={({ hovered }: any) => [
                  { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 4 },
                  hovered && { backgroundColor: C.paper },
                ]}
              >
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#e2efe3', alignItems: 'center', justifyContent: 'center' }}>
                  <T size={12} weight={800} color={C.forest}>{initials}</T>
                </View>
                {width >= 640 ? <T size={14} weight={700}>{profileName.split(' ')[0]}</T> : null}
                {width >= 640 ? <Icon name="down" size={14} color={C.muted} /> : null}
              </Pressable>
            </View>
          </View>
        </View>

        {isChatRoute ? (
          <View
            style={{
              flex: 1,
              width: '100%',
              maxWidth: 1440,
              alignSelf: 'center',
              paddingHorizontal: horizontal,
              paddingTop: 16,
              paddingBottom: desktop ? 16 : 88 + insets.bottom,
            }}
          >
            {children}
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              width: '100%',
              maxWidth: 1440,
              alignSelf: 'center',
              paddingHorizontal: horizontal,
              paddingTop: 24,
              paddingBottom: desktop ? 40 : 112 + insets.bottom,
            }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        )}
      </View>

      {!desktop ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 20,
            flexDirection: 'row',
            gap: 4,
            borderTopWidth: 1,
            borderTopColor: C.line,
            backgroundColor: C.white,
            paddingHorizontal: 8,
            paddingTop: 4,
            paddingBottom: Math.max(5, insets.bottom),
          }}
        >
          {nav.map(mobileNavButton)}
        </View>
      ) : null}

      <Toast message={toast} desktop={desktop} />
      <GlobalSheet />
    </View>
  );
}
