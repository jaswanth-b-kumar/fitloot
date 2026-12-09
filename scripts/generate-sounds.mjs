// Synthesises the player's cue sounds as 16-bit mono WAVs: `node scripts/generate-sounds.mjs`.
// Generated rather than downloaded, so there are no licences to track and they can be retuned here.
import { Buffer } from 'node:buffer';
import { writeFileSync } from 'node:fs';

const RATE = 44100;

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) =>
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2),
  );
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVE', 8);
  head.write('fmt ', 12);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

/** Sine sweep from f0 to f1 Hz with a fast attack and exponential decay. */
function tone(seconds, f0, f1 = f0, { gain = 0.8, decay = 6, harmonics = [1, 0.3] } = {}) {
  const n = Math.round(seconds * RATE),
    out = new Float64Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE,
      f = f0 + (f1 - f0) * (i / n);
    phase += (2 * Math.PI * f) / RATE;
    const env = Math.min(1, t / 0.004) * Math.exp((-decay * t) / seconds);
    out[i] =
      (gain * env * harmonics.reduce((sum, h, k) => sum + h * Math.sin(phase * (k + 1)), 0)) /
      harmonics.reduce((a, b) => a + b, 0);
  }
  return out;
}

const join = (...parts) => Float64Array.from(parts.flatMap((p) => [...p]));
const silence = (seconds) => new Float64Array(Math.round(seconds * RATE));
const add = (a, b) => a.map((v, i) => v + (b[i] ?? 0));

const sounds = {
  // Wood-block style clock tick: very short, bright, quiet.
  tick: tone(0.03, 2600, 1800, { gain: 0.5, decay: 9, harmonics: [1, 0.6, 0.3] }),
  // 3-2-1 countdown pip.
  count: tone(0.14, 880, 880, { gain: 0.8, decay: 3 }),
  // Work starts: bright rising double pip, the "go".
  work: join(
    tone(0.12, 990, 990, { decay: 2.5 }),
    silence(0.03),
    tone(0.26, 1320, 1400, { decay: 2.5 }),
  ),
  // Rest starts: soft falling tone.
  rest: tone(0.45, 700, 440, { gain: 0.7, decay: 3.5 }),
  // Finished: major triad chime.
  done: add(
    add(
      tone(1.2, 523, 523, { gain: 0.45, decay: 4 }),
      join(silence(0.12), tone(1.08, 659, 659, { gain: 0.45, decay: 4 })),
    ),
    join(silence(0.24), tone(0.96, 784, 784, { gain: 0.45, decay: 4 })),
  ),
};

for (const [name, samples] of Object.entries(sounds))
  writeFileSync(`assets/sounds/${name}.wav`, wav(samples));
console.log('wrote', Object.keys(sounds).join(', '));
