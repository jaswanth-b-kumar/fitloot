import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { usePalette } from '@/theme';

/** Fades scrolled content out under a floating bottom action. */
export function BottomFade({ height }: { height: number }) {
  const c = usePalette();
  // Screens stay mounted on web, so gradient ids must be unique per instance.
  const gradient = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View pointerEvents="none" style={[s.fade, { height }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.bg} stopOpacity={0} />
            <Stop offset="0.45" stopColor={c.bg} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${gradient})`} />
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({ fade: { position: 'absolute', left: 0, right: 0, bottom: 0 } });
