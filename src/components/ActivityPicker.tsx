import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PIN_LIMIT, usePinnedActivities } from '@/data/pinned';
import { font, radius, size, space, timerSize, makeStyles, usePalette } from '@/theme';
import { activities, activityNames, type Activity } from '@/timer/presets';
import { clock } from '@/timer/total';
import { Icon } from './Icon';

const short = (s: number) => (s < 60 ? `${s}s` : clock(s));

/**
 * The 4 pinned activities as tabs, the chosen activity's interval options underneath, and an
 * editor for swapping which activities are pinned: remove one from the top to free a slot.
 */
export function ActivityPicker({
  activity,
  option,
  onSelect,
  showOptions = true,
  workouts = false,
  onWorkouts,
}: {
  activity: Activity | null;
  option: number | null;
  onSelect(activity: Activity, option: number): void;
  /** Off when the screen places <IntervalOptions> itself (e.g. beside the kettlebell). */
  showOptions?: boolean;
  /** The user's own workouts are the selected tab (activity tabs then show unselected). */
  workouts?: boolean;
  /** Shows a leading "Workouts" tab, which isn't one of the pinned activities. */
  onWorkouts?(): void;
}) {
  const c = usePalette();
  const s = useStyles();
  const { pinned, full, pin, unpin } = usePinnedActivities();
  const [editing, setEditing] = useState(false);
  const choose = (name: Activity, i = 0) => {
    Keyboard.dismiss();
    onSelect(name, i);
  };

  return (
    <View style={s.group}>
      <View style={s.bar}>
        <View style={s.tabs}>
          {onWorkouts && (
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel="My workouts"
              accessibilityState={{ selected: workouts }}
              onPress={() => {
                setEditing(false);
                onWorkouts();
              }}
              style={[s.tab, s.mine, workouts && s.on]}
            >
              <Text style={[s.tabText, workouts && s.textOn]}>Workouts</Text>
            </Pressable>
          )}
          {pinned.map((name) => {
            const on = !workouts && name === activity;
            return (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => choose(name)}
                style={[s.tab, on && s.on]}
              >
                <Text style={[s.tabText, on && s.textOn]}>{name}</Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={editing ? 'Finish editing activities' : 'Change top activities'}
          accessibilityState={{ expanded: editing }}
          hitSlop={6}
          onPress={() => setEditing(!editing)}
          style={[s.edit, editing && s.on]}
        >
          <Icon name={editing ? 'check' : 'edit'} color={c.accent} size={18} />
        </Pressable>
      </View>

      {editing ? (
        <View style={s.panel}>
          <Text style={s.panelTitle}>Top {PIN_LIMIT} · tap × to remove</Text>
          <View style={s.wrap}>
            {pinned.map((name) => (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${name} from the top`}
                onPress={() => unpin(name)}
                style={[s.pill, s.on]}
              >
                <Text style={[s.pillText, s.textOn]}>{name}</Text>
                <Icon name="close" color={c.danger} size={14} />
              </Pressable>
            ))}
            {Array.from({ length: PIN_LIMIT - pinned.length }, (_, i) => (
              <View key={`empty${i}`} style={[s.pill, s.empty]}>
                <Text style={s.emptyText}>Empty</Text>
              </View>
            ))}
          </View>
          <Text style={s.panelTitle}>
            {full ? 'More activities · remove one above to add' : 'More activities · tap to add'}
          </Text>
          <View style={s.wrap}>
            {activityNames
              .filter((name) => !pinned.includes(name))
              .map((name) => (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${name} to the top`}
                  accessibilityState={{ disabled: full }}
                  disabled={full}
                  onPress={() => {
                    pin(name);
                    choose(name);
                  }}
                  style={[s.pill, s.off, full && s.disabled]}
                >
                  <Icon name="plus" color={c.accent} size={14} />
                  <Text style={s.pillText}>{name}</Text>
                </Pressable>
              ))}
          </View>
        </View>
      ) : (
        showOptions && <IntervalOptions activity={activity} option={option} onSelect={choose} />
      )}
    </View>
  );
}

/**
 * The chosen activity's interval options. `row` scrolls sideways (narrow cards); `column` stacks
 * them vertically to sit beside the kettlebell; `grid` wraps them (tablets).
 */
export function IntervalOptions({
  activity,
  option,
  onSelect,
  layout = 'row',
  large = false,
}: {
  activity: Activity | null;
  option: number | null;
  onSelect(activity: Activity, option: number): void;
  layout?: 'row' | 'column' | 'grid';
  /** Keep full-size cards in a column (tablets have the room). */
  large?: boolean;
}) {
  const s = useStyles();
  const compact = layout === 'column' && !large;
  const options = activity ? activities[activity].options : [];
  const cards = (
    <>
      {options.map((x, i) => {
        const on = i === option;
        const timing = x.rest
          ? `${short(x.work)} / ${short(x.rest)} × ${x.rounds}`
          : `${x.rounds} × ${short(x.work)}`;
        return (
          <Pressable
            key={x.name}
            accessibilityRole="button"
            accessibilityLabel={`${x.name}, ${timing}`}
            accessibilityState={{ selected: on }}
            onPress={() => {
              Keyboard.dismiss();
              onSelect(activity!, i);
            }}
            style={[
              s.option,
              layout === 'grid' && s.gridOption,
              compact && s.columnOption,
              on ? s.on : s.off,
            ]}
          >
            <Text numberOfLines={1} style={[s.optionName, compact && s.columnName, on && s.textOn]}>
              {x.name}
            </Text>
            <Text numberOfLines={1} style={[s.optionTiming, compact && s.columnTiming]}>
              {timing}
            </Text>
          </Pressable>
        );
      })}
      {option === null && (
        <View
          style={[s.option, layout === 'grid' && s.gridOption, compact && s.columnOption, s.on]}
        >
          <Text style={[s.optionName, s.textOn]}>Custom</Text>
          <Text style={s.optionTiming}>your settings</Text>
        </View>
      )}
    </>
  );
  if (layout === 'row')
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.options}
      >
        {cards}
      </ScrollView>
    );
  return <View style={layout === 'column' ? s.column : s.grid}>{cards}</View>;
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    group: { gap: space.sm },
    column: { gap: 6, padding: space.xs },
    // Compact list item: 44pt touch target, name over a high-contrast timing line.
    columnOption: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
    columnName: { fontFamily: font.bold, fontSize: 13, lineHeight: 16 },
    columnTiming: {
      fontSize: 10.5,
      lineHeight: 13,
      color: c.text,
      opacity: 0.62,
      fontVariant: ['tabular-nums'],
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, padding: space.xs },
    gridOption: { flexBasis: '47%', flexGrow: 1 },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.xs,
      height: timerSize.target,
      borderRadius: radius.pill,
      backgroundColor: c.bg,
      boxShadow: c.raised,
      padding: space.xs,
    },
    tabs: { flex: 1, flexDirection: 'row', height: '100%' },
    // The app's main destination gets a little more room.
    mine: { paddingHorizontal: 8 },
    // Tabs size to their label and share the leftover width, so no label gets cut off.
    tab: {
      flexGrow: 1,
      flexShrink: 0,
      flexBasis: 'auto',
      paddingHorizontal: 4,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: radius.pill,
    },
    tabText: { fontFamily: font.semi, fontSize: 13, color: c.textMuted },
    textOn: { fontFamily: font.bold, color: c.accent },
    edit: {
      width: 36,
      height: '100%',
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    on: { backgroundColor: c.surface, boxShadow: c.inset },
    off: { backgroundColor: c.bg, boxShadow: c.raised },
    disabled: { opacity: 0.45 },
    panel: {
      gap: space.sm,
      padding: space.md,
      borderRadius: 22,
      backgroundColor: c.bg,
      boxShadow: c.raised,
    },
    panelTitle: { fontFamily: font.semi, fontSize: size.caption, color: c.textMuted },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: timerSize.chip,
      paddingHorizontal: space.md,
      borderRadius: radius.pill,
    },
    pillText: { fontFamily: font.semi, fontSize: size.tab, color: c.text },
    empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.divider },
    emptyText: { fontFamily: font.semi, fontSize: size.tab, color: c.textMuted },
    options: { gap: space.sm, paddingHorizontal: space.xs, paddingVertical: space.xs },
    option: {
      minHeight: timerSize.target,
      paddingHorizontal: space.md,
      paddingVertical: 6,
      borderRadius: 18,
      justifyContent: 'center',
    },
    optionName: { fontFamily: font.semi, fontSize: size.tab, color: c.text },
    optionTiming: { fontFamily: font.semi, fontSize: 11, color: c.textMuted },
  }),
);
