import { Keyboard, Pressable, StyleSheet, Text } from 'react-native';
import { font, radius, size, space, timerSize, makeStyles } from '@/theme';

/** Segment of a pill control, a variant chip, or an on/off toggle chip. Selected = pressed in. */
export function Choice({
  label,
  selected,
  onPress,
  kind,
}: {
  label: string;
  selected: boolean;
  onPress(): void;
  kind: 'segment' | 'chip' | 'toggle';
}) {
  const s = useStyles();
  const toggle = kind === 'toggle';
  return (
    <Pressable
      accessibilityRole={toggle ? 'switch' : 'button'}
      accessibilityLabel={label}
      accessibilityState={toggle ? { checked: selected } : { selected }}
      hitSlop={kind === 'segment' ? 0 : (timerSize.target - timerSize.chip) / 2}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
      style={[
        s.base,
        kind === 'segment' ? s.segment : s.chip,
        selected ? s.on : kind !== 'segment' && s.off,
      ]}
    >
      <Text numberOfLines={1} style={[s.text, selected && s.textOn]}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    base: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
    segment: { flex: 1 },
    chip: { minHeight: timerSize.chip, paddingHorizontal: space.md },
    on: { backgroundColor: c.surface, boxShadow: c.inset },
    off: { backgroundColor: c.bg, boxShadow: c.raised },
    text: { fontFamily: font.semi, fontSize: size.tab, color: c.textMuted },
    textOn: { fontFamily: font.bold, color: c.accent },
  }),
);
