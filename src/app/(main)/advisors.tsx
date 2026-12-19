import { Pressable, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';

import { C, s } from '@/constants/design';
import { advisors } from '@/constants/data';
import { Icon } from '@/components/Icon';
import { Nemo } from '@/components/Nemo';
import { ScreenHeader } from '@/components/common';
import { LinkButton, T } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

export default function AdvisorsScreen() {
  const { setAdvisor, openModal } = useNemo();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const columns = width >= 1280 ? 3 : width >= 768 ? 2 : 1;

  return (
    <View style={{ gap: 16 }}>
      <ScreenHeader view="Find an advisor" />

      <View style={[s.panel, { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }]}>
        <Nemo mood="helping" size={100} style={{ flexShrink: 0 }} />
        <View style={{ flex: 1 }}>
          <T size={14} weight={700}>A guide for bigger decisions</T>
          <T size={14} color={C.muted} style={{ marginTop: 4 }}>
            Browse sample specialists by focus area. Listings are illustrative and no booking service is connected.
          </T>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {advisors.map((person, index) => (
          <Pressable
            key={person.name}
            accessibilityRole="button"
            onPress={() => {
              setAdvisor(index);
              openModal('advisor');
            }}
            style={({ hovered, pressed }: any) => [
              s.panel,
              {
                padding: 18,
                gap: 12,
                flexGrow: 1,
                flexBasis: `${100 / columns - 4}%`,
                minWidth: columns === 1 ? 0 : 260,
              },
              hovered && { borderColor: '#9bc8b5' },
              pressed && { opacity: 0.8 },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
                <T display size={16} weight={800} color={C.forest}>{person.initials}</T>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T size={14} weight={700} numberOfLines={1}>{person.name}</T>
                <T size={14} color={C.muted}>{person.experience}</T>
              </View>
              <Icon name="right" size={16} color={C.muted} />
            </View>
            <View style={{ borderRadius: 999, alignSelf: 'flex-start', backgroundColor: '#edf7ef', paddingHorizontal: 10, paddingVertical: 4 }}>
              <T size={12} weight={700} color="#2b604c">{person.role}</T>
            </View>
            <T size={14} color={C.muted}>{person.bio}</T>
            <T size={14} weight={700} color={C.link}>View details</T>
          </Pressable>
        ))}
      </View>

      <View style={[s.panel, { padding: 18 }]}>
        <T size={14} weight={700}>Need a second opinion first?</T>
        <T size={14} color={C.muted} style={{ marginTop: 4 }}>
          Nemo can summarise your numbers before you speak with anyone.
        </T>
        <LinkButton onPress={() => router.push('/nemo-ai')}>Ask Nemo a question</LinkButton>
      </View>
    </View>
  );
}
