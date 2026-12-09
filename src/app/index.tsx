import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityPicker, IntervalOptions } from '@/components/ActivityPicker';
import { BottomFade } from '@/components/BottomFade';

import { BELL_ASPECT, KettlebellClock } from '@/components/KettlebellClock';
import { StartButton } from '@/components/StartButton';
import { ThemeButton } from '@/components/ThemeButton';
import { Stepper } from '@/components/Stepper';
import { WorkoutList } from '@/components/WorkoutList';
import { usePinnedActivities } from '@/data/pinned';
import { font, space, timerSize, makeStyles } from '@/theme';
import { intervalPhases } from '@/timer/phases';
import { clock, timerCaption, totalSeconds } from '@/timer/total';
import { finalRestOf } from '@/timer/types';
import { useTimer } from '@/timer/useTimer';

/*
 * Layouts:
 *  - phone: everything on one screen; the interval options stack beside the kettlebell, which takes
 *    whatever height is left. Only when that falls under `heroMin` (small phones) does it scroll.
 *  - portrait tablet (≥ 768 wide): the phone layout, wider and with a larger kettlebell.
 *  - landscape / wide (≥ 1000 and wider than tall): kettlebell left, controls in a right column.
 */
export default function HomeScreen() {
  const s = useStyles();
  const { config, activity, option, action, select, edit } = useTimer();
  // The app opens on the user's own workouts; the activity tabs are quick timers.
  const [mine, setMine] = useState(true);
  const pick: typeof select = (next, nextOption) => {
    setMine(false);
    select(next, nextOption);
  };
  const { pinned } = usePinnedActivities();
  // Home always shows one of the top activities; if the current one is removed from the top, switch.
  useEffect(() => {
    if (pinned.length && !pinned.includes(activity)) select(pinned[0]);
  }, [pinned, activity]); // eslint-disable-line react-hooks/exhaustive-deps
  const { width, height } = useWindowDimensions();
  const tablet = width >= timerSize.tablet;
  const split = width >= timerSize.split && width > height;
  const [hero, setHero] = useState({ w: 0, h: 0 });
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const scrolls = content > viewport + 1;

  const bell = Math.min(
    hero.w,
    (hero.h - timerSize.bellCaption) / BELL_ASPECT,
    tablet ? timerSize.bellTablet : timerSize.bell,
  );
  const measureHero = (e: LayoutChangeEvent) =>
    setHero({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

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
  const total = clock(totalSeconds(config));
  const workLabel =
    action === 'Work' || action === 'Round' || action === 'Minute' ? 'Work' : action;

  const header = (
    <View style={s.header}>
      <Text accessibilityRole="header" style={s.brand}>
        FitLoot
      </Text>
      <ThemeButton />
    </View>
  );
  const picker = (
    <ActivityPicker
      activity={activity}
      option={option}
      onSelect={pick}
      showOptions={false}
      workouts={mine}
      onWorkouts={() => setMine(true)}
    />
  );
  const kettlebell = bell > 0 && (
    <KettlebellClock
      size={bell}
      phases={intervalPhases(config, action)}
      time={total}
      caption={timerCaption(config)}
    />
  );
  const values = (
    <View style={s.modules}>
      <View style={s.moduleRow}>
        <Stepper
          label={workLabel}
          value={config.work}
          min={5}
          onChange={(work) => edit({ work })}
        />
        {activity !== 'EMOM' && (
          <Stepper label="Rest" value={config.rest} min={0} onChange={(rest) => edit({ rest })} />
        )}
        <Stepper
          label="Rounds"
          count
          value={config.rounds}
          min={1}
          onChange={(rounds) => edit({ rounds })}
        />
      </View>
      {/* Zero switches these steps off, so each module is both the switch and its time. */}
      <View style={s.moduleRow}>
        <Stepper
          label="Warm-up"
          offAtZero
          value={config.warmup ? config.warmupSeconds : 0}
          min={0}
          max={600}
          onChange={(n) => edit({ warmup: n > 0, warmupSeconds: n > 0 ? n : config.warmupSeconds })}
        />
        <Stepper
          label="Rest after last round"
          offAtZero
          value={finalRestOf(config)}
          min={0}
          onChange={(n) => edit({ finalRest: n > 0, finalRestSeconds: n })}
        />
      </View>
    </View>
  );
  const startButton = (style?: object) => (
    <StartButton label={`Start timer, total ${total}`} onPress={start} style={style} />
  );

  if (mine)
    return (
      <SafeAreaView style={s.screen}>
        <ScrollView
          style={[s.frame, tablet && s.tabletFrame]}
          contentContainerStyle={s.mineContent}
        >
          {header}
          {picker}
          <WorkoutList />
        </ScrollView>
      </SafeAreaView>
    );

  if (split)
    return (
      <SafeAreaView style={s.screen}>
        <View style={[s.frame, s.wideFrame]}>
          {header}
          <View style={s.split}>
            <View style={s.hero} onLayout={measureHero}>
              {kettlebell}
            </View>
            <ScrollView
              style={s.panel}
              contentContainerStyle={s.panelContent}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
            >
              {picker}
              <IntervalOptions
                activity={activity}
                option={option}
                onSelect={select}
                layout="grid"
              />
              {values}
              {startButton(s.inlineStart)}
            </ScrollView>
          </View>
        </View>
      </SafeAreaView>
    );

  return (
    <SafeAreaView style={s.screen}>
      <View style={[s.frame, tablet && s.tabletFrame]}>
        <ScrollView
          scrollEnabled={scrolls}
          onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
          onContentSizeChange={(_, h) => setContent(h)}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.content}
        >
          {header}
          {picker}
          <View style={s.heroRow}>
            <View style={[s.optionsColumn, tablet && s.optionsColumnTablet]}>
              <IntervalOptions
                activity={activity}
                option={option}
                onSelect={select}
                layout="column"
                large={tablet}
              />
            </View>
            <View style={s.hero} onLayout={measureHero}>
              {kettlebell}
            </View>
          </View>
          {values}
        </ScrollView>
        {scrolls && <BottomFade height={timerSize.start + 3 * space.md} />}
        {startButton(s.start)}
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    frame: { flex: 1, width: '100%', maxWidth: timerSize.cap, alignSelf: 'center' },
    wideFrame: { maxWidth: timerSize.wide, padding: space.lg, gap: space.lg },
    tabletFrame: { maxWidth: timerSize.tabletCap },
    content: {
      flexGrow: 1,
      padding: space.md,
      gap: space.md,
      paddingBottom: timerSize.start + 2 * space.md,
    },
    mineContent: { padding: space.md, gap: space.lg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    brand: { fontFamily: font.extraItalic, fontSize: timerSize.brand, color: c.text },
    heroRow: { flex: 1, minHeight: timerSize.heroMin, flexDirection: 'row', gap: space.sm },
    optionsColumn: { width: timerSize.optionsColumn, justifyContent: 'center' },
    optionsColumnTablet: { width: timerSize.optionsColumnTablet },
    hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    modules: { gap: space.sm + 2 },
    moduleRow: { flexDirection: 'row', gap: space.sm },
    start: { position: 'absolute', alignSelf: 'center', bottom: space.md },
    split: { flex: 1, flexDirection: 'row', gap: space.xl },
    panel: { flexGrow: 0, flexBasis: 420, flexShrink: 1 },
    panelContent: { flexGrow: 1, justifyContent: 'center', gap: space.lg, paddingBottom: space.lg },
    inlineStart: { alignSelf: 'center', marginTop: space.sm },
  }),
);
