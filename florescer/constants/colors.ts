// Solar Bloom Design Tokens — Inspired by AI Mindfulness & Self-Discovery UI
// Matte alabaster canvas, pure white floating pills, obsidian active surfaces, solar-orange bloom glow

export const lightColors = {
  // Brand & Accents
  primary: '#090807', // Deep Obsidian Ink
  primaryContainer: '#FFFFFF',
  secondary: '#E85D22', // Vibrant Solar Terracotta-Orange
  secondaryContainer: '#FFF1EA',
  tertiary: '#FFB067', // Luminous Golden-Amber Core
  tertiaryContainer: '#FFF7ED',
  accent: '#E85D22',
  accentWarm: '#CD401C',
  accentAmber: '#FFB067',
  accentUmber: '#50261F',
  accentTaupe: '#AA8A72',

  // Surfaces & Backgrounds
  background: '#F2F2F2', // Matte Alabaster Gray
  surface: '#FFFFFF', // Pure Crisp White Floating Cards
  surfaceVariant: '#EBEAE8',
  surfaceInverted: '#090807', // Obsidian Active / Expanded Card
  card: '#FFFFFF',
  cardBorder: 'rgba(9, 8, 7, 0.05)',

  // Text & Typography
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#090807',
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#50261F',
  onTertiary: '#090807',
  onTertiaryContainer: '#50261F',
  onSurface: '#090807', // Obsidian Ink
  onSurfaceVariant: '#615E59', // Warm Muted Gray
  onSurfaceMuted: '#7A7772',
  onInverted: '#FFFFFF',
  onInvertedMuted: '#A8A6A2',
  onError: '#FFFFFF',

  // Interactive & Feedback
  outline: 'rgba(9, 8, 7, 0.07)',
  outlineFocus: '#090807',
  dotInactive: '#D6D6D6',
  dotMuted: '#B2B0AE',
  shadow: '#090807',
  placeholder: '#9E9B96',
  success: '#E85D22',
  danger: '#CD401C',
  error: '#CD401C',

  // Surface compatibility tokens
  liquidBaseBg: '#F2F2F2',
  liquidGlassBg: 'rgba(255, 255, 255, 0.96)',
  liquidGlassCardBg: '#FFFFFF',
  liquidGlassBorder: 'rgba(9, 8, 7, 0.05)',
  liquidGlassBorderReflective: 'rgba(9, 8, 7, 0.08)',
  liquidGlassBorderSubtle: 'rgba(9, 8, 7, 0.04)',
  liquidGlassHighlight: '#FFFFFF',
  liquidGlassNavbarBg: '#090807',
  liquidGlassInputBg: '#F7F7F6',
  liquidGlassPillBg: '#FFFFFF',
  liquidGlassShadow: 'rgba(9, 8, 7, 0.05)',
  liquidGlowTurquoise: 'rgba(232, 93, 34, 0.16)',

  glassBg: 'rgba(255, 255, 255, 0.96)',
  glassCardBg: '#FFFFFF',
  glassBorder: 'rgba(9, 8, 7, 0.05)',
  glassBorderSubtle: 'rgba(9, 8, 7, 0.04)',
  glassHighlight: '#FFFFFF',
  glassNavbarBg: '#090807',
  glassInputBg: '#F7F7F6',
  glassPillBg: '#FFFFFF',
  glassShadow: 'rgba(9, 8, 7, 0.05)',

  orb1: 'rgba(255, 176, 103, 0.14)',
  orb2: 'rgba(232, 93, 34, 0.08)',
  orb3: 'transparent',
  orb4: 'transparent',
  bgGradient: ['#F2F2F2', '#ECEBE9'] as const,
};

export const darkColors = {
  // Brand & Accents
  primary: '#F5F4F2', // Warm Alabaster White
  primaryContainer: '#1D1B19',
  secondary: '#F28C38', // Luminous Solar Orange
  secondaryContainer: 'rgba(232, 93, 34, 0.16)',
  tertiary: '#FFB067',
  tertiaryContainer: 'rgba(255, 176, 103, 0.14)',
  accent: '#E85D22',
  accentWarm: '#E85D22',
  accentAmber: '#FFB067',
  accentUmber: '#50261F',
  accentTaupe: '#AA8A72',

  // Surfaces & Backgrounds
  background: '#090807', // Deep Obsidian Canvas
  surface: '#161513', // Warm Charcoal Surface
  surfaceVariant: '#201E1B',
  surfaceInverted: '#F5F4F2', // Inverted Warm White Card
  card: '#161513',
  cardBorder: 'rgba(255, 255, 255, 0.07)',

  // Text & Typography
  onPrimary: '#090807',
  onPrimaryContainer: '#F5F4F2',
  onSecondary: '#090807',
  onSecondaryContainer: '#FFD8B5',
  onTertiary: '#090807',
  onTertiaryContainer: '#FFD8B5',
  onSurface: '#F5F4F2',
  onSurfaceVariant: '#A8A6A2',
  onSurfaceMuted: '#7A7772',
  onInverted: '#090807',
  onInvertedMuted: '#615E59',
  onError: '#FFFFFF',

  // Interactive & Feedback
  outline: 'rgba(255, 255, 255, 0.08)',
  outlineFocus: '#E85D22',
  dotInactive: '#2D2B28',
  dotMuted: '#4A4743',
  shadow: '#000000',
  placeholder: '#6E6B66',
  success: '#F28C38',
  danger: '#F87171',
  error: '#F87171',

  // Surface compatibility tokens
  liquidBaseBg: '#090807',
  liquidGlassBg: 'rgba(22, 21, 19, 0.92)',
  liquidGlassCardBg: '#161513',
  liquidGlassBorder: 'rgba(255, 255, 255, 0.07)',
  liquidGlassBorderReflective: 'rgba(255, 255, 255, 0.12)',
  liquidGlassBorderSubtle: 'rgba(255, 255, 255, 0.04)',
  liquidGlassHighlight: 'rgba(255, 255, 255, 0.08)',
  liquidGlassNavbarBg: '#1B1917',
  liquidGlassInputBg: '#1E1C19',
  liquidGlassPillBg: '#1E1C19',
  liquidGlassShadow: 'rgba(0, 0, 0, 0.45)',
  liquidGlowTurquoise: 'rgba(232, 93, 34, 0.22)',

  glassBg: 'rgba(22, 21, 19, 0.92)',
  glassCardBg: '#161513',
  glassBorder: 'rgba(255, 255, 255, 0.07)',
  glassBorderSubtle: 'rgba(255, 255, 255, 0.04)',
  glassHighlight: 'rgba(255, 255, 255, 0.08)',
  glassNavbarBg: '#1B1917',
  glassInputBg: '#1E1C19',
  glassPillBg: '#1E1C19',
  glassShadow: 'rgba(0, 0, 0, 0.45)',

  orb1: 'rgba(232, 93, 34, 0.14)',
  orb2: 'rgba(255, 176, 103, 0.08)',
  orb3: 'transparent',
  orb4: 'transparent',
  bgGradient: ['#090807', '#11100E'] as const,
};

const colors = lightColors;
export default colors;
