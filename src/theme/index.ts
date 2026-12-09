import { StyleSheet } from 'react-native';
export { type Palette } from './palettes';
export {
  makeStyles,
  usePalette,
  useScheme,
  useThemeMode,
  useThemeReady,
  type ThemeMode,
} from './mode';
export const font = {
  semi: 'InterTight_600SemiBold',
  bold: 'InterTight_700Bold',
  extraItalic: 'InterTight_800ExtraBold_Italic',
  heading: 'BarlowCondensed_700Bold',
};
export const size = { caption: 12, tab: 14, heading: 32, time: 64 };
export const space = { xs: 5, sm: 10, md: 16, lg: 22, xl: 28 };
export const radius = { pill: 999 };
export const hairline = StyleSheet.hairlineWidth;
export const timerSize = {
  cap: 560,
  row: 72,
  target: 56,
  input: 84,
  start: 76,
  brand: 22,
  label: 15,
  value: 32,
  chip: 40,
  compactTarget: 48,
  small: 44,
  ringPad: 10,
  card: 24,
  ring: 280,
  builderRing: 200,
  bell: 340,
  ringRatio: 0.72,
  ringMin: 170,
  ringHeightRatio: 0.28,
  compactBelow: 700,
  /** Width from which screens use the larger tablet sizing. */
  tablet: 768,
  /** Landscape width from which Home splits into two columns. */
  split: 1000,
  /** Content width on portrait tablets. */
  tabletCap: 680,
  /** Interval option column on portrait tablets. */
  optionsColumnTablet: 132,
  /** Widest the tablet layout grows. */
  wide: 1100,
  /** Interval option column beside the kettlebell on phones. */
  optionsColumn: 100,
  /** Smallest kettlebell area before Home starts scrolling. */
  heroMin: 230,
  /** Largest kettlebell on tablets. */
  bellTablet: 460,
  /** Height kept for the caption under the kettlebell. */
  bellCaption: 34,
  stroke: 10,
  icon: 30,
};
