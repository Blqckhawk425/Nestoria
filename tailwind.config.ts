import type { Config } from 'tailwindcss';

/**
 * Royal Heritage design system. Every colour is a CSS variable (see
 * src/app/globals.css) so light and dark themes share one vocabulary.
 */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        sunken: token('sunken'),
        ink: token('ink'),
        muted: token('muted'),
        line: token('line'),
        primary: { DEFAULT: token('primary'), fg: token('primary-fg'), hover: token('primary-hover') },
        gold: token('gold'),
        sage: { DEFAULT: token('sage'), ink: token('sage-ink') },
        cognac: token('cognac'),
        rose: token('rose'),
        danger: { DEFAULT: token('danger'), soft: token('danger-soft') },
        focus: token('focus'),
        // Raw brand palette for marketing surfaces
        brand: {
          mahogany: '#43251E', cognac: '#684334', gold: '#B79A63', ivory: '#F7F2E9',
          sage: '#727D62', espresso: '#30231F', cream: '#EFE7DB', champagne: '#D8C6A0',
          rose: '#C6A39A', border: '#E5DED2',
        },
      },
      fontFamily: {
        serif: ['var(--font-serif)', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', '"DM Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: { card: '1.25rem', pill: '999px' },
      boxShadow: {
        card: '0 1px 2px rgb(48 35 31 / 0.04), 0 8px 24px -12px rgb(48 35 31 / 0.12)',
        lift: '0 2px 4px rgb(48 35 31 / 0.06), 0 16px 40px -16px rgb(48 35 31 / 0.22)',
      },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'none' } },
      },
      animation: { rise: 'rise 320ms cubic-bezier(.2,.7,.2,1) both' },
    },
  },
  plugins: [],
};

export default config;
