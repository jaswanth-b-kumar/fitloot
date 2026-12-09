import type { ConfigContext } from 'expo/config';
import { palette } from './src/theme/palettes.ts';

export default ({ config }: ConfigContext) => ({
  ...config,
  backgroundColor: palette.bg,
  android: {
    ...config.android,
    adaptiveIcon: { ...config.android?.adaptiveIcon, backgroundColor: palette.bg },
  },
  plugins: config.plugins?.map((plugin) =>
    Array.isArray(plugin) && plugin[0] === 'expo-splash-screen'
      ? [plugin[0], { ...plugin[1], backgroundColor: palette.bg }]
      : plugin,
  ),
});
