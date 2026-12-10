import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { font, size as type, space, makeStyles, usePalette } from '@/theme';
import { mix } from '@/theme/color';
import { clock } from '@/timer/total';
import { Icon } from './Icon';

/** How far a keycap travels when pressed: the visible depth of its side. */
const DEPTH = 4;
const DISPLAY = 40;
/** Hold-to-repeat: first repeat after HOLD ms, then faster down to FASTEST ms between steps. */
const HOLD = 380;
const FIRST = 140;
const FASTEST = 45;

/** "90" → 1:30 (0:90), "130" → 1:30, "1:30" → 1:30; counts are plain numbers. */
function parse(raw: string, count: boolean) {
  if (!raw) return null;
  if (count) return Number(raw);
  const [m, sec] = raw.split(':');
  return sec !== undefined
    ? Number(m) * 60 + Number(sec || 0)
    : Number(raw.slice(0, -2) || 0) * 60 + Number(raw.slice(-2));
}

const tick = () => {
  if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

/** A 3D keycap: a darker base shows as the key's side; the cap sinks into it while pressed. */
function Key({
  icon,
  label,
  disabled,
  primary,
  onStep,
}: {
  icon: 'plus' | 'minus';
  label: string;
  disabled: boolean;
  primary?: boolean;
  onStep(): boolean;
}) {
  const c = usePalette();
  const s = useStyles();
  const [down] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  const press = (to: number) =>
    Animated.spring(down, {
      toValue: to,
      useNativeDriver: Platform.OS !== 'web',
      speed: 40,
      bounciness: to ? 0 : 10,
    }).start();

  // A tap steps once on release (web can skip press-in on quick clicks); holding starts a repeat
  // that speeds up the longer it is held, and then the release adds nothing.
  const repeated = useRef(false);
  const step = () => {
    if (!onStep()) return false;
    tick();
    return true;
  };
  function start() {
    stop();
    press(1);
    repeated.current = false;
    let gap = FIRST;
    const repeat = () => {
      if (!step()) return stop();
      repeated.current = true;
      gap = Math.max(FASTEST, gap * 0.86);
      timer.current = setTimeout(repeat, gap);
    };
    timer.current = setTimeout(repeat, HOLD);
  }
  function end() {
    stop();
    press(0);
  }
  function tap() {
    if (!repeated.current) step();
    repeated.current = false;
  }

  const face = disabled ? c.surface : primary ? c.accent : c.bg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Hold to repeat"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={start}
      onPressOut={end}
      onPress={tap}
      hitSlop={4}
      style={[s.key, { backgroundColor: mix(face, '#000000', primary ? 0.32 : 0.22) }]}
    >
      <Animated.View
        style={[
          s.cap,
          {
            backgroundColor: face,
            borderTopColor: mix(face, '#ffffff', 0.45),
            transform: [
              { translateY: down.interpolate({ inputRange: [0, 1], outputRange: [-DEPTH, 0] }) },
            ],
          },
        ]}
      >
        <Icon name={icon} size={16} color={disabled ? c.textMuted : primary ? c.bg : c.accent} />
      </Animated.View>
    </Pressable>
  );
}

interface Props {
  label: string;
  value: number;
  min: number;
  max?: number;
  /** A count (rounds) instead of seconds. */
  count?: boolean;
  /** Shows "Off" at 0, for steps that zero switches off. */
  offAtZero?: boolean;
  step?: number;
  onChange(value: number): void;
}

/**
 * A setting module: an inset display whose digits roll like an odometer, over two 3D keycaps that
 * press down and repeat (faster and faster) while held. Tap the display to type a value.
 */
export function Stepper({
  label,
  value,
  min,
  count = false,
  max = count ? 99 : 5999,
  offAtZero = false,
  step = count ? 1 : 5,
  onChange,
}: Props) {
  const c = usePalette();
  const s = useStyles();
  const text = (n: number) => (offAtZero && n === 0 ? 'Off' : count ? String(n) : clock(n));
  // Odometer: keep the previous value to roll it out while the new one rolls in.
  const [shown, setShown] = useState(value);
  const [prev, setPrev] = useState(value);
  if (shown !== value) {
    setPrev(shown);
    setShown(value);
  }
  const [roll] = useState(() => new Animated.Value(1));
  useEffect(() => {
    roll.setValue(0);
    Animated.timing(roll, {
      toValue: 1,
      duration: 170,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [shown, roll]);
  const dir = shown > prev ? 1 : -1;

  // Holding a key steps from the latest value, not the one captured when the press began.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  const stepBy = (d: 1 | -1) => () => {
    const next = Math.min(max, Math.max(min, latest.current + d * step));
    if (next === latest.current) return false;
    latest.current = next;
    onChange(next);
    return true;
  };

  const [draft, setDraft] = useState<string | null>(null);
  function commit() {
    const n = draft === null ? null : parse(draft, count);
    if (n !== null && !Number.isNaN(n)) onChange(Math.min(max, Math.max(min, n)));
    setDraft(null);
  }

  const unit = count ? '' : ' seconds';
  return (
    <View style={s.module}>
      <Text numberOfLines={1} style={s.label}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text(value)}. Tap to type`}
        onPress={() => setDraft('')}
        style={s.display}
      >
        {draft === null ? (
          <>
            <Animated.Text
              numberOfLines={1}
              style={[
                s.value,
                {
                  opacity: roll.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                  transform: [
                    {
                      translateY: roll.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -dir * DISPLAY * 0.7],
                      }),
                    },
                  ],
                },
              ]}
            >
              {text(prev)}
            </Animated.Text>
            <Animated.Text
              numberOfLines={1}
              style={[
                s.value,
                {
                  opacity: roll,
                  transform: [
                    {
                      translateY: roll.interpolate({
                        inputRange: [0, 1],
                        outputRange: [dir * DISPLAY * 0.7, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              {text(value)}
            </Animated.Text>
          </>
        ) : (
          <TextInput
            autoFocus
            accessibilityLabel={`${label}, ${count ? 'count' : 'minutes and seconds'}`}
            keyboardType="number-pad"
            returnKeyType="done"
            value={draft}
            placeholder={text(value)}
            placeholderTextColor={c.textMuted}
            onChangeText={(raw) => {
              if ((count ? /^\d{0,2}$/ : /^\d{0,4}(:\d{0,2})?$/).test(raw)) setDraft(raw);
            }}
            onSubmitEditing={commit}
            onBlur={commit}
            style={[s.value, s.input]}
          />
        )}
      </Pressable>
      <View style={s.keys}>
        <Key
          icon="minus"
          label={`Decrease ${label} by ${step}${unit}`}
          disabled={value <= min}
          onStep={stepBy(-1)}
        />
        <Key
          icon="plus"
          primary
          label={`Increase ${label} by ${step}${unit}`}
          disabled={value >= max}
          onStep={stepBy(1)}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    module: {
      flex: 1,
      alignItems: 'stretch',
      gap: 6,
      padding: space.xs + 1,
      paddingTop: space.xs + 2,
      borderRadius: 20,
      backgroundColor: c.bg,
      boxShadow: c.raised,
    },
    label: {
      textAlign: 'center',
      fontFamily: font.semi,
      fontSize: type.caption,
      color: c.textMuted,
    },
    display: {
      height: DISPLAY,
      borderRadius: 13,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      boxShadow: c.inset,
    },
    value: {
      position: 'absolute',
      width: '100%',
      textAlign: 'center',
      fontFamily: font.heading,
      fontSize: 24,
      color: c.text,
      fontVariant: ['tabular-nums'],
    },
    input: { position: 'relative', height: '100%', padding: 0 },
    keys: { flexDirection: 'row', gap: 6, paddingBottom: 1 },
    key: { flex: 1, height: 34, borderRadius: 12, marginTop: DEPTH },
    cap: {
      flex: 1,
      borderRadius: 12,
      borderTopWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);
