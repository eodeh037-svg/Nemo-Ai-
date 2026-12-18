import { Platform, StyleSheet } from 'react-native';

export const C = {
  ink: '#172D26',
  muted: '#52665E',
  paper: '#F7F8F3',
  line: '#E3E9E1',
  forest: '#103C31',
  forestHover: '#205c4a',
  mint: '#DEF3E8',
  white: '#FFFFFF',
  illustration: '#EBF7EF',
  softGreen: '#DFF4E9',
  link: '#255C49',
  danger: '#A23A2B',
};

export type TWeight = 400 | 500 | 600 | 700 | 800;

const weightName: Record<TWeight, string> = {
  400: '400Regular',
  500: '500Medium',
  600: '600SemiBold',
  700: '700Bold',
  800: '800ExtraBold',
};

export function bodyFont(weight: TWeight = 400): string {
  return `DMSans_${weight === 800 ? weightName[700] : weightName[weight]}`;
}

export function displayFont(weight: TWeight = 800): string {
  return `Manrope_${weightName[weight]}`;
}

type TextStyleOptions = {
  lineHeight?: number;
  letterSpacing?: number;
  opacity?: number;
  textAlign?: 'auto' | 'left' | 'right' | 'center' | 'justify';
};

export function t(
  size = 14,
  weight: TWeight = 400,
  color: string = C.ink,
  options: TextStyleOptions = {},
) {
  return {
    fontFamily: bodyFont(weight),
    fontSize: size,
    fontWeight: String(weight) as '400',
    color,
    ...options,
  };
}

export function d(
  size = 20,
  weight: TWeight = 800,
  color: string = C.ink,
  options: TextStyleOptions = {},
) {
  return {
    fontFamily: displayFont(weight),
    fontSize: size,
    fontWeight: String(weight) as '400',
    color,
    ...options,
  };
}

const shadowWeb = {
  boxShadow: '0 2px 5px #213a2610',
} as const;

export const cardShadow: Record<string, unknown> =
  Platform.OS === 'web'
    ? shadowWeb
    : {
        shadowColor: '#213a26',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 5,
        elevation: 2,
      };

export const s = StyleSheet.create({
  panel: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    ...cardShadow,
  },
  primary: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    backgroundColor: C.forest,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  secondary: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  field: {
    minHeight: 44,
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.paper,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: C.ink,
    fontSize: 14,
    fontFamily: bodyFont(400),
  },
  link: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 8,
  },
  hairline: {
    height: 1,
    backgroundColor: C.line,
  },
});
