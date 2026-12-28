import { Platform } from 'react-native';

/**
 * Sportak Captain — design tokens.
 * Identity: a dark, precise "cockpit" for the coach's working day.
 * Graphite surfaces, a single signal accent, tabular data, hairline separators.
 */
export const colors = {
  bg: '#070B14',
  bgAlt: '#0A0F1A',
  surface: '#111825',
  surfaceUp: '#17202F',
  surfaceDown: '#0C121C',
  line: '#1E2839',
  lineSoft: '#161E2B',
  text: '#F4F6FA',
  textDim: '#97A2B6',
  textFaint: '#5E6A80',
  accent: '#F97316',
  accentDim: '#EA580C',
  accentSoft: 'rgba(249,115,22,0.12)',
  accentLine: 'rgba(249,115,22,0.34)',
  success: '#22D39A',
  successSoft: 'rgba(34,211,154,0.12)',
  warn: '#FFB020',
  warnSoft: 'rgba(255,176,32,0.12)',
  danger: '#FF5C5C',
  dangerSoft: 'rgba(255,92,92,0.12)',
  info: '#5B8CFF',
  infoSoft: 'rgba(91,140,255,0.12)',
  white: '#FFFFFF',
  black: '#000000',
};

export const gradients = {
  hero: ['#1A2231', '#0E131C'] as const,
  accent: ['#FB923C', '#EA580C'] as const,
  glow: ['rgba(249,115,22,0.22)', 'rgba(255,106,0,0)'] as const,
  success: ['#1BC08C', '#0F8F68'] as const,
};

export const fonts = {
  display: 'NotoKufiArabic_800ExtraBold',
  kufi: 'NotoKufiArabic_700Bold',
  body: 'NotoSansArabic_400Regular',
  medium: 'NotoSansArabic_600SemiBold',
  bold: 'NotoSansArabic_700Bold',
};

export const size = {
  display: 30,
  h1: 24,
  h2: 19,
  h3: 16,
  body: 14,
  small: 12.5,
  tiny: 11,
};

export const radius = { xs: 10, sm: 12, md: 16, lg: 20, xl: 26, pill: 999 };

export const space = { x1: 4, x2: 8, x3: 12, x4: 16, x5: 20, x6: 24, x7: 32, screenX: 20, navH: 74 };

export const cardShadow = Platform.select({
  ios: {
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  android: { elevation: 6 },
  default: { shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
});
