/**
 * Design-Tokens als Single Source of Truth (Web + später Mobile).
 * Farben sind ruhig/warm – bewusst KEINE stereotypischen Babyfarben.
 */

export const palette = {
  background: '#FAF8F5',
  primary: '#657A6A',
  secondary: '#6F8296',
  accent: '#D8B59A',
  card: '#FFFFFF',
  text: '#2E3432',
  textSecondary: '#69716D',
  warning: '#C58A42',
  error: '#B45B5B',
} as const;

/** Dark-Mode-Palette (von Anfang an unterstützt). */
export const paletteDark = {
  background: '#1C201E',
  primary: '#8AA38F',
  secondary: '#90A3B6',
  accent: '#E0C2A8',
  card: '#262B28',
  text: '#ECEFED',
  textSecondary: '#A7AFAA',
  warning: '#D9A45E',
  error: '#CC7B7B',
} as const;

export const radius = {
  sm: '0.5rem',
  md: '0.875rem',
  lg: '1.25rem',
  xl: '1.75rem',
  full: '9999px',
} as const;

export const shadow = {
  card: '0 1px 2px rgba(46, 52, 50, 0.04), 0 8px 24px rgba(46, 52, 50, 0.06)',
  raised: '0 2px 4px rgba(46, 52, 50, 0.06), 0 16px 40px rgba(46, 52, 50, 0.10)',
} as const;

/** Typografie-Skala (rem). Grosse Zahlen für Menge/Uhrzeit/Messwerte. */
export const fontSize = {
  xs: '0.75rem',
  sm: '0.875rem',
  base: '1rem',
  lg: '1.125rem',
  xl: '1.375rem',
  metric: '2rem',
  display: '2.75rem',
} as const;

/** Schriftgewichte. */
export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

/** Abstandsskala (rem), bewusst grosszügig für gute Touch-Flächen. */
export const spacing = {
  none: '0',
  xs: '0.25rem',
  sm: '0.5rem',
  md: '0.75rem',
  lg: '1rem',
  xl: '1.5rem',
  '2xl': '2rem',
  '3xl': '3rem',
} as const;

/** Mindesthöhe für gut bedienbare Touch-Ziele. */
export const touchTarget = {
  min: '2.75rem', // 44px
  comfortable: '3rem', // 48px
} as const;

/** Breakpoints (Mobile First). */
export const breakpoint = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
} as const;

export type Palette = typeof palette;
export type Tokens = {
  palette: Palette;
  paletteDark: typeof paletteDark;
  radius: typeof radius;
  shadow: typeof shadow;
  fontSize: typeof fontSize;
  fontWeight: typeof fontWeight;
  spacing: typeof spacing;
  breakpoint: typeof breakpoint;
  touchTarget: typeof touchTarget;
};

export const tokens: Tokens = {
  palette,
  paletteDark,
  radius,
  shadow,
  fontSize,
  fontWeight,
  spacing,
  breakpoint,
  touchTarget,
};
