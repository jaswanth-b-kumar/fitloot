import { StyleSheet, Text, View } from 'react-native';
import { font, palette as c, radius, size, space, timerSize } from '@/theme';
import { presets, variants, type Preset } from '@/timer/presets';
import type { TimerConfig } from '@/timer/types';
import { Choice } from './Choice';

const names = Object.keys(presets) as Preset[];

export function PresetPicker({ preset, custom, work, onSelect }: {
  preset: Preset | null; custom: boolean; work: number;
  onSelect(name: Preset, variant?: Pick<TimerConfig, 'work' | 'rest'>): void;
}) {
  return <View style={s.group}>
    <View style={s.segments}>{names.map(name =>
      <Choice key={name} kind="segment" label={name} selected={!custom && preset === name} onPress={() => onSelect(name)} />)}
    </View>
    {custom && <Text style={s.caption}>Custom</Text>}
    {!custom && preset === 'HIIT' && <View style={s.line}>{variants.map(v =>
      <Choice key={v.work} kind="chip" label={`${v.work}/${v.rest}`} selected={v.work === work} onPress={() => onSelect('HIIT', v)} />)}
    </View>}
  </View>;
}

const s = StyleSheet.create({
  group: { gap: space.sm },
  segments: { flexDirection: 'row', height: timerSize.target, borderRadius: radius.pill, backgroundColor: c.bg, boxShadow: c.raised, padding: space.xs },
  line: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: space.sm },
  caption: { textAlign: 'center', fontFamily: font.semi, color: c.textMuted, fontSize: size.caption },
});
