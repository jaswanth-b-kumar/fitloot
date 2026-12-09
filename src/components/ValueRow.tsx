import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { font, hairline, timerSize, makeStyles } from '@/theme';
import { clock } from '@/timer/total';
import { IconButton } from './Icon';

interface Props {
  label: string;
  value: number;
  min: number;
  /** A count (rounds, sets, reps) instead of a duration in seconds. */
  count?: boolean;
  max?: number;
  step?: number;
  unit?: string;
  compact?: boolean;
  onChange(value: number): void;
}

export function ValueRow({
  label,
  value,
  min,
  count = false,
  max = count ? 99 : 5999,
  step = count ? 1 : 5,
  unit = count ? 'rounds' : 'seconds',
  compact = false,
  onChange,
}: Props) {
  const s = useStyles();
  const [draft, setDraft] = useState<string | null>(null);
  const update = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  function type(raw: string) {
    if (!(count ? /^\d{0,2}$/ : /^\d{0,4}(:\d{0,2})?$/).test(raw)) return;
    setDraft(raw);
    if (!raw) return;
    const [minutes, seconds] = raw.split(':');
    // "90" means 0:90 → 1:30, "130" means 1:30, "1:30" means 1:30.
    update(
      count
        ? Number(raw)
        : seconds !== undefined
          ? Number(minutes) * 60 + Number(seconds || 0)
          : Number(raw.slice(0, -2) || 0) * 60 + Number(raw.slice(-2)),
    );
  }
  const button = (direction: 1 | -1) => (
    <IconButton
      icon={direction < 0 ? 'minus' : 'plus'}
      size={compact ? timerSize.compactTarget : timerSize.target}
      label={`${direction < 0 ? 'Decrease' : 'Increase'} ${label} by ${step} ${unit}`}
      disabled={direction < 0 ? value <= min : value >= max}
      onPress={() => {
        setDraft(null);
        update(value + direction * step);
      }}
    />
  );
  return (
    <View style={[s.row, compact && s.compact]}>
      <Text style={s.label}>{label}</Text>
      {button(-1)}
      <TextInput
        accessibilityLabel={`${label}, ${count ? unit : 'minutes and seconds'}`}
        selectTextOnFocus
        keyboardType="number-pad"
        returnKeyType="done"
        value={draft ?? (count ? String(value) : clock(value))}
        onChangeText={type}
        onBlur={() => setDraft(null)}
        style={s.input}
      />
      {button(1)}
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    row: {
      minHeight: timerSize.row,
      borderBottomWidth: hairline,
      borderColor: c.divider,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    compact: { minHeight: timerSize.target + 4 },
    label: { flex: 1, fontFamily: font.semi, fontSize: timerSize.label, color: c.textMuted },
    input: {
      width: timerSize.input,
      height: timerSize.target,
      textAlign: 'center',
      padding: 0,
      fontFamily: font.heading,
      fontSize: timerSize.value,
      color: c.text,
    },
  }),
);
