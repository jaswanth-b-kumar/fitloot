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
  // The kettlebell's limbs and handle core: they sit on the page, so they must contrast with bg.
  | 'limb'
  | 'limbLight'
  // Start-button gradient end, and CSS-style boxShadow strings (React Native supports these natively).
  | 'accentEnd'
  | 'raised'
  | 'inset'
  | 'glow',
  string
> & { dark: boolean };

/*
 * One brand in two lights: a cool blue → mint identity on a soft "frost" by day and a deep ink
 * blue (never pure black) by night. Phase colours keep their meaning across modes: blue work,
 * green rest, violet prepare, pink done. Every text pairing meets WCAG AA (4.5:1); dark-mode
 * accents are lifted and slightly desaturated so they glow without vibrating on the dark ground.
 */
export const light = {
  bg: '#F3F5F9',
  surface: '#E8ECF3',
  surfaceSelected: '#DCE7FA',
  divider: '#D4DAE5',
  text: '#141824',
  textMuted: '#5B6375',
  accent: '#0A6BD1',
  onAccent: '#FFFFFF',
  accentSecondary: '#087C5A',
  tileAlt: '#2FE3AE',
  work: '#0A6BD1',
  rest: '#087C5A',
  prepare: '#6D42F0',
  onPrepare: '#FFFFFF',
  done: '#D4336F',
  onWork: '#FFFFFF',
  onRest: '#FFFFFF',
  onDone: '#FFFFFF',
  danger: '#C62E2E',
  limb: '#2C313C',
  limbLight: '#566072',
  accentEnd: '#2FE3AE',
  // Soft depth: a white key light from the top left and a cool shadow to the bottom right.
  raised: '-4px -4px 8px 0px rgba(255, 255, 255, 0.85), 8px 12px 24px 0px rgba(20, 28, 48, 0.10)',
  inset:
    'inset -3px -3px 5px 0px rgba(255, 255, 255, 0.9), inset 3px 4px 6px 0px rgba(20, 28, 48, 0.10)',
  glow: '8px 14px 28px 0px rgba(10, 107, 209, 0.35)',
  dark: false,
} satisfies Palette;

export const dark = {
  bg: '#0E1220',
  surface: '#171C2C',
  surfaceSelected: '#1C2A47',
  divider: '#283048',
  text: '#ECEFF6',
  textMuted: '#98A2B6',
  accent: '#5EA3FF',
  onAccent: '#0A1020',
  accentSecondary: '#3DD6A0',
  tileAlt: '#3DE6B8',
  work: '#5EA3FF',
  rest: '#3DD6A0',
  prepare: '#A992FF',
  onPrepare: '#0A1020',
  done: '#FF7AB0',
  onWork: '#0A1020',
  onRest: '#0A1020',
  onDone: '#0A1020',
  danger: '#FF7070',
  // Brushed steel: light enough to read on the ink background, still clearly metal.
  limb: '#5A6480',
  limbLight: '#97A2BD',
  accentEnd: '#3DE6B8',
  // In the dark, depth comes from deep shadows and only a faint rim light; a bright highlight
  // would look like a smudge.
  raised: '-3px -3px 8px 0px rgba(255, 255, 255, 0.035), 6px 10px 22px 0px rgba(0, 0, 0, 0.5)',
  inset:
    'inset 3px 3px 7px 0px rgba(0, 0, 0, 0.55), inset -2px -2px 4px 0px rgba(255, 255, 255, 0.04)',
  glow: '0px 10px 28px 0px rgba(94, 163, 255, 0.35)',
  dark: true,
} satisfies Palette;

export const palettes = { light, dark };
