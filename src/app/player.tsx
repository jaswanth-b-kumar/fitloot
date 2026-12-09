import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, IconButton } from '@/components/Icon';
import { KettlebellClock } from '@/components/KettlebellClock';
import { StartButton } from '@/components/StartButton';
import { errorMessage, getWorkout } from '@/data/workouts';
import { font, palette as c, radius, size, space, timerSize } from '@/theme';
import { coachLine } from '@/timer/coach';
import { intervalPhases, phasesSeconds, type Phase } from '@/timer/phases';
import { presets } from '@/timer/presets';
import { clock } from '@/timer/total';
import { useRun } from '@/timer/useRun';
import { workoutPhases } from '@/workout/phases';

function numberParam(raw: unknown, fallback: number, min: number, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(raw);
  return typeof raw === 'string' && Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback;
}
const close = () => router.canGoBack() ? router.back() : router.replace('/');

/** Loads what to run (a saved workout or the quick-timer params), then hands it to Run. */
export default function Player() {
  const p = useLocalSearchParams();
  const workoutId = typeof p.workout === 'string' ? p.workout : null;
  const [loaded, setLoaded] = useState<{ title: string; phases: Phase[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (workoutId) {
      getWorkout(workoutId).then(w => w ? setLoaded({ title: w.name, phases: workoutPhases(w) }) : setError('This workout no longer exists.'),
        e => setError(errorMessage(e)));
      return;
    }
    const base = presets.Tabata;
    setLoaded({
      title: 'Quick timer',
      phases: intervalPhases({
        work: numberParam(p.work, base.work, 5), rest: numberParam(p.rest, base.rest, 0),
        rounds: numberParam(p.rounds, base.rounds, 1, 99), warmupSeconds: numberParam(p.warmupSeconds, base.warmupSeconds, 1),
        warmup: p.warmup === undefined ? base.warmup : p.warmup === 'true', finalRest: p.finalRest === 'true',
      }),
    });
  }, [workoutId, p.work, p.rest, p.rounds, p.warmupSeconds, p.warmup, p.finalRest]);

  if (error || (loaded && loaded.phases.length === 0)) return <SafeAreaView style={s.center}>
    <Text style={s.message}>{error ?? 'This workout has no steps yet.'}</Text>
    <IconButton icon="back" label="Back" color={c.text} onPress={close} />
  </SafeAreaView>;
  if (!loaded) return <SafeAreaView style={s.screen} />;
  return <Run title={loaded.title} phases={loaded.phases} />;
}

const phaseName = { prepare: 'Get ready', work: 'Work', rest: 'Rest' } as const;

function Run({ title, phases }: { title: string; phases: Phase[] }) {
  useKeepAwake();
  const run = useRun(phases);
  const { width, height } = useWindowDimensions();
  const [confirmRestart, setConfirmRestart] = useState(false);
  const bell = Math.min(width - 2 * space.lg, height * 0.38, timerSize.bell);

  if (run.done) {
    const total = phasesSeconds(phases);
    return <SafeAreaView style={s.center}>
      <KettlebellClock size={bell} mode="done" time="Done" caption={`${title} · ${clock(total)}`} />
      <Text accessibilityRole="header" style={s.doneTitle}>Workout complete</Text>
      <Text style={s.message}>That’s {phases.filter(phase => phase.kind === 'work').length} work sets in the bag.</Text>
      <View style={s.row}>
        <Pressable accessibilityRole="button" onPress={close} style={({ pressed }) => [s.pill, pressed && s.pressed]}><Text style={s.pillText}>Close</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={run.restart} style={({ pressed }) => [s.pill, pressed && s.pressed]}><Text style={s.pillText}>Go again</Text></Pressable>
      </View>
    </SafeAreaView>;
  }

  const { phase, remaining, paused } = run;
  const timed = remaining !== null;
  const shown = timed ? clock(Math.ceil(remaining)) : 'GO';
  const color = c[phase.kind];
  return <SafeAreaView style={s.screen}>
    <View style={s.frame}>
      <View style={s.top}>
        <IconButton icon="close" label="End workout" color={c.text} onPress={close} />
        <View style={s.titleBox}>
          <Text numberOfLines={1} style={s.title}>{title}</Text>
          <Text style={s.meta}>Step {run.index + 1} of {phases.length} · {clock(Math.ceil(run.totalLeft))} left</Text>
        </View>
        <IconButton icon="restart" label={confirmRestart ? 'Confirm restart' : 'Restart workout'} color={confirmRestart ? c.danger : c.textMuted}
          onPress={() => { if (confirmRestart) { run.restart(); setConfirmRestart(false); } else setConfirmRestart(true); }} />
      </View>
      {confirmRestart && <Text style={s.confirm}>Tap restart again to start over</Text>}

      <View style={s.stage}>
        <View accessibilityLiveRegion="polite" style={[s.chip, { backgroundColor: color }]}>
          <Text style={[s.chipText, { color: phase.kind === 'work' ? c.onWork : phase.kind === 'rest' ? c.onRest : c.onPrepare }]}>{phaseName[phase.kind]}</Text>
        </View>
        <Text numberOfLines={2} style={s.label}>{phase.label}</Text>
        <KettlebellClock size={bell} mode={phase.kind} time={shown} remaining={paused ? null : remaining}
          remainingFraction={run.remainingFraction} caption={run.next ? `Next: ${run.next.label.split(' · ')[0]}` : 'Last step'} />
        <Text accessibilityLiveRegion="polite" style={[s.coach, { color: phase.kind === 'work' ? c.text : c.textMuted }]}>
          {paused ? 'Paused' : coachLine(phase, remaining, run.next)}
        </Text>
      </View>

      <View style={s.controls}>
        <View style={s.side} />
        {timed
          ? paused
            ? <StartButton label="Resume" onPress={run.resume} />
            : <Pressable accessibilityRole="button" accessibilityLabel="Pause" onPress={run.pause} style={({ pressed }) => [s.big, pressed && s.pressed]}>
                <Icon name="pause" color={c.accent} size={34} />
              </Pressable>
          : <Pressable accessibilityRole="button" accessibilityLabel="Set done" onPress={run.skip} style={({ pressed }) => [s.done, pressed && s.pressed]}>
              <Icon name="check" color={c.onAccent} size={26} /><Text style={s.doneText}>Done</Text>
            </Pressable>}
        <View style={s.side}>
          {timed && <IconButton icon="skip" label="Skip to next step" color={c.textMuted} onPress={run.skip} />}
        </View>
      </View>
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  frame: { flex: 1, width: '100%', maxWidth: timerSize.cap, alignSelf: 'center', padding: space.md },
  center: { flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: space.lg, gap: space.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  titleBox: { flex: 1, alignItems: 'center' },
  title: { fontFamily: font.heading, fontSize: 22, color: c.text },
  meta: { fontFamily: font.semi, fontSize: size.caption, color: c.textMuted },
  confirm: { textAlign: 'right', fontFamily: font.semi, fontSize: size.caption, color: c.danger },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  chip: { paddingHorizontal: space.lg, paddingVertical: space.xs, borderRadius: radius.pill },
  chipText: { fontFamily: font.extraItalic, fontSize: 16, letterSpacing: 2, textTransform: 'uppercase' },
  label: { textAlign: 'center', fontFamily: font.semi, fontSize: 15, color: c.text, minHeight: 20 },
  coach: { textAlign: 'center', fontFamily: font.heading, fontSize: 26, minHeight: 32 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xl, paddingBottom: space.md },
  side: { width: timerSize.target, alignItems: 'center' },
  big: { width: timerSize.start, height: timerSize.start, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg, boxShadow: c.raised },
  done: { flexDirection: 'row', gap: space.sm, height: timerSize.start, paddingHorizontal: space.xl, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent, boxShadow: c.glow },
  doneText: { fontFamily: font.bold, fontSize: 20, color: c.onAccent },
  pressed: { backgroundColor: c.surface, boxShadow: c.inset },
  doneTitle: { fontFamily: font.heading, fontSize: size.heading, color: c.text },
  message: { textAlign: 'center', fontFamily: font.semi, fontSize: size.tab, color: c.textMuted },
  row: { flexDirection: 'row', gap: space.md },
  pill: { minHeight: timerSize.target, paddingHorizontal: space.xl, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: c.bg, boxShadow: c.raised },
  pillText: { fontFamily: font.bold, fontSize: 16, color: c.accent },
});
