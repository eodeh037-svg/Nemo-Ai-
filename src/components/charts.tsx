import { Pressable, View } from 'react-native';
import { Circle, Svg } from 'react-native-svg';

import { C, s } from '@/constants/design';
import { categories } from '@/constants/data';
import { LinkButton, SectionTitle, T } from '@/components/ui';

export function Donut({
  totals,
  spent,
  slice,
  visible,
}: {
  totals: number[];
  spent: number;
  slice: number;
  visible: (n: number) => string;
}) {
  const size = 132;
  const radius = 57.75;
  const circumference = 2 * Math.PI * radius;
  let start = 0;
  const segments = totals.map((amount, i) => {
    const share = spent ? amount / spent : 0;
    const segment = { color: categories[i].color, start, length: share * circumference };
    start += share * circumference;
    return segment;
  });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        <Circle cx={66} cy={66} r={radius} fill="none" stroke={spent ? 'transparent' : C.line} strokeWidth={16.5} />
        {spent
          ? segments.map((segment, i) => (
              <Circle
                key={i}
                cx={66}
                cy={66}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={16.5}
                strokeDasharray={`${segment.length} ${circumference - segment.length}`}
                strokeDashoffset={-segment.start}
              />
            ))
          : null}
      </Svg>
      <View
        style={{
          width: 99,
          height: 99,
          borderRadius: 49.5,
          backgroundColor: C.white,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
        }}
      >
        <T size={12} weight={600} color={C.muted}>
          {slice < 0 ? 'Total spent' : `${Math.round((totals[slice] / Math.max(spent, 1)) * 100)}% of total`}
        </T>
        <T display size={14} weight={800}>
          {visible(slice < 0 ? spent : totals[slice])}
        </T>
      </View>
    </View>
  );
}

export function BreakdownSection({
  totals,
  spent,
  slice,
  setSlice,
  visible,
  onDetails,
}: {
  totals: number[];
  spent: number;
  slice: number;
  setSlice: (slice: number) => void;
  visible: (n: number) => string;
  onDetails: () => void;
}) {
  return (
    <View style={[s.panel, { padding: 16 }]}>
      <SectionTitle title="Spending breakdown" subtitle="Where your money went" action={<LinkButton onPress={onDetails}>Details</LinkButton>} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 20, paddingTop: 4 }}>
        <Donut totals={totals} spent={spent} slice={slice} visible={visible} />
        <View style={{ minWidth: 170, flexGrow: 1, flexShrink: 1 }}>
          {categories.map((category, i) => (
            <Pressable
              key={category.name}
              accessibilityRole="button"
              accessibilityState={{ selected: slice === i }}
              onPress={() => setSlice(slice === i ? -1 : i)}
              style={({ hovered }: any) => [
                {
                  minHeight: 44,
                  width: '100%',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  borderRadius: 8,
                  paddingHorizontal: 6,
                },
                slice === i && { backgroundColor: C.mint },
                hovered && { backgroundColor: slice === i ? C.mint : C.paper },
              ]}
            >
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: category.color }} />
              <T size={14} color={C.muted} style={{ flexShrink: 1, flexGrow: 1 }}>
                {category.name}
              </T>
              <T size={14} weight={700}>
                {Math.round((totals[i] / Math.max(spent, 1)) * 100)}%
              </T>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

export function CashFlowSection({
  weekly,
  isCurrent,
  week,
  setWeek,
  visible,
}: {
  weekly: [number, number][];
  isCurrent: boolean;
  week: number;
  setWeek: (week: number) => void;
  visible: (n: number) => string;
}) {
  const max = Math.max(...weekly.flat(), 1);
  return (
    <View style={[s.panel, { padding: 16 }]}>
      <SectionTitle
        title="Cash flow"
        subtitle={isCurrent ? 'Income versus expenses' : 'Income versus expenses · illustrative weekly split'}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#24634f', marginRight: 8 }} />
          <T size={14} color={C.muted}>Income</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#a4dbca', marginRight: 8 }} />
          <T size={14} color={C.muted}>Expenses</T>
        </View>
      </View>
      <View style={{ height: 114, flexDirection: 'row', gap: 8, borderBottomWidth: 1, borderColor: C.line }}>
        {[0, 38, 76].map((top) => (
          <View key={top} style={{ position: 'absolute', left: 0, right: 0, top, height: 1, backgroundColor: '#e9eee8' }} />
        ))}
        {weekly.map(([income, expenses], i) => (
          <Pressable
            key={i}
            onPress={() => setWeek(week === i ? -1 : i)}
            accessibilityRole="button"
            accessibilityState={{ selected: week === i }}
            accessibilityLabel={`Week ${i + 1}: ${visible(income)} income and ${visible(expenses)} expenses`}
            style={({ hovered }: any) => [
              {
                flex: 1,
                height: 114,
                flexDirection: 'row',
                alignItems: 'flex-end',
                justifyContent: 'center',
                gap: 6,
                borderRadius: 8,
                paddingHorizontal: 8,
              },
              week === i && { backgroundColor: '#def3e880' },
              hovered && { backgroundColor: '#def3e880' },
            ]}
          >
            <View style={{ width: 20, borderRadius: 4, backgroundColor: '#24634f', height: Math.max(0, (income / max) * 107) }} />
            <View style={{ width: 20, borderRadius: 4, backgroundColor: '#a4dbca', height: Math.max(0, (expenses / max) * 107) }} />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 8 }}>
        {weekly.map((_, i) => (
          <T key={i} size={12} color={C.muted} style={{ flex: 1, textAlign: 'center' }}>
            Week {i + 1}
          </T>
        ))}
      </View>
      {week >= 0 ? (
        <T size={14} color={C.muted} style={{ marginTop: 12 }}>
          Week {week + 1}: {visible(weekly[week][0])} in · {visible(weekly[week][1])} out
        </T>
      ) : null}
    </View>
  );
}
