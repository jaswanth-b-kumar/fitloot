import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { font, size, space, timerSize, makeStyles, usePalette, type Palette } from '@/theme';
import { configFor } from '@/timer/presets';
import { phasesSeconds } from '@/timer/phases';
import { clock } from '@/timer/total';
import { inWorkout } from '@/workout/blocks';
import { blockPhases, blockTitle } from '@/workout/phases';
import type { Block } from '@/workout/types';
import { IconButton } from './Icon';
import { ActivityPicker } from './ActivityPicker';
import { ValueRow } from './ValueRow';

const stripeFor = (c: Palette): Record<Block['kind'], string> => ({
  warmup: c.prepare,
  cooldown: c.prepare,
  interval: c.work,
  strength: c.rest,
});

function summary(block: Block) {
  const phases = blockPhases(block);
  const time = (phases.some((phase) => !phase.timed) ? '~' : '') + clock(phasesSeconds(phases));
  switch (block.kind) {
    case 'interval':
      return `${block.timer.rounds} × ${block.timer.work}s${block.timer.rest ? ` / ${block.timer.rest}s` : ''} · ${time}`;
    case 'strength':
      return `${block.rest}s rest · ${time}`;
    default:
      return time;
  }
}

interface Props {
  block: Block;
  first: boolean;
  last: boolean;
  open: boolean;
  onToggle(): void;
  onChange(block: Block): void;
  onMove(direction: 1 | -1): void;
  onRemove(): void;
}

export function BlockCard({
  block,
  first,
  last,
  open,
  onToggle,
  onChange,
  onMove,
  onRemove,
}: Props) {
  const c = usePalette();
  const s = useStyles();
  const title = blockTitle(block);
  return (
    <View style={s.card}>
      <View style={s.head}>
        <View style={[s.stripe, { backgroundColor: stripeFor(c)[block.kind] }]} />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={`${title}, ${summary(block)}`}
          accessibilityHint={open ? 'Collapses the block' : 'Opens the block settings'}
          onPress={onToggle}
          style={s.titleArea}
        >
          <Text numberOfLines={1} style={s.title}>
            {title}
          </Text>
          <Text numberOfLines={1} style={s.summary}>
            {summary(block)}
          </Text>
        </Pressable>
        <IconButton
          icon="up"
          size={timerSize.small}
          color={c.textMuted}
          label={`Move ${title} up`}
          disabled={first}
          onPress={() => onMove(-1)}
        />
        <IconButton
          icon="down"
          size={timerSize.small}
          color={c.textMuted}
          label={`Move ${title} down`}
          disabled={last}
          onPress={() => onMove(1)}
        />
        <IconButton
          icon="close"
          size={timerSize.small}
          color={c.danger}
          label={`Remove ${title}`}
          onPress={onRemove}
        />
      </View>
      {open && <View style={s.body}>{editor(block, onChange, c, s)}</View>}
    </View>
  );
}

function editor(
  block: Block,
  onChange: (block: Block) => void,
  c: Palette,
  s: ReturnType<typeof useStyles>,
) {
  switch (block.kind) {
    case 'warmup':
    case 'cooldown':
      return (
        <ValueRow
          label="Duration"
          value={block.seconds}
          min={30}
          max={3600}
          step={30}
          onChange={(seconds) => onChange({ ...block, seconds })}
        />
      );
    case 'interval': {
      const timer = (patch: Partial<typeof block.timer>) =>
        onChange({ ...block, option: null, timer: { ...block.timer, ...patch } });
      return (
        <>
          <ActivityPicker
            activity={block.preset}
            option={block.option ?? null}
            onSelect={(activity, option) =>
              onChange({
                ...block,
                preset: activity,
                option,
                timer: inWorkout(configFor(activity, option)),
              })
            }
          />
          <View>
            <ValueRow
              label="Work"
              value={block.timer.work}
              min={5}
              onChange={(work) => timer({ work })}
            />
            {block.preset !== 'EMOM' && (
              <ValueRow
                label="Rest"
                value={block.timer.rest}
                min={0}
                onChange={(rest) => timer({ rest })}
              />
            )}
            <ValueRow
              count
              label="Rounds"
              value={block.timer.rounds}
              min={1}
              onChange={(rounds) => timer({ rounds })}
            />
            <ValueRow
              count
              unit="sets"
              label="Sets"
              value={block.sets}
              min={1}
              max={20}
              onChange={(sets) => onChange({ ...block, sets })}
            />
            {block.sets > 1 && (
              <ValueRow
                label="Rest between sets"
                value={block.setRest}
                min={0}
                step={15}
                onChange={(setRest) => onChange({ ...block, setRest })}
              />
            )}
          </View>
        </>
      );
    }
    case 'strength':
      return (
        <>
          <TextInput
            accessibilityLabel="Exercise name"
            placeholder="Exercise, e.g. Back squat"
            placeholderTextColor={c.textMuted}
            value={block.exercise}
            onChangeText={(exercise) => onChange({ ...block, exercise })}
            style={s.exercise}
            maxLength={40}
          />
          <View>
            <ValueRow
              count
              unit="sets"
              label="Sets"
              value={block.sets}
              min={1}
              max={20}
              onChange={(sets) => onChange({ ...block, sets })}
            />
            <ValueRow
              count
              unit="reps"
              label="Reps"
              value={block.reps}
              min={1}
              onChange={(reps) => onChange({ ...block, reps })}
            />
            <ValueRow
              label="Rest between sets"
              value={block.rest}
              min={0}
              step={15}
              onChange={(rest) => onChange({ ...block, rest })}
            />
          </View>
          <Text style={s.note}>Each set ends when you tap Done; only the rest is timed.</Text>
        </>
      );
  }
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    card: {
      borderRadius: timerSize.card,
      backgroundColor: c.bg,
      boxShadow: c.raised,
      overflow: 'hidden',
    },
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      paddingRight: space.sm,
      minHeight: timerSize.row,
    },
    stripe: { alignSelf: 'stretch', width: 6 },
    titleArea: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: space.sm,
      minHeight: timerSize.row,
    },
    title: { fontFamily: font.heading, fontSize: 22, color: c.text },
    summary: { fontFamily: font.semi, fontSize: size.caption, color: c.textMuted },
    body: { paddingHorizontal: space.md, paddingBottom: space.md, gap: space.md },
    exercise: {
      minHeight: timerSize.target,
      borderRadius: timerSize.card,
      paddingHorizontal: space.md,
      backgroundColor: c.surface,
      boxShadow: c.inset,
      fontFamily: font.semi,
      fontSize: 16,
      color: c.text,
    },
    note: { fontFamily: font.semi, fontSize: size.caption, color: c.textMuted },
  }),
);
