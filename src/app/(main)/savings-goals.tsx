import { View, useWindowDimensions } from 'react-native';

import { C, s } from '@/constants/design';
import { Nemo } from '@/components/Nemo';
import { ScreenHeader } from '@/components/common';
import { Button, Progress, SectionTitle, T } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

const longDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

export default function SavingsGoalsScreen() {
  const { goals, goalIndex, setGoalIndex, removeGoalRecord, openModal, visible, profile, announce } = useNemo();
  const { width } = useWindowDimensions();
  const twoCols = width >= 768;
  const totalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0);
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0);
  const overall = totalTarget ? Math.round((totalSaved / totalTarget) * 100) : 0;

  return (
    <View style={{ gap: 16 }}>
      <ScreenHeader
        view="Savings goals"
        action={<Button onPress={() => openModal('new goal')}>New goal</Button>}
      />

      <View style={[s.panel, { padding: 20 }]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
          <View>
            <T size={14} color={C.muted}>Total saved</T>
            <T display size={width >= 640 ? 32 : 27} weight={800} letterSpacing={-1.6} style={{ marginTop: 4 }}>
              {visible(totalSaved)}
            </T>
            <T size={14} color={C.muted} style={{ marginTop: 6 }}>
              of {visible(totalTarget)} across {goals.length} goal{goals.length === 1 ? '' : 's'}
            </T>
          </View>
          <T display size={width >= 640 ? 32 : 27} weight={800} color="#2c654f">{overall}%</T>
        </View>
        <View style={{ marginTop: 16 }}>
          <Progress value={overall} color="#78b39d" />
        </View>
        <T size={14} color={C.muted} style={{ marginTop: 12 }}>
          Planned savings this month: {visible(profile?.savings ?? 0)}. Recording progress never moves real money.
        </T>
      </View>

      <SectionTitle title="Your goals" subtitle="Choose a goal, then log a contribution" />

      {goals.length ? (
        <View style={{ flexDirection: twoCols ? 'row' : 'column', flexWrap: twoCols ? 'wrap' : 'nowrap', gap: 16 }}>
          {goals.map((goal, index) => {
            const progress = goal.target ? Math.min(100, Math.round((goal.saved / goal.target) * 100)) : 0;
            const active = goalIndex === index;
            const remaining = Math.max(0, goal.target - goal.saved);
            return (
              <View
                key={`${goal.name}-${index}`}
                style={[
                  s.panel,
                  {
                    padding: 18,
                    gap: 14,
                    flexGrow: 1,
                    flexBasis: twoCols ? '46%' : '100%',
                    minWidth: 0,
                    borderColor: active ? '#9bc8b5' : C.line,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T display size={19} weight={800} numberOfLines={1}>{goal.name}</T>
                    <T size={14} color={C.muted} style={{ marginTop: 4 }}>Target date · {longDate(goal.date)}</T>
                  </View>
                  <T display size={19} weight={800} color="#2c654f">{progress}%</T>
                </View>
                <Progress value={progress} color="#78b39d" />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                  <T size={14} color={C.muted}>{visible(goal.saved)} saved</T>
                  <T size={14} color={C.muted}>{visible(goal.target)} target</T>
                </View>
                <View style={{ height: 1, backgroundColor: C.line }} />
                <T size={14} color={C.muted}>{remaining ? `${visible(remaining)} to go.` : 'Target reached. Nicely done!'}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Button
                    style={{ flexGrow: 1, minWidth: 140 }}
                    onPress={() => {
                      setGoalIndex(index);
                      openModal('add savings');
                    }}
                  >
                    Add savings
                  </Button>
                  <Button
                    variant="secondary"
                    style={{ flexGrow: 1, minWidth: 140 }}
                    onPress={() => {
                      void removeGoalRecord(index).then((removed) => {
                        if (!removed) return;
                        setGoalIndex(0);
                        announce('Savings goal removed.');
                      });
                    }}
                  >
                    Remove
                  </Button>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={[s.panel, { alignItems: 'center', padding: 24, gap: 8 }]}>
          <Nemo mood="sleeping" size={144} />
          <T size={14} weight={700}>No goals yet</T>
          <T size={14} color={C.muted}>Create a named goal to start tracking progress.</T>
          <Button onPress={() => openModal('new goal')}>Create your first goal</Button>
        </View>
      )}

      <View style={[s.panel, { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, backgroundColor: '#edf7ef' }]}>
        <Nemo mood="celebrating" size={96} style={{ flexShrink: 0 }} />
        <View style={{ flex: 1 }}>
          <T size={14} weight={700}>Small amounts count</T>
          <T size={14} color={C.muted} style={{ marginTop: 4 }}>
            Log what you set aside. Nemo keeps your numbers consistent across your dashboard and insights.
          </T>
        </View>
      </View>
    </View>
  );
}