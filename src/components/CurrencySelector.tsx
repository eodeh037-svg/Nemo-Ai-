import { useState } from 'react';
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';

import { C, s } from '@/constants/design';
import { getCurrencyOption, searchCurrencies } from '@/lib/currency';
import { Icon } from '@/components/Icon';
import { Input, T } from '@/components/ui';

/**
 * Searchable ISO 4217 picker. `suggestedCode` is only highlighted as a hint —
 * the user remains free to choose any supported currency.
 */
export function CurrencySelector({
  value,
  onChange,
  suggestedCode = 'NGN',
}: {
  value: string;
  onChange: (code: string) => void;
  suggestedCode?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { width, height } = useWindowDimensions();
  const isMobile = width < 640;
  const selected = getCurrencyOption(value);
  const options = searchCurrencies(query);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Preferred currency: ${selected.name}, ${selected.code}. Change currency.`}
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        style={({ hovered, pressed }: any) => [
          s.field,
          { flexDirection: 'row', alignItems: 'center', gap: 10 },
          hovered && { borderColor: '#9bc8b5' },
          pressed && { opacity: 0.8 },
        ]}
      >
        <View
          style={{
            minWidth: 46,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 9,
            backgroundColor: C.mint,
            paddingHorizontal: 6,
            paddingVertical: 5,
          }}
        >
          <T size={14} weight={800} color={C.forest}>{selected.symbol}</T>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T size={14} weight={700} numberOfLines={1}>{selected.name}</T>
          <T size={13} color={C.muted}>{selected.code}</T>
        </View>
        <Icon name="down" size={15} color={C.muted} />
      </Pressable>

      <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close currency picker"
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(17,45,37,0.5)', justifyContent: isMobile ? 'flex-end' : 'center', alignItems: 'center' }}
        >
          <Pressable onPress={() => {}} style={{ width: isMobile ? width : Math.min(width * 0.94, 480), maxHeight: height * 0.85 }}>
            <View
              style={[
                s.panel,
                {
                  maxHeight: height * 0.85,
                  borderRadius: 26,
                  borderBottomLeftRadius: isMobile ? 0 : 26,
                  borderBottomRightRadius: isMobile ? 0 : 26,
                  padding: isMobile ? 18 : 24,
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <T display size={20} weight={800}>Choose your currency</T>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  onPress={() => setOpen(false)}
                  style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Icon name="close" size={19} color={C.ink} />
                </Pressable>
              </View>
              <T size={14} color={C.muted} style={{ marginBottom: 12 }}>
                Search by currency name, code, or symbol. Amounts are displayed only — no conversion is applied.
              </T>
              <Input
                value={query}
                onChangeText={setQuery}
                placeholder="Search currencies"
                accessibilityLabel="Search currencies"
                autoCorrect={false}
                autoCapitalize="characters"
                style={{ marginBottom: 12 }}
              />
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 4, paddingBottom: 8 }}>
                {options.length ? (
                  options.map((option) => {
                    const active = option.code === value;
                    return (
                      <Pressable
                        key={option.code}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={`${option.name}, ${option.code}, ${option.symbol}${active ? ', selected' : ''}`}
                        onPress={() => {
                          onChange(option.code);
                          setOpen(false);
                        }}
                        style={({ hovered, pressed }: any) => [
                          {
                            minHeight: 56,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 10,
                            borderRadius: 12,
                            paddingHorizontal: 10,
                          },
                          active ? { backgroundColor: C.mint } : hovered ? { backgroundColor: C.paper } : null,
                          pressed && { opacity: 0.75 },
                        ]}
                      >
                        <View
                          style={{
                            minWidth: 48,
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 9,
                            backgroundColor: C.white,
                            borderWidth: 1,
                            borderColor: C.line,
                            paddingHorizontal: 5,
                            paddingVertical: 5,
                          }}
                        >
                          <T size={14} weight={800} color={C.forest}>{option.symbol}</T>
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                            <T size={14} weight={700} numberOfLines={1}>{option.name}</T>
                            {option.code === suggestedCode ? (
                              <View style={{ borderRadius: 999, backgroundColor: C.softGreen, paddingHorizontal: 7, paddingVertical: 2 }}>
                                <T size={11} weight={800} color={C.forest}>SUGGESTED</T>
                              </View>
                            ) : null}
                          </View>
                          <T size={13} color={C.muted}>{option.code}</T>
                        </View>
                        {active ? <Icon name="check" size={17} color={C.forest} /> : null}
                      </Pressable>
                    );
                  })
                ) : (
                  <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                    <T size={14} color={C.muted}>No currencies match “{query}”.</T>
                  </View>
                )}
              </ScrollView>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
