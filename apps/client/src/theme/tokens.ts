import { Platform } from 'react-native';

/**
 * Sportak (client) — design tokens.
 * Identity: light, airy discovery. Cool paper background, soft 24px cards,
 * indigo as the primary action, mint as the "progress" colour.
 */
export const colors = {
  bg: '#F6F7FB',
  bgTint: '#EEF0FA',
  card: '#FFFFFF',
  cardAlt: '#FBFCFF',
  ink: '#111629',
  ink2: '#3C4664',
  muted: '#7C88A6',
  faint: '#A6B0C7',
  line: '#E6E9F3',
  lineSoft: '#F0F2F8',
  primary: '#5B4BFF',
  primaryDim: '#4436D9',
  primarySoft: '#EDEBFF',
  mint: '#00C48C',
  mintSoft: '#E2FBF3',
  amber: '#FFB020',
  amberSoft: '#FFF4E0',
  rose: '#FF5C7A',
  roseSoft: '#FFE9EE',
  gold: '#F5B323',
  white: '#FFFFFF',
  overlay: 'rgba(17,22,41,0.45)',
};

export const gradients = {
  hero: ['#6C5BFF', '#4B3AE0'] as const,
  mint: ['#25E3AC', '#00B37E'] as const,
  soft: ['#FFFFFF', '#F3F4FE'] as const,
  glow: ['rgba(91,75,255,0.18)', 'rgba(91,75,255,0)'] as const,
};

export const fonts = {
  display: 'NotoKufiArabic_800ExtraBold',
  kufi: 'NotoKufiArabic_700Bold',
  body: 'NotoSansArabic_400Regular',
  medium: 'NotoSansArabic_600SemiBold',
  bold: 'NotoSansArabic_700Bold',
};

export const size = { display: 30, h1: 24, h2: 19, h3: 16, body: 14, small: 12.5, tiny: 11 };
export const radius = { xs: 12, sm: 16, md: 20, lg: 24, xl: 30, pill: 999 };
export const space = { x1: 4, x2: 8, x3: 12, x4: 16, x5: 20, x6: 24, x7: 32, screenX: 20, navH: 84 };

export const softShadow = Platform.select({
  ios: { shadowColor: '#202A54', shadowOpacity: 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  android: { elevation: 3 },
  default: { shadowColor: '#202A54', shadowOpacity: 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
}) as any;
