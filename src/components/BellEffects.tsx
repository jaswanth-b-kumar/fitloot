import { useState, type ReactNode } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { usePalette } from '@/theme';
import { mix } from '@/theme/color';
import { glassLight, water } from '@/theme/palettes';

/*
 * Effects layered on the kettlebell character, simulated by its frame loop:
 *  - work: sweat drops slide down the glass, fall, splash and fill a puddle beside the bell;
 *  - rest: recovery pulses travel up the limbs, biceps pump with the breath, "+" sparkles rise.
 * Coordinates are the kettlebell's 260 × 300 viewBox. Everything is drawn once and moved with
 * Animated values, so nothing re-renders per frame.
 */

const W = 260,
  H = 300;
const BELL = { x: 130, y: 150, r: 82 };
const FLOOR = 292;
const PUDDLE = { x: 214, y: 292 };
/** Where each particle is drawn before being translated into place. */
const HOME = 12;
const DROPS = 3,
  SPLASHES = 2,
  SPARKS = 3;
const GRAVITY = 620; // viewBox units / s²
/** Shoulder-relative spots the recovery sparkles rise from. */
const SPARK_AT = [
  [36, 172],
  [224, 168],
  [130, 64],
] as const;
/** Lengths of the limb pulse paths (hand → shoulder, foot → hip). */
export const ARM_LEN = 56,
  LEG_LEN = 66;

export function useEffectValues() {
  const [v] = useState(() => ({
    drops: Array.from({ length: DROPS }, () => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      o: new Animated.Value(0),
      stretch: new Animated.Value(1),
    })),
    splashes: Array.from({ length: SPLASHES }, () => ({
      x: new Animated.Value(0),
      s: new Animated.Value(1),
      o: new Animated.Value(0),
    })),
    puddle: new Animated.Value(0.2),
    puddleO: new Animated.Value(0),
    pulse: new Animated.Value(0),
    pulseO: new Animated.Value(0),
    bicep: new Animated.Value(1),
    sparks: Array.from({ length: SPARKS }, () => ({
      y: new Animated.Value(0),
      o: new Animated.Value(0),
    })),
  }));
  return v;
}
export type EffectValues = ReturnType<typeof useEffectValues>;

interface Drop {
  live: boolean;
  falling: boolean;
  angle: number;
  speed: number;
  x: number;
  y: number;
  vy: number;
}
interface Ctx {
  dt: number;
  clock: number;
  mode: 'idle' | 'prepare' | 'work' | 'rest' | 'done';
  /** Work-step progress 0 → 1. */
  progress: number;
  final: boolean;
  active: boolean;
  still: boolean;
  /** Body offset from squats/hops, viewBox units. */
  bodyY: number;
  /** -1 … 1 breathing phase during rest. */
  breath: number;
}

/** Mutable simulation for one character; call `step` once per frame. */
export function createEffects(v: EffectValues) {
  const drops: Drop[] = Array.from({ length: DROPS }, () => ({
    live: false,
    falling: false,
    angle: 0,
    speed: 0,
    x: 0,
    y: 0,
    vy: 0,
  }));
  const splashes = Array.from({ length: SPLASHES }, () => ({ t: 1 }));
  let nextDrop = 0.6,
    nextSplash = 0,
    puddle = 0,
    recover = 0,
    bicep = 1;
  const ease = (cur: number, target: number, rate: number, dt: number) =>
    cur + (target - cur) * (1 - Math.exp(-rate * dt));

  function land(x: number) {
    const slot = splashes[nextSplash];
    nextSplash = (nextSplash + 1) % SPLASHES;
    slot.t = 0;
    v.splashes[splashes.indexOf(slot)].x.setValue(x - HOME);
    puddle = Math.min(1, puddle + 0.12);
  }

  return function step(p: Ctx) {
    const { dt } = p;
    const sweating = p.mode === 'work' && p.active && !p.still;

    // Spawn: every ~2.2 s early in a work step, every ~0.6 s in the final push.
    nextDrop -= dt;
    if (sweating && nextDrop <= 0) {
      const d = drops.find((x) => !x.live);
      if (d)
        Object.assign(d, {
          live: true,
          falling: false,
          angle: 0.55 + Math.random() * 0.35,
          speed: 0.9,
          vy: 0,
        });
      nextDrop = p.final
        ? 0.55 + Math.random() * 0.2
        : 2.2 - 1.1 * p.progress + Math.random() * 0.5;
    }

    drops.forEach((d, i) => {
      const out = v.drops[i];
      if (!d.live) {
        out.o.setValue(0);
        return;
      }
      if (!d.falling) {
        // Slide down the right side of the glass, gathering speed, then let go at the equator.
        d.speed += dt * 3.2;
        d.angle += d.speed * dt;
        d.x = BELL.x + (BELL.r + 1) * Math.sin(d.angle);
        d.y = BELL.y - (BELL.r + 1) * Math.cos(d.angle) + p.bodyY;
        if (d.angle >= Math.PI / 2) d.falling = true;
      } else {
        d.vy += GRAVITY * dt;
        d.y += d.vy * dt;
        if (d.y >= FLOOR - 2) {
          d.live = false;
          land(d.x);
          out.o.setValue(0);
          return;
        }
      }
      out.x.setValue(d.x - HOME);
      out.y.setValue(d.y - HOME);
      out.stretch.setValue(1 + Math.min(0.6, d.vy / 900));
      out.o.setValue(1);
    });

    splashes.forEach((sp, i) => {
      sp.t = Math.min(1, sp.t + dt / 0.45);
      v.splashes[i].s.setValue(0.6 + sp.t * 1.6);
      v.splashes[i].o.setValue(sp.t >= 1 ? 0 : 1 - sp.t);
    });

    // Puddle grows from landings, dries during rest/prepare, clears on Home and at the end.
    if (p.still) puddle = p.mode === 'work' ? 0.5 : 0;
    else if (p.mode === 'rest' || p.mode === 'prepare') puddle = Math.max(0, puddle - dt / 30);
    else if (p.mode === 'idle' || p.mode === 'done') puddle = Math.max(0, puddle - dt / 0.6);
    v.puddle.setValue(0.45 + 0.55 * puddle);
    v.puddleO.setValue(Math.min(1, puddle * 4));

    // Recovery: one pulse up the limbs per half breath (4 s), biceps pump with the breath.
    recover = ease(recover, p.mode === 'rest' && p.active && !p.still ? 1 : 0, 2.5, dt);
    const cycle = (p.clock % 4) / 4,
      run = Math.min(1, cycle / 0.5);
    v.pulse.setValue(run);
    v.pulseO.setValue(cycle < 0.5 ? recover * Math.sin(Math.PI * run) : 0);
    const bicepTarget = p.mode === 'work' ? 1.18 : p.mode === 'rest' ? 1.06 : 1;
    bicep = ease(bicep, bicepTarget, 3, dt);
    v.bicep.setValue(bicep + recover * 0.16 * ((p.breath + 1) / 2));
    v.sparks.forEach((sp, i) => {
      const t = (p.clock / 2.4 + i / SPARKS) % 1;
      sp.y.setValue(-t * 24);
      sp.o.setValue(recover * Math.sin(Math.PI * t));
    });
  };
}

// --- Drawing -------------------------------------------------------------------------------

// Animated adds collapsable={false}, which react-native-svg forwards to the DOM on web; drop it.
export const AnimatedPath = Animated.createAnimatedComponent(function PulsePath({
  collapsable: _,
  ...rest
}: React.ComponentProps<typeof Path> & { collapsable?: boolean }) {
  return <Path {...rest} />;
});

const layer = StyleSheet.absoluteFill;

function Sheet({ size, children }: { size: number; children: ReactNode }) {
  return (
    <Svg width={size} height={(size * H) / W} viewBox={`0 0 ${W} ${H}`}>
      {children}
    </Svg>
  );
}

/** Puddle on the floor beside the bell; sits behind the legs. */
export function Puddle({ v, size }: { v: EffectValues; size: number }) {
  const c = usePalette();
  const k = size / W;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        layer,
        {
          opacity: v.puddleO,
          transform: [{ scaleX: v.puddle }, { scaleY: v.puddle }],
          transformOrigin: [PUDDLE.x * k, PUDDLE.y * k, 0],
        },
      ]}
    >
      <Sheet size={size}>
        <Path
          d="M 190 292 C 190 288.4 199 286.6 208 287.1 C 216 286.2 229 286.9 236 289 C 241 290.6 240 294.6 232 295.6 C 222 297 206 297.2 197 296 C 192 295.3 190 294 190 292 Z"
          fill={water}
          fillOpacity={0.62}
          stroke={mix(water, c.text, 0.3)}
          strokeOpacity={0.35}
          strokeWidth={0.8}
        />
        <Path
          d="M 197 290 Q 208 288 221 288.6"
          stroke={glassLight}
          strokeWidth={1.3}
          strokeLinecap="round"
          fill="none"
        />
        <Ellipse cx={228} cy={293.6} rx={4} ry={0.9} fill={glassLight} fillOpacity={0.7} />
      </Sheet>
    </Animated.View>
  );
}

/** Falling drops and their splashes; drawn in front of the character. */
export function Sweat({ v, size }: { v: EffectValues; size: number }) {
  const k = size / W;
  return (
    <>
      {v.drops.map((d, i) => (
        <Animated.View
          key={'d' + i}
          pointerEvents="none"
          style={[
            layer,
            {
              opacity: d.o,
              transform: [
                { translateX: Animated.multiply(d.x, k) },
                { translateY: Animated.multiply(d.y, k) },
                { scaleY: d.stretch },
              ],
              transformOrigin: [HOME * k, HOME * k, 0],
            },
          ]}
        >
          <Sheet size={size}>
            <Path
              d={`M ${HOME} ${HOME - 5.5} C ${HOME - 1.4} ${HOME - 2.6} ${HOME - 3.2} ${HOME - 0.6} ${HOME - 3.2} ${HOME + 1.2} A 3.2 3.2 0 0 0 ${HOME + 3.2} ${HOME + 1.2} C ${HOME + 3.2} ${HOME - 0.6} ${HOME + 1.4} ${HOME - 2.6} ${HOME} ${HOME - 5.5} Z`}
              fill={water}
              stroke={glassLight}
              strokeWidth={0.9}
            />
            <Circle cx={HOME - 1.2} cy={HOME + 0.6} r={0.9} fill={glassLight} />
          </Sheet>
        </Animated.View>
      ))}
      {v.splashes.map((sp, i) => (
        <Animated.View
          key={'s' + i}
          pointerEvents="none"
          style={[
            layer,
            {
              opacity: sp.o,
              transform: [
                { translateX: Animated.multiply(sp.x, k) },
                { translateY: (FLOOR - 1 - HOME) * k },
                { scale: sp.s },
              ],
              transformOrigin: [HOME * k, HOME * k, 0],
            },
          ]}
        >
          <Sheet size={size}>
            <Ellipse
              cx={HOME}
              cy={HOME}
              rx={5}
              ry={1.3}
              stroke={water}
              strokeWidth={0.9}
              fill="none"
            />
            <Circle cx={HOME - 4} cy={HOME - 3} r={0.9} fill={water} />
            <Circle cx={HOME + 4.5} cy={HOME - 2.6} r={0.8} fill={water} />
          </Sheet>
        </Animated.View>
      ))}
    </>
  );
}

/** A bright dash that travels along a limb path from its far end toward the body. */
export function LimbPulse({ v, d, length }: { v: EffectValues; d: string; length: number }) {
  const c = usePalette();
  const glow = mix(c.rest, glassLight, 0.65);
  const pulseColor = mix(c.rest, glassLight, 0.12);
  return (
    <>
      <AnimatedPath
        d={d}
        stroke={pulseColor}
        strokeWidth={6.5}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`20 ${length + 40}`}
        strokeDashoffset={v.pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -length] })}
        strokeOpacity={v.pulseO}
      />
      <AnimatedPath
        d={d}
        stroke={glow}
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`16 ${length + 40}`}
        strokeDashoffset={v.pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -length] })}
        strokeOpacity={v.pulseO}
      />
    </>
  );
}

/** Rising "+" sparkles around the shoulders while resting. Lives inside the body rig. */
export function Sparkles({ v, size }: { v: EffectValues; size: number }) {
  const c = usePalette();
  const k = size / W;
  return (
    <>
      {v.sparks.map((sp, i) => {
        const [x, y] = SPARK_AT[i];
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={[
              layer,
              { opacity: sp.o, transform: [{ translateY: Animated.multiply(sp.y, k) }] },
            ]}
          >
            <Sheet size={size}>
              <Path
                d={`M ${x - 4} ${y} H ${x + 4} M ${x} ${y - 4} V ${y + 4}`}
                stroke={glassLight}
                strokeWidth={4}
                strokeLinecap="round"
              />
              <Path
                d={`M ${x - 4} ${y} H ${x + 4} M ${x} ${y - 4} V ${y + 4}`}
                stroke={c.rest}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            </Sheet>
          </Animated.View>
        );
      })}
    </>
  );
}
