import type { Config } from 'tailwindcss';
import { radius, shadow } from '@baby-food/design-tokens';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/**/*.{ts,tsx}',
    '../../packages/*/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'rgb(var(--color-background) / <alpha-value>)',
        card: 'rgb(var(--color-card) / <alpha-value>)',
        primary: 'rgb(var(--color-primary) / <alpha-value>)',
        secondary: 'rgb(var(--color-secondary) / <alpha-value>)',
        accent: 'rgb(var(--color-accent) / <alpha-value>)',
        content: 'rgb(var(--color-text) / <alpha-value>)',
        'content-muted': 'rgb(var(--color-text-secondary) / <alpha-value>)',
        warning: 'rgb(var(--color-warning) / <alpha-value>)',
        danger: 'rgb(var(--color-error) / <alpha-value>)',
      },
      borderRadius: {
        sm: radius.sm,
        md: radius.md,
        lg: radius.lg,
        xl: radius.xl,
      },
      boxShadow: {
        card: shadow.card,
        raised: shadow.raised,
      },
      fontSize: {
        display: ['2.75rem', { lineHeight: '1.05', fontWeight: '700' }],
        metric: ['2rem', { lineHeight: '1.1', fontWeight: '600' }],
      },
    },
  },
  plugins: [],
};

export default config;
