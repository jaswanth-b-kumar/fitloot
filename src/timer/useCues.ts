import { setAudioModeAsync, useAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import type { CueSettings } from '@/data/settings';
import type { PhaseKind } from './phases';

interface Args {
  index: string;
  kind: PhaseKind;
  second: number | null;
  done: boolean;
  paused: boolean;
  settings: CueSettings;
  ready: boolean;
}

/*
 * Sounds and haptics for a run:
 *   tick every second · 3-2-1 pips · rising tone into work · falling tone into rest/warm-up · chime at the end.
 * If the app was away (screen off, tab hidden) the run catches up silently instead of replaying
 * every missed cue in a burst.
 */
export function useCues({ index, kind, second, done, paused, settings, ready }: Args) {
  const tick = useAudioPlayer(require('../../assets/sounds/tick.wav'));
  const count = useAudioPlayer(require('../../assets/sounds/count.wav'));
  const work = useAudioPlayer(require('../../assets/sounds/work.wav'));
  const rest = useAudioPlayer(require('../../assets/sounds/rest.wav'));
  const finish = useAudioPlayer(require('../../assets/sounds/done.wav'));
  const last = useRef<{ index: string; second: number | null; done: boolean } | null>(null);

  const quietUntil = useRef(0);
  useEffect(() => {
    // Stay quiet while away and while the timer catches up on return.
    const onChange = (state: typeof AppState.currentState) => {
      if (state === 'background' || state === 'inactive') quietUntil.current = Infinity;
      else if (state === 'active' && quietUntil.current === Infinity)
        quietUntil.current = Date.now() + 1000;
    };
    onChange(AppState.currentState);
    const subscription = AppState.addEventListener('change', onChange);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    // Play over the user's music instead of stopping it; still audible with the ringer muted on iOS.
    void setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
    }).catch(() => undefined);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- volume is a writable native AudioPlayer property.
    tick.volume = 0.35;
  }, [tick]);

  useEffect(() => {
    if (!ready) return;
    const prev = last.current;
    last.current = { index, second, done };
    if (paused || Date.now() < quietUntil.current) return;
    const play = (player: AudioPlayer) => {
      if (!settings.sound) return;
      void player.seekTo(0);
      player.play();
    };
    const buzz = (style: Haptics.ImpactFeedbackStyle) => {
      if (settings.vibration && Platform.OS !== 'web')
        void Haptics.impactAsync(style).catch(() => undefined);
    };

    if (done) {
      if (!prev?.done) {
        play(finish);
        if (settings.vibration && Platform.OS !== 'web')
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => undefined,
          );
      }
    } else if (!prev || prev.index !== index || prev.done) {
      play(kind === 'work' ? work : rest);
      buzz(
        kind === 'work' ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Medium,
      );
    } else if (second !== null && prev.second !== null && second < prev.second) {
      if (second >= 1 && second <= 3) {
        play(count);
        buzz(Haptics.ImpactFeedbackStyle.Light);
      } else if (settings.ticks) play(tick);
    }
  }, [index, kind, second, done, paused, settings, ready, tick, count, work, rest, finish]);
}
