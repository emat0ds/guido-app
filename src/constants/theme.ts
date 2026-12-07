import { Platform } from 'react-native';

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export type AppColors = {
  bg: string; surface: string; surfaceAlt: string; surfaceDone: string; border: string;
  purple: string; purpleLight: string; purpleDim: string;
  success: string; successDim: string; successBorder: string;
  error: string; errorDim: string; errorBorder: string;
  textPrimary: string; textSecondary: string; textMuted: string; textDim: string; textDisabled: string;
  // Colori "segnaletica" (grafica 3.0). Ognuno ha un significato fisso:
  // blu = azioni e indicazioni, verde = progressi, giallo = ripasso/avvisi, rosso = errori/pericolo.
  signBlue: string; signGreen: string; signYellow: string; signRed: string;
  onSign: string; onYellow: string;
};

// Palette dei segnali stradali.
export const SIGN = {
  blue: '#0A4DA2',
  green: '#00703C',
  yellow: '#FFCC00',
  red: '#C8102E',
  ink: '#14171F',
};

// Grafica 3.0 "Segnaletica a colori": tema CHIARO, predefinito.
// NB: la chiave "purple" resta per compatibilità ma ora è il blu dei segnali.
export const colors: AppColors = {
  bg: '#F3F4F6',
  surface: '#FFFFFF',
  surfaceAlt: '#F7F8FA',
  surfaceDone: '#E6F4EA',
  border: '#E3E7EE',

  purple: SIGN.blue,
  purpleLight: '#073877',
  purpleDim: '#E4ECFB',

  success: SIGN.green,
  successDim: '#E6F4EA',
  successBorder: '#B7DEC6',
  error: SIGN.red,
  errorDim: '#FDECEE',
  errorBorder: '#F3B8C1',

  textPrimary: SIGN.ink,
  textSecondary: '#1F2430',
  textMuted: '#4A5261',
  textDim: '#5F6775',
  textDisabled: '#B8C0CC',

  signBlue: SIGN.blue,
  signGreen: SIGN.green,
  signYellow: SIGN.yellow,
  signRed: SIGN.red,
  onSign: '#FFFFFF',
  onYellow: SIGN.ink,
};

// Tema scuro (opzionale, da Profilo). Stessi colori dei segnali su fondo scuro.
export const darkColors: AppColors = {
  bg: '#0F1115',
  surface: '#181B22',
  surfaceAlt: '#1D2129',
  surfaceDone: '#14251B',
  border: '#2A2F3A',

  purple: '#4D8BE8',
  purpleLight: '#8FB6F2',
  purpleDim: '#16243B',

  success: '#3CB878',
  successDim: '#14251B',
  successBorder: '#1F3D2C',
  error: '#F0566B',
  errorDim: '#2A161A',
  errorBorder: '#4A2229',

  textPrimary: '#F2F3F5',
  textSecondary: '#E3E5EA',
  textMuted: '#A3AAB7',
  textDim: '#8A92A0',
  textDisabled: '#4A5261',

  signBlue: SIGN.blue,
  signGreen: SIGN.green,
  signYellow: SIGN.yellow,
  signRed: SIGN.red,
  onSign: '#FFFFFF',
  onYellow: SIGN.ink,
};

// Font dei titoli (caricato in src/app/_layout.tsx). Il testo normale usa il font di sistema.
export const DISPLAY_FONT = 'TitilliumWeb_700Bold';
export const DISPLAY_FONT_SEMI = 'TitilliumWeb_600SemiBold';

export const typography = {
  h1: {
    fontSize: 26,
    fontWeight: '500' as const,
    color: colors.textPrimary,
    lineHeight: 32,
  },
  h2: {
    fontSize: 20,
    fontWeight: '500' as const,
    color: colors.textPrimary,
  },
  h3: {
    fontSize: 16,
    fontWeight: '500' as const,
    color: colors.textSecondary,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  small: {
    fontSize: 12,
    fontWeight: '400' as const,
    color: colors.textMuted,
  },
  label: {
    fontSize: 10,
    fontWeight: '500' as const,
    letterSpacing: 0.8,
    color: colors.textDim,
  },
  question: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.textPrimary,
    lineHeight: 24,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 14,
  full: 999,
};

export const Colors = {
  light: {
    text: colors.textPrimary,
    background: '#ffffff',
    backgroundElement: colors.surface,
    backgroundSelected: colors.surfaceAlt,
    textSecondary: colors.textMuted,
  },
  dark: {
    text: colors.textPrimary,
    background: colors.bg,
    backgroundElement: colors.surface,
    backgroundSelected: colors.surfaceAlt,
    textSecondary: colors.textMuted,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
