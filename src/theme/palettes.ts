export type Palette = Record<
  'bg' | 'surface' | 'surfaceSelected' | 'divider' | 'text' | 'textMuted' |
  'accent' | 'onAccent' | 'accentSecondary' | 'tileAlt' | 'work' | 'rest' |
  'prepare' | 'onPrepare' | 'done' | 'onWork' | 'onRest' | 'onDone' | 'danger', string
> & { dark: boolean };

export const electricLime = {
  bg: '#151718', surface: '#272a2c', surfaceSelected: '#30392a', divider: '#434749',
  text: '#f6f5ef', textMuted: '#c4c5c0', accent: '#cdf849', onAccent: '#151718',
  accentSecondary: '#cabbfa', tileAlt: '#dbe7c1', work: '#cdf849', rest: '#cabbfa',
  prepare: '#FFBD78', onPrepare: '#151718',
  done: '#83e2ec', onWork: '#151718', onRest: '#151718', onDone: '#151718', danger: '#ff8585', dark: true,
} satisfies Palette;

export const midnightGrape = {
  bg: '#23182e', surface: '#38283f', surfaceSelected: '#493046', divider: '#604a68',
  text: '#fff0e8', textMuted: '#dfcddf', accent: '#c8acff', onAccent: '#291735',
  accentSecondary: '#ffc09b', tileAlt: '#d6bcff', work: '#c8acff', rest: '#9cdaef',
  prepare: '#9BE6AF', onPrepare: '#23182E',
  done: '#ffd390', onWork: '#23182e', onRest: '#23182e', onDone: '#23182e', danger: '#ff8585', dark: true,
} satisfies Palette;

export const navyVolt = {
  bg: '#0b1d3a', surface: '#1b2c47', surfaceSelected: '#294131', divider: '#40516c',
  text: '#f5f7fa', textMuted: '#afb6c0', accent: '#c6ff00', onAccent: '#0b1d3a',
  accentSecondary: '#ffffff', tileAlt: '#5b8cff', work: '#c6ff00', rest: '#88b5ff',
  prepare: '#C7A6FF', onPrepare: '#0B1D3A',
  done: '#ffb9e3', onWork: '#0b1d3a', onRest: '#0b1d3a', onDone: '#0b1d3a', danger: '#ff8585', dark: true,
} satisfies Palette;

type PaletteName = 'navyVolt' | 'midnightGrape' | 'electricLime';
const palettes: Record<PaletteName, Palette> = { navyVolt, midnightGrape, electricLime };

// Change this name to switch the app and native launch colours together.
export const ACTIVE_PALETTE: PaletteName = 'navyVolt';
export const palette = palettes[ACTIVE_PALETTE];
