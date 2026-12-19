import { Pressable, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';

import { C, s } from '@/constants/design';
import { prettyDate, screenIntro, type Tx } from '@/constants/data';
import { Icon } from '@/components/Icon';
import { Nemo } from '@/components/Nemo';
import { LinkButton, Progress, SectionTitle, T } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

export function ScreenHeader({ view, action }: { view: string; action?: React.ReactNode }) {
  const { width } = useWindowDimensions();
  return (
    <View style={{ marginBottom: 20, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
      <View>
        <T size={12} weight={800} color="#39705b" letterSpacing={1.68} style={{ marginBottom: 6 }}>
          YOUR MONEY WORKSPACE
        </T>
        <T display size={width >= 640 ? 40 : 31} weight={800} letterSpacing={-2.4} lineHeight={width >= 640 ? 45 : 35}>
          {view}
        </T>
        <T size={width >= 640 ? 15 : 14} color={C.muted} style={{ marginTop: 8 }}>
          {screenIntro[view]}
        </T>
      </View>
      {action}
    </View>
  );
}

export function ChooseCard({
  label,
  icon,
  onPress,
  subtitle,
  bgColor,
  fgColor,
}: {
  label: string;
  icon: string;
  onPress: () => void;
  subtitle: string;
  bgColor: string;
  fgColor: string;
}) {
  const { width } = useWindowDimensions();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ hovered, pressed }: any) => [
        s.panel,
        {
          minHeight: 76,
          minWidth: 0,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 12,
        },
        width >= 640 && { padding: 14 },
        hovered && { borderColor: '#9bc8b5' },
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: bgColor }}>
        <Icon name={icon} size={19} color={fgColor} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <T size={14} weight={700}>{label}</T>
        {width >= 1280 ? <T size={14} color={C.muted}>{subtitle}</T> : null}
      </View>
      {width >= 640 ? <Icon name="right" size={15} color={C.muted} /> : null}
    </Pressable>
  );
}

export function TransactionRows({ items, grouped = false }: { items: Tx[]; grouped?: boolean }) {
  const { setDetail, openModal, visible } = useNemo();
  if (!items.length) {
    return (
      <View style={{ alignItems: 'center', paddingVertical: 20, gap: 2 }}>
        <Nemo mood="sleeping" size={112} />
        <T size={14} weight={700}>No transactions found</T>
        <T size={14} color={C.muted}>Try changing your search or filters.</T>
      </View>
    );
  }
  return (
    <View>
      {items.map((item, index) => (
        <View key={item.id}>
          {grouped && (index === 0 || item.date !== items[index - 1].date) ? (
            <T size={14} weight={700} color={C.muted} style={{ paddingTop: 12 }}>{prettyDate(item.date)}</T>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setDetail(item);
              openModal('transaction detail');
            }}
            style={({ hovered }: any) => [
              { minHeight: 66, width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 8, paddingVertical: 8 },
              hovered && { backgroundColor: C.paper },
            ]}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: item.amount > 0 ? C.mint : '#f1f3ee',
              }}
            >
              <Icon
                name={item.amount > 0 ? 'in' : item.category === 'Transport' ? 'out' : 'bag'}
                size={18}
                color={item.amount > 0 ? C.forest : C.muted}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T size={14} weight={700} numberOfLines={1}>{item.name}</T>
              <T size={14} color={C.muted}>{item.category}</T>
            </View>
            <View>
              <T size={14} weight={700} color={item.amount > 0 ? '#25654e' : C.ink} style={{ textAlign: 'right' }}>
                {item.amount > 0 ? '+' : '−'}{visible(Math.abs(item.amount))}
              </T>
              {!grouped ? <T size={14} color={C.muted} style={{ textAlign: 'right' }}>{prettyDate(item.date)}</T> : null}
            </View>
            <Icon name="right" size={14} color={C.ink} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

export function UpcomingCommitments({ limit }: { limit?: number }) {
  const { upcoming, visible, openModal } = useNemo();
  const shown = limit ? upcoming.slice(0, limit) : upcoming;
  return (
    <>
      {shown.length ? (
        shown.map((bill) => (
          <View key={bill.name} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <View>
              <T size={14} weight={700}>{bill.name}</T>
              <T size={14} color={C.muted}>{prettyDate(bill.date)}</T>
            </View>
            <T size={14} weight={700}>{visible(bill.amount)}</T>
          </View>
        ))
      ) : (
        <T size={14} color={C.muted}>You’re all caught up.</T>
      )}
      {limit ? <LinkButton onPress={() => openModal('bills')}>View bills</LinkButton> : null}
    </>
  );
}

export function MonthlyPlan() {
  const { visible, spent, limit, percent, firstGoal } = useNemo();
  const router = useRouter();
  return (
    <View style={[s.panel, { padding: 16 }]}>
      <SectionTitle title="Monthly plan" subtitle="Small steps towards your big picture" action={<LinkButton onPress={() => router.push('/budget')}>View budget</LinkButton>} />
      <View style={{ gap: 16 }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="wallet" size={17} color={C.ink} />
              <T size={14} weight={700}>Budget utilization</T>
            </View>
            <T size={14} weight={700} color="#2c654f">{percent}%</T>
          </View>
          <Progress value={percent} color={percent >= 90 ? '#b77a27' : '#358069'} />
          <T size={14} color={C.muted}>{visible(spent)} of {visible(limit)} spent</T>
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="target" size={17} color={C.ink} />
              <T size={14} weight={700}>{firstGoal?.name ?? 'Savings progress'}</T>
            </View>
            <T size={14} weight={700} color="#2c654f">{firstGoal ? Math.round((firstGoal.saved / firstGoal.target) * 100) : 0}%</T>
          </View>
          <Progress value={firstGoal ? (firstGoal.saved / firstGoal.target) * 100 : 0} color="#78b39d" />
          <T size={14} color={C.muted} style={{ marginTop: 8 }}>
            {firstGoal ? `${visible(firstGoal.saved)} of ${visible(firstGoal.target)} saved` : 'Create your first savings goal.'}
          </T>
        </View>
      </View>
    </View>
  );
}
