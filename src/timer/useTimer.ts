import { useState } from 'react';
import { presets, type Preset } from './presets';
import type { TimerConfig } from './types';

export function useTimer() {
  const [config, setConfig] = useState<TimerConfig>(presets.Tabata);
  const [preset, setPreset] = useState<Preset>('Tabata');
  const [custom, setCustom] = useState(false);

  function select(name: Preset, variant?: Pick<TimerConfig, 'work' | 'rest'>) {
    setPreset(name);
    setCustom(false);
    setConfig({ ...presets[name], ...variant });
  }

  function edit(patch: Partial<TimerConfig>) {
    setConfig(current => ({ ...current, ...patch }));
    setCustom(true);
  }

  return { config, preset, custom, select, edit };
}
