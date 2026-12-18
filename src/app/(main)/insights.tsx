import { View, useWindowDimensions } from 'react-native';

import { C, s } from '@/constants/design';
import { monthName } from '@/constants/data';
import { Icon } from '@/components/Icon';
import { Nemo } from '@/components/Nemo';
import { BreakdownSection, CashFlowSection } from '@/components/charts';
import { ScreenHeader } from '@/components/common';
import { LinkButton, Select, SectionTitle, T } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

export default function InsightsScreen() {
  const {
    isCurrent,
    tx,
    profile,
    income,
    spent,
    categoryTotals,
    slice,
    setSlice,
    week,
    setWeek,
    period,
    setPeriod,
    visible,
    firstGoal,
    savings,
    go,
  } = useNemo();
  const { width } = useWindowDimensions();
  const twoCols = width >= 1024;
  const smallCols = width >= 640;

  const weekly = isCurrent
    ? Array.from({ length: 4 }, (_, i) =>
        tx
          .filter((item) => Math.min(3, Math.floor((Number(item.date.slice(-2)) - 1) / 7)) === i)
          .reduce<[number, number]>(
            ([inc, exp], item) => [inc + Math.max(0, item.amount), exp + Math.max(0, -item.amount)],
            [0, 0],
          ),
      )
    : [0.17, 0.28, 0.24, 0.31].map((value) => [Math.round((income ?? 0) * value), Math.round(spent * value)] as [number, number]);

  const currentIncome = (profile?.income ?? 0) + tx.filter((item) => item.amount > 0 && item.id !== 3).reduce((sum, item) => sum + item.amount, 0);
  const currentExpenses = tx.filter((item) => item.amount < 0).reduce((sum, item) => sum - item.amount, 0);
  const previousExpenses = isCurrent && tx.length > 0
    ? tx.filter((item) => {
        const itemMonth = Number(item.date.slice(-2));
        const currentMonth = period;
        return itemMonth !== currentMonth;
      }).reduce((sum, item) => sum + Math.max(0, -item.amount), 0)
    : null;

  const picker = (
    <View style={[s.secondary, { position: 'relative', paddingHorizontal: 12 }]}>
      <Icon name="date" size={17} color={C.ink} />
      <View style={{ minWidth: 130 }}>
        <Select
          value={String(period)}
          options={[monthName(), monthName(1)]}
          onChange={(value) => {
            setPeriod(Number(value));
            setSlice(-1);
            setWeek(-1);
          }}
          accessibilityLabel="Insights month"
          style={{ minHeight: 28, borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0 }}
        />
      </View>
      <View style={{ position: 'absolute', right: 12, pointerEvents: 'none' }}>
        <Icon name="down" size={14} color={C.ink} />
      </View>
    </View>
  );

  return (
    <View style={{ gap: 16 }}>
      <ScreenHeader view="Insights" action={picker} />
      <View style={{ flexDirection: twoCols ? 'row' : 'column', gap: 16 }}>
        <View style={{ flex: twoCols ? 1 : undefined }}>
          <CashFlowSection weekly={weekly} isCurrent={isCurrent} week={week} setWeek={setWeek} visible={visible} />
        </View>
        <View style={{ flex: twoCols ? 1 : undefined }}>
          <BreakdownSection
            totals={categoryTotals}
            spent={spent ?? 0}
            slice={slice}
            setSlice={setSlice}
            visible={visible}
            onDetails={() => go('Activity')}
          />
        </View>
      </View>

      <View style={{ flexDirection: smallCols ? 'row' : 'column', gap: 16 }}>
        <View style={[s.panel, { flex: 1, padding: 20 }]}>
          <SectionTitle title="Monthly comparison" subtitle={`${monthName(0)} vs ${monthName(1)}`} />
          <T size={14} color={C.muted}>
            Current income: <T size={14} weight={700}>{visible(currentIncome ?? 0)}</T>
          </T>
          <T size={14} color={C.muted} style={{ marginTop: 8 }}>
            Previous: <T size={14} weight={700}>{visible(income ?? 280000)}</T>
          </T>
          <T size={14} color={C.muted} style={{ marginTop: 12 }}>
            Current expenses: <T size={14} weight={700}>{visible(currentExpenses)}</T>
          </T>
          <T size={14} color={C.muted} style={{ marginTop: 8 }}>
            Previous: <T size={14} weight={700}>{previousExpenses !== null ? visible(previousExpenses) : 'Previous month data unavailable'}</T>
          </T>
        </View>
        <View style={[s.panel, { flex: 1, padding: 20 }]}>
          <SectionTitle title="Savings outlook" subtitle="Plan a pace you can stick to" />
          <T size={14} color={C.muted}>
            {firstGoal && savings > 0
              ? `At ${visible(savings)} per month, ${firstGoal.name.toLowerCase()} could reach its target in ${Math.ceil(Math.max(0, firstGoal.target - firstGoal.saved) / savings)} months.`
              : 'Set a monthly savings amount and a goal to see a projection.'}
          </T>
          <LinkButton onPress={() => go('Savings goals')}>Explore savings goals</LinkButton>
        </View>
      </View>

      <View style={[s.panel, { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#edf7ef', padding: 20 }]}>
        <Nemo mood="thinking" size={80} style={{ flexShrink: 0 }} />
        <View style={{ flex: 1 }}>
          <T size={14} weight={700}>One small move</T>
          <T size={14} color={C.muted}>Review flexible spending before adjusting your savings plan.</T>
          <LinkButton onPress={() => go('Nemo AI')}>Ask Nemo for ideas</LinkButton>
        </View>
      </View>
    </View>
  );
}