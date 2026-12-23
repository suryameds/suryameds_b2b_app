/**
 * Brand theme, matching the Surya Meds Business website (converted from its CSS colours).
 * Keep colours here; screens never hard-code hex values.
 */
export const colors = {
  background: '#ffffff',
  surface: '#f3f8f7',
  text: '#141b24',
  textMuted: '#5b646f',
  primary: '#0b7f74',
  primaryText: '#fcfcfc',
  secondary: '#eef2f5',
  accent: '#d5f5ec',
  accentText: '#064e46',
  danger: '#cc2827',
  success: '#298646',
  warning: '#df911a',
  warningText: '#311d03',
  info: '#2677b2',
  border: '#e2e8ec',
  /** Offer and count badges ("% OFF", cart count), as in the retail app. */
  offer: '#f0700f',
  /** Dark headline text. */
  heading: '#0f1a2a',
  input: '#d2d8dd',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 4, md: 8, lg: 12, xl: 16, full: 999 } as const;

export const font = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
} as const;

/** Width breakpoints in density-independent pixels. */
export const breakpoints = { tablet: 600, desktop: 1024 } as const;

/** Widest a text column or form should grow on big screens. */
export const maxContentWidth = 1200;
export const maxFormWidth = 440;

/**
 * Soft colour pairs (background + icon/text) so each area of the app is easy to tell apart at a
 * glance. Only used for small icon chips and tiles, never for body text on large areas.
 */
export const tints = {
  teal: { bg: '#dcf5ef', fg: '#0b7f74' },
  blue: { bg: '#e5effa', fg: '#2369a6' },
  green: { bg: '#e4f3e8', fg: '#23773d' },
  violet: { bg: '#eeeafb', fg: '#5b43b3' },
  amber: { bg: '#fcf1de', fg: '#a8620a' },
  rose: { bg: '#fce9ea', fg: '#b8323f' },
  indigo: { bg: '#e8ebfb', fg: '#3946a8' },
  slate: { bg: '#eaeef2', fg: '#3f4a57' },
} as const;
export type Tint = keyof typeof tints;

/** Light depth for cards and raised surfaces. */
export const shadows = {
  card: '0 1px 2px rgba(15, 26, 42, 0.04), 0 4px 14px rgba(15, 26, 42, 0.05)',
  button: '0 6px 16px rgba(11, 127, 116, 0.28)',
  raised: '0 8px 24px rgba(20, 27, 36, 0.10)',
} as const;
