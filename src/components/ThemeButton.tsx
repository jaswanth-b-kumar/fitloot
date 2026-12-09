import { timerSize, useThemeMode, type ThemeMode } from '@/theme';
import { IconButton, type IconName } from './Icon';

const NEXT: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };
const ICON: Record<ThemeMode, IconName> = { system: 'auto', light: 'sun', dark: 'moon' };
const NAME: Record<ThemeMode, string> = { system: 'match phone', light: 'light', dark: 'dark' };

/** Cycles the look: match the phone → light → dark. The icon shows the current choice. */
export function ThemeButton() {
  const { mode, setMode } = useThemeMode();
  return (
    <IconButton
      icon={ICON[mode]}
      size={timerSize.chip}
      label={`Theme: ${NAME[mode]}. Tap for ${NAME[NEXT[mode]]}`}
      onPress={() => setMode(NEXT[mode])}
    />
  );
}
