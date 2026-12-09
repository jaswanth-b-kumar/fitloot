import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconButton } from '@/components/Icon';
import { StartButton } from '@/components/StartButton';
import { errorMessage, listWorkouts } from '@/data/workouts';
import { font, palette as c, radius, size, space, timerSize } from '@/theme';
import { phasesSeconds } from '@/timer/phases';
import { clock } from '@/timer/total';
import { workoutPhases } from '@/workout/phases';
import type { Workout } from '@/workout/types';

function describe(workout: Workout) {
  const phases = workoutPhases(workout);
  const time = (phases.some((phase) => !phase.timed) ? '~' : '') + clock(phasesSeconds(phases));
  return `${workout.blocks.length} ${workout.blocks.length === 1 ? 'block' : 'blocks'} · ${time}`;
}

export default function WorkoutsScreen() {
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
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.header}>
          <IconButton
            icon="back"
            label="Back to timer"
            color={c.text}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
          <Text accessibilityRole="header" style={s.title}>
            Workouts
          </Text>
        </View>
        {error && (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        )}
        {workouts?.length === 0 && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>No workouts yet</Text>
            <Text style={s.emptyText}>
              Combine a warm-up, interval blocks such as Tabata or EMOM, strength sets and a
              cool-down into one workout.
            </Text>
          </View>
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
                {describe(workout)}
              </Text>
            </Pressable>
            <StartButton
              diameter={timerSize.target}
              label={`Start ${workout.name}`}
              onPress={() => router.push({ pathname: '/player', params: { workout: workout.id } })}
            />
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/workout/[id]', params: { id: 'new' } })}
          style={({ pressed }) => [s.create, pressed && s.pressed]}
        >
          <Text style={s.createText}>+ New workout</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: {
    width: '100%',
    maxWidth: timerSize.cap,
    alignSelf: 'center',
    padding: space.md,
    gap: space.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  title: { fontFamily: font.heading, fontSize: size.heading, color: c.text },
  error: { fontFamily: font.semi, fontSize: size.tab, color: c.danger },
  empty: { gap: space.xs, paddingVertical: space.lg },
  emptyTitle: { fontFamily: font.heading, fontSize: 24, color: c.text },
  emptyText: { fontFamily: font.semi, fontSize: size.tab, color: c.textMuted, lineHeight: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: timerSize.card,
    backgroundColor: c.bg,
    boxShadow: c.raised,
  },
  rowText: { flex: 1, minHeight: timerSize.target, justifyContent: 'center' },
  name: { fontFamily: font.heading, fontSize: 24, color: c.text },
  meta: { fontFamily: font.semi, fontSize: size.caption, color: c.textMuted },
  create: {
    minHeight: timerSize.target,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: c.bg,
    boxShadow: c.raised,
  },
  pressed: { backgroundColor: c.surface, boxShadow: c.inset },
  createText: { fontFamily: font.bold, fontSize: 16, color: c.accent },
});
