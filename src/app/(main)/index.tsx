import { Pressable, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Ellipse, Svg } from 'react-native-svg';

import { C, cardShadow, s } from '@/constants/design';
import { monthName } from '@/constants/data';
import { Icon } from '@/components/Icon';
import { Nemo } from '@/components/Nemo';
import { BreakdownSection } from '@/components/charts';
import { ChooseCard, MonthlyPlan, TransactionRows, UpcomingCommitments } from '@/components/common';
import { LinkButton, Select, T } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

export default function DashboardScreen() {
  const {
    profile,
    openModal,
    hidden,
    setHidden,
    visible,
    available,
    income,
    spent,
    percent,
    period,
    setPeriod,
    setSlice,
    setWeek,
    monthSortedTx,
    categoryTotals,
    slice,
  } = useNemo();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const desktop = width >= 768;
  const heroSize = Math.min(55.2, Math.max(34.4, width * 0.05));
  // Show only the current month; monthName() is date-based so it rolls over automatically.
  const monthOptions = [monthName(0)];

  const monthPicker = (
    <View style={[s.secondary, { position: 'relative', minWidth: 168, paddingRight: 8 }]}>
      <Icon name="date" size={17} color={C.ink} />
      <View style={{ minWidth: 130 }}>
        <Select
          value={String(period)}
          options={monthOptions}
          onChange={(value) => {
            setPeriod(Number(value));
            setSlice(-1);
            setWeek(-1);
          }}
          accessibilityLabel="Dashboard month"
          style={{ minHeight: 28, borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0 }}
        />
      </View>
      <View style={{ position: 'absolute', right: 12, pointerEvents: 'none' }}>
        <Icon name="down" size={14} color={C.ink} />
      </View>
    </View>
  );

  return (
    <View style={{ gap: 20 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 4 }}>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#61a68b' }} />
            <T size={12} weight={800} color="#39705b" letterSpacing={1.68}>YOUR MONEY OVERVIEW</T>
          </View>
          <T display size={width >= 640 ? 40.8 : 31.2} weight={800} letterSpacing={-2.57} lineHeight={width >= 640 ? 46 : 35}>
            Hello, {(profile?.name ?? 'Welcome').split(' ')[0]}<T color="#568b73">.</T>
          </T>
          <T size={width >= 640 ? 15 : 14} color={C.muted} style={{ marginTop: 8 }}>
            Here’s how your money is looking this month.
          </T>
        </View>
        {monthPicker}
      </View>

      <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16 }}>
        <View
          style={{
            flex: desktop ? 1.78 : undefined,
            position: 'relative',
            isolation: 'isolate',
            overflow: 'hidden',
            borderRadius: 24,
            backgroundColor: '#113e32',
            padding: width >= 640 ? 24 : 20,
            ...cardShadow,
          }}
        >
          <Svg
            width={390}
            height={260}
            viewBox="0 0 390 260"
            style={{ position: 'absolute', top: -32, right: -28, zIndex: 0 }}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <Ellipse
                key={i}
                cx={310 + i * 11}
                cy={58 + i * 4}
                rx={85 + i * 14}
                ry={59 + i * 13}
                transform="rotate(-31 310 58)"
                fill="none"
                stroke="#73bda6"
                strokeOpacity={0.2}
              />
            ))}
          </Svg>
          <View style={{ zIndex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="wallet" size={17} color="#baf1d8" />
              </View>
              <T display size={width >= 640 ? 40.8 : 31.2} weight={800} letterSpacing={-heroSize * 0.065} lineHeight={heroSize * 1.08} style={{ marginTop: 4, fontVariant: ['tabular-nums'] }}>
                {visible(available ?? 0)}
              </T>
              <T size={14} color="#d0ebdf" style={{ marginTop: 8 }}>After expenses and planned savings</T>
              <View style={{ flexDirection: 'row', gap: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', paddingTop: 16, marginTop: 20 }}>
                {width >= 380 ? (
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#285f50', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="in" size={17} color="#bdf3d8" />
                  </View>
                ) : null}
                <View>
                  <T size={14} color="#d0ebdf">Monthly income</T>
                  <T display size={17} weight={800} color={C.white}>{visible(income ?? 0)}</T>
                </View>
              </View>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.2)', paddingLeft: width >= 640 ? 20 : 12 }}>
                {width >= 380 ? (
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#31564a', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="out" size={17} color="#ffe1a0" />
                  </View>
                ) : null}
                <View>
                  <T size={14} color="#d0ebdf">Monthly expenses</T>
                  <T display size={17} weight={800} color={C.white}>{visible(spent ?? 0)}</T>
                </View>
              </View>
            </View>
          </View>

          <View
            style={{
              flex: desktop ? 1 : undefined,
              position: 'relative',
              isolation: 'isolate',
              minHeight: 235,
              alignItems: 'flex-start',
              borderRadius: 24,
              borderWidth: 1,
              borderColor: '#d7e9dc',
              backgroundColor: '#edf6eb',
              padding: width >= 640 ? 24 : 20,
            }}
          >
            <View style={{ position: 'absolute', right: -40, bottom: -30, width: 220, height: 220, borderRadius: 110, backgroundColor: '#ddf3e6', zIndex: 0 }} />
            <View style={{ zIndex: 1, maxWidth: '65%' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, borderWidth: 1, borderColor: '#d5e7d7', backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}>
                <Icon name="spark" size={13} color="#2f6651" />
                <T size={12} weight={800} color="#2f6651" letterSpacing={0.84}>NEMO INSIGHT</T>
              </View>
              <T display size={width >= 640 ? 25.6 : 19.2} weight={800} letterSpacing={-1.15} lineHeight={width >= 640 ? 31 : 24} style={{ marginTop: 12 }}>
                {percent >= 90 ? 'Let’s check your budget.' : 'You’re building good habits.'}
              </T>
              <T size={14} color={C.muted} style={{ marginTop: 8, lineHeight: 20 }}>
                {percent >= 90
                  ? 'You’re close to your spending limit. Nemo can help you make a plan.'
                  : `You’ve used ${percent}% of your budget. Let’s keep that momentum going.`}
              </T>
            </View>
            <Pressable accessibilityRole="button" onPress={() => router.push('/nemo-ai')} style={{ marginTop: 'auto', zIndex: 2, flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8, minHeight: 44 }}>
              <T size={14} weight={800} color="#245e48">Chat with Nemo</T>
              <Icon name="arrow" size={15} color="#245e48" />
            </Pressable>
            <View style={{ position: 'absolute', right: 0, bottom: 4, zIndex: 0 }}>
              <Nemo mood={percent >= 90 ? 'concerned' : 'happy'} size={desktop ? 160 : 154} animated={true} />
            </View>
          </View>
        </View>
      </View>

      <View style={{ marginTop: 4, marginBottom: 4 }}>
        <T display size={19} weight={800} letterSpacing={-0.57} style={{ marginBottom: 10 }}>Quick actions</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {[
            { label: 'Add transaction', icon: 'plus', onPress: () => openModal('add transaction'), subtitle: 'Log income or expense', bg: '#e0f2e8', fg: C.forest },
            { label: 'View budget', icon: 'wallet', onPress: () => router.push('/budget'), subtitle: 'Manage your spending', bg: '#e8f0f7', fg: '#365b70' },
            { label: 'Savings goals', icon: 'target', onPress: () => router.push('/savings-goals'), subtitle: 'Track your progress', bg: '#fbf1da', fg: '#775514' },
            { label: 'Upcoming bills', icon: 'date', onPress: () => openModal('bills'), subtitle: 'See what’s due soon', bg: '#edeaf6', fg: '#55456d' },
          ].map((item) => (
            <View key={item.label} style={{ flexGrow: 1, flexBasis: width >= 640 ? '22%' : '46%', minWidth: 0 }}>
              <ChooseCard {...item} bgColor={item.bg} fgColor={item.fg} />
            </View>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16 }}>
        <View style={{ flex: desktop ? 1.14 : undefined }}>
          <MonthlyPlan />
        </View>
        <View style={{ flex: desktop ? 1 : undefined }}>
          <BreakdownSection
            totals={categoryTotals}
            spent={spent ?? 0}
            slice={slice}
            setSlice={setSlice}
            visible={visible}
            onDetails={() => router.push('/insights')}
          />
        </View>
      </View>

      <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16 }}>
        <View style={[s.panel, { flex: desktop ? 1.14 : undefined, padding: 16 }]}>
          <View style={{ marginBottom: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 4 }}>
            <T display size={19} weight={800} letterSpacing={-0.665}>Recent transactions</T>
            <LinkButton onPress={() => router.push('/activity')}>View activity</LinkButton>
          </View>
          {monthSortedTx.length ? (
            <TransactionRows items={monthSortedTx.slice(0, 3)} />
          ) : (
            <T size={14} color={C.muted}>No transactions for this month.</T>
          )}
        </View>
        <View style={[s.panel, { flex: desktop ? 1 : undefined, padding: 16 }]}>
          <View style={{ marginBottom: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 4 }}>
            <T display size={19} weight={800} letterSpacing={-0.665}>Upcoming commitments</T>
            <LinkButton onPress={() => openModal('bills')}>View bills</LinkButton>
          </View>
          <UpcomingCommitments />
        </View>
      </View>
    </View>
  );
}
