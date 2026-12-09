import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { palette as c, radius, timerSize } from '@/theme';

const paths = {
  back: 'M15 5 L8 12 L15 19',
  up: 'M6 15 L12 9 L18 15',
  down: 'M6 9 L12 15 L18 9',
  close: 'M7 7 L17 17 M17 7 L7 17',
  plus: 'M12 5 V19 M5 12 H19',
  minus: 'M5 12 H19',
  list: 'M5 7 H19 M5 12 H19 M5 17 H13',
  pause: 'M9 5 V19 M15 5 V19',
  skip: 'M6 6 L13 12 L6 18 M13 6 L20 12 L13 18',
  previous: 'M18 6 L11 12 L18 18 M11 6 L4 12 L11 18',
  restart: 'M5 12 A7 7 0 1 0 7.1 7 M5 4 V8.5 H9.5',
  check: 'M5 12.5 L10 17.5 L19 7',
  edit: 'M4 20 H8 L18.5 9.5 L14.5 5.5 L4 16 Z M12.5 7.5 L16.5 11.5',
} as const;
export type IconName = keyof typeof paths;

export function Icon({
  name,
  color = c.text,
  size = 22,
}: {
  name: IconName;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export function PlayGlyph({ color, size }: { color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M7.5 4.5 L19.5 12 L7.5 19.5 Z"
        fill={color}
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress(): void;
  disabled?: boolean;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/** Soft raised circle that presses in; the hit area is always at least the 56px target. */
export function IconButton({
  icon,
  label,
  onPress,
  disabled = false,
  size = timerSize.target,
  color = c.accent,
  style,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={Math.max(0, (timerSize.target - size) / 2)}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        { width: size, height: size },
        pressed ? s.pressed : s.raised,
        disabled && s.disabled,
        style,
      ]}
    >
      <Icon name={icon} color={color} size={Math.round(size * 0.42)} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: c.bg,
  },
  raised: { boxShadow: c.raised },
  pressed: { backgroundColor: c.surface, boxShadow: c.inset },
  disabled: { opacity: 0.4 },
});
