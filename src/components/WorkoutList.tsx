import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { errorMessage, listWorkouts, saveWorkout } from '@/data/workouts';
import { font, radius, size, space, timerSize, makeStyles, usePalette } from '@/theme';
import { phasesSeconds } from '@/timer/phases';
import { clock } from '@/timer/total';
import { workoutPhases } from '@/workout/phases';
import { pickWorkoutSheet, shareTemplate } from '@/workout/sheetFile';
import type { Workout } from '@/workout/types';
import { Icon } from './Icon';
import { StartButton } from './StartButton';

function describe(workout: Workout) {
  const phases = workoutPhases(workout);
  const time = (phases.some((phase) => !phase.timed) ? '~' : '') + clock(phasesSeconds(phases));
  return `${workout.blocks.length} ${workout.blocks.length === 1 ? 'block' : 'blocks'} · ${time}`;
}

const create = () => router.push({ pathname: '/workout/[id]', params: { id: 'new' } });

/** The user's own workouts: build one, edit one, or start one. Reloads whenever Home is focused. */
export function WorkoutList() {
  const c = usePalette();
  const s = useStyles();
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string; details: string[] } | null>(
    null,
  );
  const reload = () => listWorkouts().then(setWorkouts, (e) => setError(errorMessage(e)));

  async function importSheet() {
    setNotice(null);
    setBusy(true);
    try {
      const result = await pickWorkoutSheet();
      if (!result) return;
      for (const workout of result.workouts) await saveWorkout(workout);
      const n = result.workouts.length;
      setNotice(
        n
          ? {
              ok: true,
              text: `Imported ${n} ${n === 1 ? 'workout' : 'workouts'}${result.problems.length ? ` · ${result.problems.length} ${result.problems.length === 1 ? 'note' : 'notes'}` : ''}`,
              details: result.problems,
            }
          : {
              ok: false,
              text: 'No workouts found. Check the file has a Block column, or start from the template.',
              details: result.problems,
            },
      );
      await reload();
    } catch (e) {
      setNotice({ ok: false, text: `Couldn't import: ${errorMessage(e)}`, details: [] });
    } finally {
      setBusy(false);
    }
  }
  async function template() {
    try {
      await shareTemplate();
    } catch (e) {
      setNotice({
        ok: false,
        text: `Couldn't create the template: ${errorMessage(e)}`,
        details: [],
      });
    }
  }

  useFocusEffect(
    useCallback(() => {
      let live = true;
      listWorkouts().then(
        (list) => {
          if (live) {
            setWorkouts(list);
            setError(null);
          }
        },
        (e) => {
          if (live) setError(errorMessage(e));
        },
      );
      return () => {
        live = false;
      };
    }, []),
  );

  return (
    <View style={s.list}>
      {/* Building workouts is the app's main job, so creating one leads the screen. */}
      <View style={s.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add workout"
          onPress={create}
          style={({ pressed }) => [s.action, pressed && s.pressed]}
        >
          <View style={[s.actionIcon, s.primaryIcon]}>
            <Icon name="plus" color={c.bg} size={20} />
          </View>
          <Text style={s.actionTitle}>Add workout</Text>
          <Text style={s.actionHint}>Build it block by block</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Import workouts from Excel or CSV"
          accessibilityState={{ busy, disabled: busy }}
          disabled={busy}
          onPress={importSheet}
          style={({ pressed }) => [s.action, pressed && s.pressed]}
        >
          <View style={s.actionIcon}>
            {busy ? (
              <ActivityIndicator color={c.accent} />
            ) : (
              <Icon name="up" color={c.accent} size={20} />
            )}
          </View>
          <Text style={s.actionTitle}>Import</Text>
          <Text style={s.actionHint}>From Excel or CSV</Text>
        </Pressable>
      </View>
      <Pressable accessibilityRole="link" onPress={template} hitSlop={8} style={s.templateLink}>
        <Icon name="down" color={c.accent} size={14} />
        <Text style={s.templateText}>Get the Excel template</Text>
      </Pressable>
      {notice && (
        <View accessibilityRole="alert" style={[s.notice, !notice.ok && s.noticeError]}>
          <View style={s.noticeHead}>
            <Icon
              name={notice.ok ? 'check' : 'close'}
              color={notice.ok ? c.accent : c.danger}
              size={16}
            />
            <Text style={s.noticeText}>{notice.text}</Text>
            <Pressable accessibilityLabel="Dismiss" hitSlop={10} onPress={() => setNotice(null)}>
              <Icon name="close" color={c.textMuted} size={14} />
            </Pressable>
          </View>
          {notice.details.slice(0, 5).map((d) => (
            <Text key={d} style={s.noticeDetail}>
              • {d}
            </Text>
          ))}
          {notice.details.length > 5 && (
            <Text style={s.noticeDetail}>…and {notice.details.length - 5} more</Text>
          )}
        </View>
      )}
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {workouts && workouts.length > 0 && (
        <Text accessibilityRole="header" style={s.section}>
          My workouts · {workouts.length}
        </Text>
      )}
      {workouts?.length === 0 && (
        <Text style={s.emptyText}>
          No workouts yet. Build your own, or try a quick timer from the tabs above.
        </Text>
      )}
      {workouts?.map((workout) => (
        <View key={workout.id} style={s.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${workout.name}, ${describe(workout)}`}
            style={s.rowText}
            onPress={() => router.push({ pathname: '/workout/[id]', params: { id: workout.id } })}
          >
            <Text numberOfLines={1} style={s.name}>
              {workout.name}
            </Text>
            <Text numberOfLines={1} style={s.meta}>
              {describe(workout)} · tap to edit
            </Text>
          </Pressable>
          <StartButton
            diameter={timerSize.small}
            label={`Start ${workout.name}`}
            onPress={() => router.push({ pathname: '/player', params: { workout: workout.id } })}
          />
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    list: { gap: space.md },
    actions: { flexDirection: 'row', gap: space.md },
    action: {
      flex: 1,
      gap: 2,
      padding: space.md,
      borderRadius: timerSize.card,
      backgroundColor: c.bg,
      boxShadow: c.raised,
    },
    actionIcon: {
      width: timerSize.small - 4,
      height: timerSize.small - 4,
      marginBottom: space.sm,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      boxShadow: c.inset,
    },
    primaryIcon: { backgroundColor: c.accent, boxShadow: c.raised },
    actionTitle: { fontFamily: font.heading, fontSize: 20, color: c.text },
    actionHint: { fontFamily: font.semi, fontSize: size.caption, color: c.textMuted },
    templateLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      alignSelf: 'center',
      marginTop: -space.xs,
    },
    templateText: { fontFamily: font.bold, fontSize: size.caption, color: c.accent },
    notice: {
      gap: 4,
      padding: space.md,
      borderRadius: 18,
      backgroundColor: c.surface,
      boxShadow: c.inset,
    },
    noticeError: { borderWidth: 1, borderColor: c.danger },
    noticeHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    noticeText: { flex: 1, fontFamily: font.bold, fontSize: size.tab, color: c.text },
    noticeDetail: {
      fontFamily: font.semi,
      fontSize: size.caption,
      color: c.textMuted,
      lineHeight: 17,
    },
    pressed: { backgroundColor: c.surface, boxShadow: c.inset },
    error: { fontFamily: font.semi, fontSize: size.tab, color: c.danger },
    section: {
      marginTop: space.xs,
      fontFamily: font.bold,
      fontSize: size.caption,
      color: c.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    emptyText: {
      fontFamily: font.semi,
      fontSize: size.tab,
      color: c.textMuted,
      lineHeight: 20,
      textAlign: 'center',
      paddingVertical: space.lg,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.sm,
      paddingLeft: space.md,
      paddingRight: space.sm,
      borderRadius: timerSize.card,
      backgroundColor: c.bg,
      boxShadow: c.raised,
    },
    rowText: { flex: 1, minHeight: timerSize.small, justifyContent: 'center' },
    name: { fontFamily: font.heading, fontSize: 22, color: c.text },
    meta: { fontFamily: font.semi, fontSize: size.caption, color: c.textMuted },
  }),
);
