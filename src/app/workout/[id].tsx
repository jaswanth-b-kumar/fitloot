import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlockCard } from '@/components/BlockCard';
import { BottomFade } from '@/components/BottomFade';
import { Choice } from '@/components/Choice';
import { IconButton } from '@/components/Icon';
import { StartButton } from '@/components/StartButton';
import { KettlebellClock } from '@/components/KettlebellClock';
import { errorMessage, getWorkout, removeWorkout, saveWorkout } from '@/data/workouts';
import { font, radius, size, space, timerSize, makeStyles, usePalette } from '@/theme';
import { blockLabels, newBlock, newWorkout } from '@/workout/blocks';
import { workoutPhases } from '@/workout/phases';
import { phasesSeconds } from '@/timer/phases';
import { clock } from '@/timer/total';
import type { Block, BlockKind, Workout } from '@/workout/types';

const kinds: BlockKind[] = ['warmup', 'interval', 'strength', 'cooldown'];

export default function WorkoutBuilder() {
  const c = usePalette();
  const s = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  // A new workout is saved only once the user changes something, so backing out leaves nothing behind.
  const [edited, setEdited] = useState(false);
  const { width } = useWindowDimensions();

  useEffect(() => {
    let live = true;
    (id === 'new' ? Promise.resolve(newWorkout()) : getWorkout(id)).then(
      (found) => {
        if (!live) return;
        if (found) {
          setEdited(false);
          setWorkout(found);
        } else setError('This workout no longer exists.');
      },
      (e) => {
        if (live) setError(errorMessage(e));
      },
    );
    return () => {
      live = false;
    };
  }, [id]);

  useEffect(() => {
    if (workout && edited) saveWorkout(workout).catch((e) => setError(errorMessage(e)));
  }, [workout, edited]);

  function change(update: (current: Workout) => Workout) {
    setEdited(true);
    setConfirming(false);
    setWorkout((current) => current && update(current));
  }
  const setBlock = (block: Block) =>
    change((w) => ({ ...w, blocks: w.blocks.map((b) => (b.id === block.id ? block : b)) }));
  const move = (index: number, direction: 1 | -1) =>
    change((w) => {
      const blocks = [...w.blocks];
      [blocks[index], blocks[index + direction]] = [blocks[index + direction], blocks[index]];
      return { ...w, blocks };
    });
  function add(kind: BlockKind) {
    const block = newBlock(kind);
    change((w) => {
      const blocks = [...w.blocks];
      // New blocks go before a closing cool-down so the order stays natural.
      const at =
        kind !== 'cooldown' && blocks.at(-1)?.kind === 'cooldown'
          ? blocks.length - 1
          : blocks.length;
      blocks.splice(at, 0, block);
      return { ...w, blocks };
    });
    setOpen(block.id);
  }
  async function start() {
    if (!workout) return;
    Keyboard.dismiss();
    try {
      await saveWorkout(workout);
      router.push({ pathname: '/player', params: { workout: workout.id } });
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  async function remove() {
    if (!workout) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    try {
      await removeWorkout(workout.id);
      router.back();
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.frame}>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.content}
        >
          <View style={s.header}>
            <IconButton icon="back" label="Back to workouts" color={c.text} onPress={back} />
            {workout && (
              <TextInput
                accessibilityLabel="Workout name"
                value={workout.name}
                maxLength={40}
                style={s.name}
                onChangeText={(name) => change((w) => ({ ...w, name }))}
                onBlur={() => {
                  if (!workout.name.trim()) change((w) => ({ ...w, name: 'Untitled workout' }));
                }}
              />
            )}
          </View>
          {error && (
            <Text accessibilityRole="alert" style={s.error}>
              {error}
            </Text>
          )}
          {workout && (
            <>
              <KettlebellClock
                size={Math.min(timerSize.builderRing, width * 0.55)}
                phases={workoutPhases(workout)}
                time={
                  (workoutPhases(workout).some((p) => !p.timed) ? '~' : '') +
                  clock(phasesSeconds(workoutPhases(workout)))
                }
                caption={`${workout.blocks.length} ${workout.blocks.length === 1 ? 'block' : 'blocks'}`}
              />
              {workout.blocks.length === 0 && (
                <Text style={s.hint}>Add blocks below to build your workout.</Text>
              )}
              {workout.blocks.map((block, index) => (
                <BlockCard
                  key={block.id}
                  block={block}
                  open={open === block.id}
                  first={index === 0}
                  last={index === workout.blocks.length - 1}
                  onToggle={() => setOpen(open === block.id ? null : block.id)}
                  onChange={setBlock}
                  onMove={(direction) => move(index, direction)}
                  onRemove={() =>
                    change((w) => ({ ...w, blocks: w.blocks.filter((b) => b.id !== block.id) }))
                  }
                />
              ))}
              <View style={s.add}>
                <Text style={s.addLabel}>Add block</Text>
                <View style={s.line}>
                  {kinds.map((kind) => (
                    <Choice
                      key={kind}
                      kind="chip"
                      label={`+ ${blockLabels[kind]}`}
                      selected={false}
                      onPress={() => add(kind)}
                    />
                  ))}
                </View>
              </View>
              {id !== 'new' || edited ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={remove}
                  style={[s.delete, confirming && s.deleteConfirm]}
                >
                  <Text style={[s.deleteText, confirming && s.deleteTextConfirm]}>
                    {confirming ? 'Tap again to delete this workout' : 'Delete workout'}
                  </Text>
                </Pressable>
              ) : null}
            </>
          )}
        </ScrollView>
        <BottomFade height={timerSize.start + 3 * space.md} />
        {workout && workout.blocks.length > 0 && (
          <StartButton label={`Start ${workout.name}`} onPress={start} style={s.start} />
        )}
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    frame: { flex: 1, width: '100%', maxWidth: timerSize.cap, alignSelf: 'center' },
    content: { padding: space.md, gap: space.lg, paddingBottom: timerSize.start + 3 * space.lg },
    header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    name: {
      flex: 1,
      minHeight: timerSize.target,
      fontFamily: font.heading,
      fontSize: 28,
      color: c.text,
      padding: 0,
    },
    error: { fontFamily: font.semi, fontSize: size.tab, color: c.danger },
    hint: { textAlign: 'center', fontFamily: font.semi, fontSize: size.tab, color: c.textMuted },
    add: { gap: space.sm, alignItems: 'center' },
    addLabel: {
      fontFamily: font.semi,
      fontSize: size.caption,
      color: c.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    line: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.sm },
    delete: {
      alignSelf: 'center',
      minHeight: timerSize.target,
      justifyContent: 'center',
      paddingHorizontal: space.lg,
      borderRadius: radius.pill,
    },
    deleteConfirm: { backgroundColor: c.danger },
    deleteText: { fontFamily: font.semi, fontSize: size.tab, color: c.danger },
    deleteTextConfirm: { color: c.onAccent },
    start: { position: 'absolute', alignSelf: 'center', bottom: space.md },
  }),
);
