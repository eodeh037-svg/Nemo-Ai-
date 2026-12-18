import { Pressable, View, useWindowDimensions } from 'react-native';

import { C, s } from '@/constants/design';
import { categories } from '@/constants/data';
import { Icon } from '@/components/Icon';
import { ScreenHeader, TransactionRows } from '@/components/common';
import { Button, Input, SectionTitle, Select, T } from '@/components/ui';
import { useNemo } from '@/context/NemoContext';

export default function ActivityScreen() {
  const {
    search,
    setSearch,
    filter,
    setFilter,
    displayTx,
    openModal,
    visible,
    income,
    spent,
    available,
  } = useNemo();
  const { width } = useWindowDimensions();
  const twoCols = width >= 640;

  return (
    <View style={{ gap: 16 }}>
      <ScreenHeader
        view="Activity"
        action={<Button onPress={() => openModal('add transaction')}>Add transaction</Button>}
      />

      <View style={[s.panel, { padding: 16 }]}>
        <View style={{ flexDirection: twoCols ? 'row' : 'column', alignItems: twoCols ? 'center' : 'stretch', gap: 12 }}>
          <View style={[{ position: 'relative', flex: 1 }, !twoCols && { minHeight: 44 }]}>
            <View style={{ position: 'absolute', left: 12, top: 12, zIndex: 1 }}>
              <Icon name="search" size={18} color={C.muted} />
            </View>
            <Input
              value={search}
              onChangeText={setSearch}
              placeholder="Search transactions"
              accessibilityLabel="Search transactions"
              style={{ paddingLeft: 40 }}
            />
          </View>
          <View style={{ width: twoCols ? 180 : '100%' }}>
            <Select
              value={filter}
              options={['All', 'Income', 'Expenses', ...categories.map((category) => category.name)]}
              onChange={setFilter}
              accessibilityLabel="Filter transactions"
            />
          </View>
        </View>
      </View>

      <View style={{ flexDirection: twoCols ? 'row' : 'column', gap: 16 }}>
        {[
          { label: 'Income', value: income, color: '#25654e', icon: 'in' },
          { label: 'Expenses', value: spent, color: C.ink, icon: 'out' },
          { label: 'Available', value: available, color: '#2c654f', icon: 'wallet' },
        ].map((item) => (
          <View key={item.label} style={[s.panel, { flex: 1, padding: 16 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={item.icon} size={17} color={item.color} />
              </View>
              <T size={14} color={C.muted}>{item.label}</T>
            </View>
            <T display size={width >= 1280 ? 22 : 19} weight={800} style={{ marginTop: 8 }}>
              {visible(item.value)}
            </T>
          </View>
        ))}
      </View>

      <View style={[s.panel, { padding: 16 }]}>
        <SectionTitle
          title="Transactions"
          subtitle={`${displayTx.length} result${displayTx.length === 1 ? '' : 's'}`}
        />
        <TransactionRows items={displayTx} grouped />
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => openModal('add transaction')}
        style={({ hovered }: any) => [
          {
            minHeight: 56,
            width: '100%',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#cfe2d5',
            backgroundColor: C.mint,
          },
          hovered && { backgroundColor: '#cfebdc' },
        ]}
      >
        <Icon name="plus" size={18} color={C.forest} />
        <T size={14} weight={700} color={C.forest}>Add a new transaction</T>
      </Pressable>
    </View>
  );
}
