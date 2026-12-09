export const glassLight = '#ffffff';
/** Sweat drops and the puddle they make. */
export const water = '#7cc6ff';

export type Palette = Record<
  | 'bg'
  | 'surface'
  | 'surfaceSelected'
  | 'divider'
  | 'text'
  | 'textMuted'
  | 'accent'
  | 'onAccent'
  | 'accentSecondary'
  | 'tileAlt'
  | 'work'
  | 'rest'
  | 'prepare'
  | 'onPrepare'
  | 'done'
  | 'onWork'
  | 'onRest'
  | 'onDone'
  | 'danger'
  // Start-button gradient end, and CSS-style boxShadow strings (React Native supports these natively).
  | 'accentEnd'
  | 'raised'
  | 'inset'
  | 'glow',
  string
> & { dark: boolean };

export const electricLime = {
  bg: '#151718',
  surface: '#272a2c',
  surfaceSelected: '#30392a',
  divider: '#434749',
  text: '#f6f5ef',
  textMuted: '#c4c5c0',
  accent: '#cdf849',
  onAccent: '#151718',
  accentSecondary: '#cabbfa',
  tileAlt: '#dbe7c1',
  work: '#cdf849',
  rest: '#cabbfa',
  prepare: '#FFBD78',
  onPrepare: '#151718',
  done: '#83e2ec',
  onWork: '#151718',
  onRest: '#151718',
  onDone: '#151718',
  danger: '#ff8585',
  accentEnd: '#cdf849',
  raised: '0px 4px 14px 0px rgba(0, 0, 0, 0.28)',
  inset: 'inset 0px 2px 6px 0px rgba(0, 0, 0, 0.35)',
  glow: '0px 6px 18px 0px #cdf84959',
  dark: true,
} satisfies Palette;

export const midnightGrape = {
  bg: '#23182e',
  surface: '#38283f',
  surfaceSelected: '#493046',
  divider: '#604a68',
  text: '#fff0e8',
  textMuted: '#dfcddf',
  accent: '#c8acff',
  onAccent: '#291735',
  accentSecondary: '#ffc09b',
  tileAlt: '#d6bcff',
  work: '#c8acff',
  rest: '#9cdaef',
  prepare: '#9BE6AF',
  onPrepare: '#23182E',
  done: '#ffd390',
  onWork: '#23182e',
  onRest: '#23182e',
  onDone: '#23182e',
  danger: '#ff8585',
  accentEnd: '#c8acff',
  raised: '0px 4px 14px 0px rgba(0, 0, 0, 0.28)',
  inset: 'inset 0px 2px 6px 0px rgba(0, 0, 0, 0.35)',
  glow: '0px 6px 18px 0px #c8acff59',
  dark: true,
} satisfies Palette;

export const navyVolt = {
  bg: '#0b1d3a',
  surface: '#1b2c47',
  surfaceSelected: '#294131',
  divider: '#40516c',
  text: '#f5f7fa',
  textMuted: '#afb6c0',
  accent: '#c6ff00',
  onAccent: '#0b1d3a',
  accentSecondary: '#ffffff',
  tileAlt: '#5b8cff',
  work: '#c6ff00',
  rest: '#88b5ff',
  prepare: '#C7A6FF',
  onPrepare: '#0B1D3A',
  done: '#ffb9e3',
  onWork: '#0b1d3a',
  onRest: '#0b1d3a',
  onDone: '#0b1d3a',
  danger: '#ff8585',
  accentEnd: '#c6ff00',
  raised: '0px 4px 14px 0px rgba(0, 0, 0, 0.28)',
  inset: 'inset 0px 2px 6px 0px rgba(0, 0, 0, 0.35)',
  glow: '0px 6px 18px 0px #c6ff0059',
  dark: true,
} satisfies Palette;

// Light soft-depth palette from the Figma "Timer mobile app" reference. Blue is deepened from
// #0D8AFC to #0A6FD6 so white text passes 4.5:1; the reference mint is kept only as the gradient end.
export const frost = {
  bg: '#F2F4F8',
  surface: '#EAEEF5',
  surfaceSelected: '#DCE8FA',
  divider: '#D5DBE6',
  text: '#161A25',
  textMuted: '#5E6371',
  accent: '#0A6FD6',
  onAccent: '#FFFFFF',
  accentSecondary: '#0E9F74',
  tileAlt: '#33F0B0',
  work: '#0A6FD6',
  rest: '#0E9F74',
  prepare: '#7C4DFF',
  onPrepare: '#FFFFFF',
  done: '#E0447B',
  onWork: '#FFFFFF',
  onRest: '#161A25',
  onDone: '#161A25',
  danger: '#C92A2A',
  accentEnd: '#33F0B0',
  raised: '-4px -4px 6px 0px rgba(255, 255, 255, 0.8), 8px 12px 24px 0px rgba(22, 25, 36, 0.1)',
  inset: 'inset -4px -2px 4px 0px #FFFFFF, inset 4px 4px 4px 0px rgba(22, 25, 36, 0.1)',
  glow: '8px 16px 28px 0px rgba(13, 137, 252, 0.4)',
  dark: false,
} satisfies Palette;

type PaletteName = 'frost' | 'navyVolt' | 'midnightGrape' | 'electricLime';
const palettes: Record<PaletteName, Palette> = { frost, navyVolt, midnightGrape, electricLime };

// Change this name to switch the app and native launch colours together.
export const ACTIVE_PALETTE: PaletteName = 'frost';
export const palette = palettes[ACTIVE_PALETTE];
