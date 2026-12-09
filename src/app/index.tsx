import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomFade } from '@/components/BottomFade';
import { Choice } from '@/components/Choice';
import { Icon } from '@/components/Icon';
import { ActivityPicker } from '@/components/ActivityPicker';
import { StartButton } from '@/components/StartButton';
import { KettlebellClock } from '@/components/KettlebellClock';
import { ValueRow } from '@/components/ValueRow';
import { usePinnedActivities } from '@/data/pinned';
import { font, palette as c, radius, size, space, timerSize } from '@/theme';
import { intervalPhases } from '@/timer/phases';
import { clock, timerCaption, totalSeconds } from '@/timer/total';
import { useTimer } from '@/timer/useTimer';

export default function HomeScreen() {
  const { config, activity, option, action, select, edit } = useTimer();
  const { pinned } = usePinnedActivities();
  // Home always shows one of the top activities; if the current one is removed from the top, switch.
  useEffect(() => {
    if (pinned.length && !pinned.includes(activity)) select(pinned[0]);
  }, [pinned, activity]); // eslint-disable-line react-hooks/exhaustive-deps
  const [width, setWidth] = useState(0);
  const { height } = useWindowDimensions();
  const compact = height < timerSize.compactBelow;
  const diameter = Math.max(
    timerSize.ringMin,
    Math.min(width * timerSize.ringRatio, timerSize.ring, height * timerSize.ringHeightRatio),
  );
  function start() {
    Keyboard.dismiss();
    router.push({
      pathname: '/player',
      params: {
        ...config,
        activity,
        warmup: String(config.warmup),
        finalRest: String(config.finalRest),
      },
    });
  }
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.frame}>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.content, compact && s.compactContent]}
        >
          <View style={s.header} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
            <Text accessibilityRole="header" style={s.brand}>
              FitLoot
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="My workouts"
              hitSlop={8}
              onPress={() => router.push('/workouts')}
              style={({ pressed }) => [s.workouts, pressed && s.pressed]}
            >
              <Icon name="list" color={c.accent} size={18} />
              <Text style={s.workoutsText}>Workouts</Text>
            </Pressable>
          </View>
          <ActivityPicker activity={activity} option={option} onSelect={select} />
          {width > 0 && (
            <KettlebellClock
              size={diameter}
              phases={intervalPhases(config, action)}
              time={clock(totalSeconds(config))}
              caption={timerCaption(config)}
            />
          )}
          <View>
            <ValueRow
              compact={compact}
              label={
                action === 'Work' || action === 'Round' || action === 'Minute' ? 'Work' : action
              }
              value={config.work}
              min={5}
              onChange={(work) => edit({ work })}
            />
            {activity !== 'EMOM' && (
              <ValueRow
                compact={compact}
                label="Rest"
                value={config.rest}
                min={0}
                onChange={(rest) => edit({ rest })}
              />
            )}
            <ValueRow
              compact={compact}
              count
              label="Rounds"
              value={config.rounds}
              min={1}
              onChange={(rounds) => edit({ rounds })}
            />
          </View>
          <View style={s.line}>
            <Choice
              kind="toggle"
              label={`Warm-up ${config.warmupSeconds}s`}
              selected={config.warmup}
              onPress={() => edit({ warmup: !config.warmup })}
            />
            {config.rest > 0 && (
              <Choice
                kind="toggle"
                label="Rest after last round"
                selected={config.finalRest}
                onPress={() => edit({ finalRest: !config.finalRest })}
              />
            )}
          </View>
        </ScrollView>
        <BottomFade height={timerSize.start + 3 * space.md} />
        <StartButton
          label={`Start timer, total ${clock(totalSeconds(config))}`}
          onPress={start}
          style={s.start}
        />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  frame: { flex: 1, width: '100%', maxWidth: timerSize.cap, alignSelf: 'center' },
  content: { padding: space.md, gap: space.lg, paddingBottom: timerSize.start + 2 * space.lg },
  compactContent: { gap: space.sm, paddingTop: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontFamily: font.extraItalic, fontSize: timerSize.brand, color: c.text },
  workouts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: timerSize.chip,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: c.bg,
    boxShadow: c.raised,
  },
  pressed: { backgroundColor: c.surface, boxShadow: c.inset },
  workoutsText: { fontFamily: font.bold, fontSize: size.tab, color: c.accent },
  line: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.sm },
  start: { position: 'absolute', alignSelf: 'center', bottom: space.md },
});
