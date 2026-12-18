import type { ReactNode } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';

import { C, s } from '@/constants/design';
import { Icon } from '@/components/Icon';
import { ScreenHeader } from '@/components/common';
import { T } from '@/components/ui';
import type { Profile } from '@/constants/data';
import { useNemo } from '@/context/NemoContext';

function SettingCard({
  icon,
  label,
  description,
  onPress,
}: {
  icon: string;
  label: string;
  description: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ hovered, pressed }: any) => [
        s.panel,
        { minHeight: 86, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
        hovered && { borderColor: '#9bc8b5' },
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={19} color={C.forest} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T size={14} weight={700}>{label}</T>
        <T size={14} color={C.muted} numberOfLines={2}>{description}</T>
      </View>
      <Icon name="right" size={16} color={C.muted} />
    </Pressable>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <T size={12} weight={800} color="#39705b" letterSpacing={1.68}>{title}</T>
      {children}
    </View>
  );
}

export default function ProfileScreen() {
  const {
    profile,
    setDraft,
    openModal,
    visible,
    profileDraft,
    go,
    hidden,
    settings,
    currencyCode,
    isAuthPreview,
  } = useNemo();
  const { width } = useWindowDimensions();
  const twoCols = width >= 768;
  const initials = profile?.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');

  return (
    <View style={{ gap: 16 }}>
      <ScreenHeader view="Profile" />

      <View style={[s.panel, { padding: 20 }]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 66, height: 66, borderRadius: 33, backgroundColor: '#dceee0', alignItems: 'center', justifyContent: 'center' }}>
            <T display size={23} weight={800} color={C.forest}>{initials}</T>
          </View>
          <View style={{ flex: 1, minWidth: 160 }}>
            <T display size={22} weight={800}>{profile?.name}</T>
            <T size={14} color={C.muted}>{profile?.email}</T>
          </View>
          <View style={{ borderRadius: 999, borderWidth: 1, borderColor: '#daebdf', backgroundColor: '#eef7ee', paddingHorizontal: 10, paddingVertical: 4 }}>
            {isAuthPreview ? (
              <T size={12} weight={800} color="#2b604c">DEMO SESSION</T>
            ) : (
              <T size={12} weight={800} color="#2b604c">Your profile is ready</T>
            )}
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: C.line, marginVertical: 16 }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
          {[
            { label: 'Monthly income', value: profile?.income },
            { label: 'Monthly expenses', value: profile?.expenses },
            { label: 'Savings allocation', value: profile?.savings },
          ].map((item) => (
            <View key={item.label} style={{ minWidth: 140, flexGrow: 1 }}>
              <T size={14} color={C.muted}>{item.label}</T>
              <T size={14} weight={700} style={{ marginTop: 4 }}>
                {item.value !== undefined && item.value !== null ? visible(item.value) : '—'}
              </T>
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: twoCols ? 'row' : 'column', gap: 16 }}>
        <View style={{ flex: 1 }}>
          <Group title="YOUR DETAILS">
            <View style={{ gap: 10 }}>
              <SettingCard
                icon="user"
                label="Personal information"
                description="Update your name and email address."
                onPress={() => {
                  setDraft(profile ? { ...profile, name: profile.name, email: profile.email } : { name: '', email: '', income: 0, expenses: 0, savings: 0, employment: '', frequency: 'monthly', commitments: '', difficulty: '', priority: '' });
                  openModal('personal information');
                }}
              />
              <SettingCard
                icon="wallet"
                label="Financial profile"
                description="Adjust income, expenses, and savings."
                onPress={() => {
                  setDraft(profile ? profile : { name: '', email: '', income: 0, expenses: 0, savings: 0, employment: '', frequency: 'monthly', commitments: '', difficulty: '', priority: '' });
                  openModal('financial profile');
                }}
              />
              <SettingCard
                icon="bell"
                label="Notification settings"
                description={`Bill reminders ${settings.reminders ? 'on' : 'off'} · weekly insights ${settings.insights ? 'on' : 'off'}.`}
                onPress={() => openModal('notification settings')}
              />
            </View>
          </Group>
        </View>
        <View style={{ flex: 1 }}>
          <Group title="SESSION & PRIVACY">
            <View style={{ gap: 10 }}>
              <SettingCard
                icon="lock"
                label="Security settings"
                description={hidden ? 'Balances are hidden.' : 'Hide or reveal dashboard balances.'}
                onPress={() => openModal('security settings')}
              />
              <SettingCard
                icon="people"
                label="Account management"
                description="Preview the welcome, sign-in, and recovery screens."
                onPress={() => openModal('account')}
              />
              <SettingCard
                icon="spark"
                label="Find an advisor"
                description="Explore sample finance specialists."
                onPress={() => go('Find an advisor')}
              />
            </View>
          </Group>
        </View>
      </View>

      <View style={[s.panel, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: '#edf7ef' }]}>
        <Icon name="lock" size={18} color={C.forest} />
        <T size={14} color={C.muted} style={{ flex: 1 }}>
          Transaction edits are local to this session. Your saved financial profile uses {currencyCode}; amounts below are shown in that currency without conversion. Savings shown: {visible(profile?.savings ?? 0)}.
        </T>
      </View>
    </View>
  );
}
