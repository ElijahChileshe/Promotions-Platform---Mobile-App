export const LIGHT_COLORS = {
  primary: '#059669',
  primaryDark: '#047857',
  primarySoft: '#ECFDF5',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
  faint: '#94A3B8',
  border: '#E2E8F0',
  surfaceAlt: '#F1F5F9',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  amber: '#B45309',
  amberSoft: '#FFFBEB',
  sky: '#0369A1',
  skySoft: '#F0F9FF',
  onPrimary: '#FFFFFF',
};

export const DARK_COLORS = {
  primary: '#10B981',
  primaryDark: '#34D399',
  primarySoft: '#064E3B',
  background: '#0B1220',
  card: '#131E33',
  text: '#F1F5F9',
  muted: '#94A3B8',
  faint: '#64748B',
  border: '#22314F',
  surfaceAlt: '#1E293B',
  danger: '#F87171',
  dangerSoft: '#450A0A',
  amber: '#FBBF24',
  amberSoft: '#451A03',
  sky: '#38BDF8',
  skySoft: '#082F49',
  onPrimary: '#FFFFFF',
};

// Backwards-compatible default (light). Prefer useTheme() from
// src/context/ThemeContext.js so colors follow the dark/light mode.
export const COLORS = LIGHT_COLORS;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};
