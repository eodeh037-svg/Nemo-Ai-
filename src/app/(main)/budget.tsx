import { Pressable, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';

import { C, s } from '@/constants/design';
import { categories } from '@/constants/data';
import { Nemo } from '@/components/Nemo';
import { ScreenHeader, UpcomingCommitments } from '@/components/common';
import { Button, LinkButton, Progress, SectionTitle, T } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

export default function BudgetScreen() {
  const {
    categoryTotals,
    limits,
    spent,
    limit,
    percent,
    available,
    income,
    visible,
    openModal,
  } = useNemo();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const twoCols = width >= 1024;

  return (
    <View style={{ gap: 16 }}>
      <ScreenHeader
        view="Budget"
        action={<Button variant="secondary" onPress={() => openModal('limits')}>Edit limits</Button>}
      />

      <View style={[s.panel, { padding: 20 }]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
          <View>
            <T size={14} color={C.muted}>Monthly plan</T>
            <T display size={width >= 640 ? 32 : 27} weight={800} letterSpacing={-1.6} style={{ marginTop: 4 }}>
              {visible(spent)} spent
            </T>
            <T size={14} color={C.muted} style={{ marginTop: 6 }}>
              of {visible(limit)} planned · {percent}% used
            </T>
          </View>
          <T display size={width >= 640 ? 32 : 27} weight={800} color={percent >= 90 ? '#9b6421' : '#2c654f'}>
            {percent}%
          </T>
        </View>
        <View style={{ marginTop: 16 }}>
          <Progress value={percent} color={percent >= 90 ? '#b77a27' : '#358069'} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20, marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: C.line }}>
          <View style={{ minWidth: 130, flexGrow: 1 }}>
            <T size={14} color={C.muted}>Income</T>
            <T size={14} weight={700} style={{ marginTop: 4 }}>{visible(income)}</T>
          </View>
          <View style={{ minWidth: 130, flexGrow: 1 }}>
            <T size={14} color={C.muted}>Available to spend</T>
            <T size={14} weight={700} style={{ marginTop: 4 }}>{visible(available)}</T>
          </View>
        </View>
      </View>

      <View style={{ flexDirection: twoCols ? 'row' : 'column', gap: 16 }}>
        <View style={[s.panel, { flex: twoCols ? 1.35 : undefined, padding: 16 }]}>
          <SectionTitle
            title="Category limits"
            subtitle="Tap a category to adjust its monthly limit"
            action={<LinkButton onPress={() => openModal('limits')}>Edit all</LinkButton>}
          />
          <View style={{ gap: 10 }}>
            {categories.map((category, index) => {
              const categorySpent = categoryTotals[index] ?? 0;
              const categoryLimit = limits[index] ?? 0;
              const used = categoryLimit > 0 ? Math.round((categorySpent / categoryLimit) * 100) : categorySpent > 0 ? 100 : 0;
              return (
                <Pressable
                  key={category.name}
                  accessibilityRole="button"
                  onPress={() => openModal('limits')}
                  style={({ hovered }: any) => [
                    {
                      minHeight: 76,
                      width: '100%',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: C.line,
                      backgroundColor: C.white,
                      padding: 12,
                    },
                    hovered && { borderColor: '#9bc8b5', backgroundColor: C.paper },
                  ]}
                >
                  <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: `${category.color}1f` }}>
                    <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: category.color }} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <T size={14} weight={700}>{category.name}</T>
                      <T size={14} weight={700} color={used >= 90 ? '#9b6421' : C.muted}>{used}%</T>
                    </View>
                    <View style={{ marginTop: 8 }}>
                      <Progress value={used} color={used >= 90 ? '#b77a27' : category.color} />
                    </View>
                    <T size={14} color={C.muted} style={{ marginTop: 6 }}>
                      {visible(categorySpent)} of {visible(categoryLimit)}
                    </T>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ flex: twoCols ? 1 : undefined, gap: 16 }}>
          <View style={[s.panel, { padding: 16 }]}>
            <SectionTitle title="Upcoming commitments" subtitle="Already on your monthly plan" />
            <UpcomingCommitments />
          </View>
          <View style={[s.panel, { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, backgroundColor: '#edf7ef' }]}>
            <Nemo mood={percent >= 90 ? 'concerned' : 'helping'} size={92} style={{ flexShrink: 0 }} />
            <View style={{ flex: 1 }}>
              <T size={14} weight={700}>Nemo’s budget note</T>
              <T size={14} color={C.muted} style={{ marginTop: 4 }}>
                {percent >= 90
                  ? 'You are close to your plan. Review the largest category before adding new spending.'
                  : 'Your plan has room. Keep checking in as the month goes on.'}
              </T>
              <LinkButton onPress={() => router.push('/nemo-ai')}>Ask Nemo</LinkButton>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
