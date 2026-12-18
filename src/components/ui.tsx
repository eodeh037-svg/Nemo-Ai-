import type { ReactNode } from 'react';
import { useId } from 'react';
import { Picker } from '@react-native-picker/picker';
import {
  Pressable,
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import { C, d, s, t, TWeight } from '@/constants/design';
import { Icon } from '@/components/Icon';

type TProps = {
  children?: ReactNode;
  size?: number;
  weight?: TWeight;
  color?: string;
  display?: boolean;
  style?: any;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  numberOfLines?: number;
  accessibilityRole?: 'header' | 'text' | 'button';
  testID?: string;
};

export function T({
  children,
  size = 14,
  weight = 400,
  color = C.ink,
  display = false,
  style,
  lineHeight,
  letterSpacing,
  textAlign,
  numberOfLines,
  accessibilityRole,
  testID,
}: TProps) {
  return (
    <RNText
      style={[
        display ? d(size, weight, color) : t(size, weight, color),
        lineHeight !== undefined && { lineHeight },
        letterSpacing !== undefined && { letterSpacing },
        textAlign !== undefined && { textAlign },
        style,
      ]}
      numberOfLines={numberOfLines}
      accessibilityRole={accessibilityRole}
      testID={testID}
    >
      {children}
    </RNText>
  );
}

type ButtonProps = {
  children: ReactNode;
  onPress?: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  style?: ViewStyle | ViewStyle[];
  textStyle?: any;
  accessibilityLabel?: string;
  testID?: string;
};

export function Button({
  children,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ hovered, pressed }: any) => [
        variant === 'primary' ? s.primary : s.secondary,
        hovered && !disabled && (variant === 'primary' ? { backgroundColor: C.forestHover } : { backgroundColor: C.mint }),
        pressed && !disabled && { opacity: 0.75 },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      {typeof children === 'string' ? (
        <T size={14} weight={700} color={variant === 'primary' ? C.white : C.ink} style={textStyle}>
          {children}
        </T>
      ) : (
        children
      )}
    </Pressable>
  );
}

export function LinkButton({
  children,
  onPress,
  style,
  color = C.link,
}: {
  children: ReactNode;
  onPress: () => void;
  style?: ViewStyle | ViewStyle[];
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ hovered }: any) => [s.link, hovered && { textDecorationLine: 'underline' }, style]}
    >
      <T size={14} weight={700} color={color}>
        {children}
      </T>
      <Icon name="right" size={15} color={color} />
    </Pressable>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <T size={14} weight={700}>
        {label}
      </T>
      {children}
    </View>
  );
}

export function Input({
  style,
  ...props
}: TextInputProps & { style?: any }) {
  return (
    <RNTextInput
      placeholderTextColor="#8a9a91"
      {...props}
      style={[s.field, props.editable === false && { color: C.muted }, style]}
    />
  );
}

export function Select({
  value,
  options,
  onChange,
  style,
  accessibilityLabel,
}: {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  style?: ViewStyle | ViewStyle[];
  accessibilityLabel?: string;
}) {
  return (
    <View style={[{ position: 'relative', justifyContent: 'center' }, style]}>
      <Picker
        selectedValue={value}
        onValueChange={(next) => onChange(String(next))}
        style={[
          s.field,
          { paddingRight: 34, appearance: 'none' } as any,
        ]}
        accessibilityLabel={accessibilityLabel}
      >
        {options.map((option) => (
          <Picker.Item key={option} label={option} value={option} />
        ))}
      </Picker>
      <View style={{ position: 'absolute', right: 12, pointerEvents: 'none' }}>
        <Icon name="down" size={14} color={C.muted} />
      </View>
    </View>
  );
}

export function DateInput({
  value,
  onChange,
  placeholder,
  min,
  max,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
}) {
  return (
    <Input
      value={value}
      onChangeText={onChange}
      placeholder={placeholder ?? 'YYYY-MM-DD'}
      autoCorrect={false}
      autoCapitalize="none"
      accessibilityLabel="Date"
      testID="date-input"
      style={{ minHeight: 44 }}
      inputMode="numeric"
      // min/max are kept in the source flow; native validation is handled by submit handlers.
      {...({ min, max } as any)}
    />
  );
}

export function Progress({
  value,
  color = '#387c65',
}: {
  value: number;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ now: Math.round(clamped) }}
      style={{ height: 8, overflow: 'hidden', borderRadius: 999, backgroundColor: '#edf1eb' }}
    >
      <View style={{ height: '100%', width: `${clamped}%`, borderRadius: 999, backgroundColor: color }} />
    </View>
  );
}

export function SectionTitle({
  title,
  subtitle,
  action,
  style,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  style?: ViewStyle | ViewStyle[];
}) {
  return (
    <View style={[{ marginBottom: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 4 }, style]}>
      <View style={{ flexShrink: 1 }}>
        <T display size={19} weight={800} letterSpacing={-0.665}>
          {title}
        </T>
        {subtitle ? (
          <T size={14} color={C.muted} style={{ marginTop: 4 }}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function Brand({ onPress, style }: { onPress?: () => void; style?: ViewStyle | ViewStyle[] }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Nemo AI home"
      onPress={onPress}
      style={({ hovered }: any) => [
        { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
        hovered && { opacity: 0.8 },
        style,
      ]}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 13,
          backgroundColor: C.forest,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="spark" size={23} color="#bdf3d9" />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <T display size={23} weight={800} letterSpacing={-1.61}>
          nemo
        </T>
        <T size={14} weight={500} color="#387c65" style={{ marginLeft: 4 }}>
          AI
        </T>
      </View>
    </Pressable>
  );
}

export function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 12, backgroundColor: C.paper, paddingHorizontal: 12 }}
    >
      <T size={14} weight={700}>
        {label}
      </T>
      <View
        nativeID={id}
        style={{
          width: 20,
          height: 20,
          borderRadius: 4,
          borderWidth: checked ? 0 : 1,
          borderColor: C.line,
          backgroundColor: checked ? C.forest : C.white,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked ? <Icon name="check" size={14} color={C.white} /> : null}
      </View>
    </Pressable>
  );
}

export function Toast({ message, desktop = false }: { message: string; desktop?: boolean }) {
  if (!message) return null;
  return (
    <View
      accessibilityRole="alert"
      style={{
        position: 'absolute',
        left: desktop ? undefined : 16,
        right: 16,
        bottom: desktop ? 20 : 80,
        maxWidth: 420,
        alignSelf: desktop ? 'flex-end' : 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderRadius: 12,
        backgroundColor: C.forest,
        paddingHorizontal: 16,
        paddingVertical: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.18,
        shadowRadius: 8,
        elevation: 4,
      }}
    >
      <Icon name="check" size={17} color={C.white} />
      <T size={14} weight={700} color={C.white} style={{ flexShrink: 1 }}>
        {message}
      </T>
    </View>
  );
}
