import type { ConfigContext } from 'expo/config';
import { dark, light } from './src/theme/palettes.ts';

export default ({ config }: ConfigContext) => ({
  ...config,
  backgroundColor: light.bg,
  android: {
    ...config.android,
    adaptiveIcon: { ...config.android?.adaptiveIcon, backgroundColor: light.bg },
  },
  plugins: config.plugins?.map((plugin) =>
    Array.isArray(plugin) && plugin[0] === 'expo-splash-screen'
      ? [plugin[0], { ...plugin[1], backgroundColor: light.bg, dark: { backgroundColor: dark.bg } }]
      : plugin,
  ),
});
