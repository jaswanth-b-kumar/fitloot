import { useId } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { radius, timerSize, makeStyles, usePalette } from '@/theme';
import { PlayGlyph } from './Icon';

/** Round gradient play button with a coloured glow, as in the reference's floating action. */
export function StartButton({
  label,
  onPress,
  diameter = timerSize.start,
  style,
}: {
  label: string;
  onPress(): void;
  diameter?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const c = usePalette();
  const s = useStyles();
  // Screens stay mounted on web, so gradient ids must be unique per instance.
  const gradient = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const r = diameter / 2;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        s.wrap,
        { width: diameter, height: diameter },
        pressed && s.pressed,
        style,
      ]}
    >
      <Svg width={diameter} height={diameter} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0.3" stopColor={c.accent} />
            <Stop offset="1" stopColor={c.accentEnd} />
          </LinearGradient>
        </Defs>
        <Circle cx={r} cy={r} r={r} fill={`url(#${gradient})`} />
      </Svg>
      <View style={s.glyph}>
        <PlayGlyph color={c.onAccent} size={Math.round(diameter * 0.4)} />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    wrap: {
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.pill,
      boxShadow: c.glow,
    },
    // Absolutely positioned layers paint above static ones on web, so lift the glyph explicitly.
    glyph: { zIndex: 1, marginLeft: 2 },
    pressed: { transform: [{ scale: 0.96 }] },
  }),
);
