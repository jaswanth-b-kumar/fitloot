import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { errorMessage, listWorkouts } from '@/data/workouts';
import { font, palette as c, radius, size, space, timerSize } from '@/theme';
import { phasesSeconds } from '@/timer/phases';
import { clock } from '@/timer/total';
import { workoutPhases } from '@/workout/phases';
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
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [error, setError] = useState<string | null>(null);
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New workout"
        onPress={create}
        style={({ pressed }) => [s.create, pressed && s.pressed]}
      >
        <View style={s.createIcon}>
          <Icon name="plus" color={c.bg} size={22} />
        </View>
        <View style={s.createText}>
          <Text style={s.createTitle}>New workout</Text>
          <Text style={s.createHint}>Warm-up, intervals, strength sets and a cool-down</Text>
        </View>
      </Pressable>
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

const s = StyleSheet.create({
  list: { gap: space.md },
  create: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: timerSize.card,
    backgroundColor: c.bg,
    boxShadow: c.raised,
  },
  pressed: { backgroundColor: c.surface, boxShadow: c.inset },
  createIcon: {
    width: timerSize.small,
    height: timerSize.small,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.accent,
  },
  createText: { flex: 1, gap: 2 },
  createTitle: { fontFamily: font.heading, fontSize: 22, color: c.text },
  createHint: { fontFamily: font.semi, fontSize: size.caption, color: c.textMuted },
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
});
