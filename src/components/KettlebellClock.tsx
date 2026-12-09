import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { mix } from '@/theme/color';
import { font, palette as c } from '@/theme';
import { phaseArcs } from '@/timer/arcs';
import type { Phase, PhaseKind } from '@/timer/phases';

/*
 * The FitLoot kettlebell coach: a cast-iron competition bell with a clock in its belly, arms,
 * legs and a face. Everything that moves is driven by ONE frame loop, like a game character:
 * each frame every pose value eases toward the target for the current mode, so phase changes
 * blend instead of restarting animations. The progress ring and the sweep dot are computed
 * from wall-clock time every frame, so they glide rather than step with the 100 ms timer ticks.
 *
 * Drawn as layered SVG (2.5D) — no 3D engine — so it stays at 60fps on mid-range phones.
 */

export type BellMode = 'idle' | PhaseKind | 'done';

interface Props {
  size: number;
  mode?: BellMode;
  /** Text in the clock face (Home: total time). Omit to show only the ring. */
  time?: string;
  caption?: string;
  /** Overview arcs of the whole run (idle). */
  phases?: Phase[];
  /** Seconds left in the current timed phase, and that phase's length (running modes). */
  remaining?: number | null;
  phaseSeconds?: number;
  paused?: boolean;
}

const W = 260,
  H = 300;
/** Height of the character relative to its width. */
export const BELL_ASPECT = H / W;
const BELL = { x: 130, y: 150, r: 82 },
  FACE = { x: 130, y: 178, r: 46 },
  BASE = 226;
const RING_R = FACE.r - 6,
  RING_LEN = 2 * Math.PI * RING_R;
/** Radius of the clear area inside the ring's inner edge. */
const INNER = RING_R - 4.5;
/**
 * Largest font size (up to max) at which text fits the width. Measured by character class for the
 * condensed heading face, because adjustsFontSizeToFit does nothing on web.
 */
function fitFont(text: string, width: number, max: number) {
  const ems = [...text].reduce(
    (sum, ch) => sum + (/[0-9]/.test(ch) ? 0.5 : /[:.·s]/.test(ch) ? 0.25 : 0.55),
    0,
  );
  return Math.min(max, width / Math.max(ems, 1));
}
const SHOULDER = { l: [52, 168], r: [208, 168] } as const;
const IRON = '#2c313c',
  IRON_LIGHT = '#566072';

// Animated adds collapsable={false}, which react-native-svg forwards to the DOM on web; drop it.
const AnimatedCircle = Animated.createAnimatedComponent(function RingCircle({
  collapsable: _,
  ...rest
}: React.ComponentProps<typeof Circle> & { collapsable?: boolean }) {
  return <Circle {...rest} />;
});
const deg = (v: Animated.Value) =>
  v.interpolate({ inputRange: [-720, 720], outputRange: ['-720deg', '720deg'] });

type Expression = 'smile' | 'ready' | 'grit' | 'shout' | 'relaxed' | 'joy';
function expressionFor(mode: BellMode, final: boolean): Expression {
  if (mode === 'work') return final ? 'shout' : 'grit';
  if (mode === 'rest') return 'relaxed';
  if (mode === 'prepare') return 'ready';
  if (mode === 'done') return 'joy';
  return 'smile';
}

export function KettlebellClock({
  size,
  mode = 'idle',
  time,
  caption,
  phases = [],
  remaining = null,
  phaseSeconds = 0,
  paused = false,
}: Props) {
  const id = 'k' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const k = size / W,
    height = H * k;
  const paint = mode === 'idle' ? c.accent : mode === 'done' ? c.done : c[mode];
  const final = mode === 'work' && remaining !== null && remaining <= 10;
  const expression = expressionFor(mode, final);
  const second = remaining === null ? null : Math.ceil(remaining);

  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  // Animated outputs written by the frame loop (JS-driven, no re-render per frame).
  const [v] = useState(() => ({
    rigY: new Animated.Value(0),
    rigRot: new Animated.Value(0),
    rigScale: new Animated.Value(1),
    legScale: new Animated.Value(1),
    legRot: new Animated.Value(0),
    shadow: new Animated.Value(1),
    armL: new Animated.Value(10),
    armR: new Animated.Value(-10),
    browL: new Animated.Value(0),
    browR: new Animated.Value(0),
    blink: new Animated.Value(1),
    sweatY: new Animated.Value(0),
    sweatO: new Animated.Value(0),
    ring: new Animated.Value(0),
    dotX: new Animated.Value(FACE.x),
    dotY: new Animated.Value(FACE.y - RING_R),
    fade: new Animated.Value(1),
    tilt: new Animated.ValueXY(),
  }));

  // Latest props for the loop.
  const live = useRef({
    mode,
    final,
    remaining,
    phaseSeconds,
    paused,
    reduceMotion,
    at: 0,
    pulse: 0,
    wobble: 0,
    fade: 1,
  });
  useEffect(() => {
    const prev = live.current;
    live.current = {
      ...prev,
      mode,
      final,
      phaseSeconds,
      paused,
      reduceMotion,
      remaining,
      at:
        prev.at === 0 || remaining !== prev.remaining || paused !== prev.paused
          ? Date.now()
          : prev.at,
    };
  });
  // 3-2-1: a punch on each of the last three seconds.
  useEffect(() => {
    if (second !== null && second >= 1 && second <= 3 && mode !== 'idle') live.current.pulse = 1;
  }, [second, mode]);

  // Paint cross-fade between phases.
  const [under, setUnder] = useState(paint);
  const shown = useRef(paint);
  // Layout effect: hide the new colour before it paints, then the loop fades it in.
  useLayoutEffect(() => {
    if (shown.current === paint) return;
    setUnder(shown.current);
    shown.current = paint;
    v.fade.setValue(0);
    live.current.fade = 0;
  }, [paint, v]);

  useEffect(() => {
    let frame = 0,
      last = Date.now(),
      osc = 0,
      clock = 0,
      nextBlink = 2500,
      blinkT = -1,
      sweatT = 0;
    const s = {
      freq: 0,
      squat: 0,
      pump: 0,
      armBase: 10,
      armSwing: 0,
      lean: 0,
      jump: 0,
      breath: 0,
      brow: 0,
      sweat: 0,
      ring: 1,
      float: 1,
    };
    const ease = (cur: number, target: number, rate: number, dt: number) =>
      cur + (target - cur) * (1 - Math.exp(-rate * dt));

    const step = () => {
      const now = Date.now(),
        dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      const p = live.current,
        still = p.reduceMotion;

      // Targets per mode.
      const t = {
        freq: 0,
        squat: 0,
        pump: 0,
        armBase: 10,
        armSwing: 4,
        lean: 0,
        jump: 0,
        breath: 0,
        brow: -8,
        sweat: 0,
        float: 1,
      };
      if (p.mode === 'work')
        Object.assign(t, {
          freq: p.final ? 1.45 : 0.85,
          squat: 1,
          pump: 48,
          armBase: 38,
          armSwing: 0,
          lean: 3,
          brow: 16,
          sweat: p.final ? 1 : 0,
          float: 0,
        });
      if (p.mode === 'prepare')
        Object.assign(t, { freq: 0.45, pump: 70, armBase: 75, armSwing: 0, brow: 0, float: 0.6 });
      if (p.mode === 'rest')
        Object.assign(t, { armBase: -28, armSwing: 0, breath: 1, brow: -4, float: 0 });
      if (p.mode === 'done')
        Object.assign(t, { armBase: 150, armSwing: 10, jump: 1, brow: -14, float: 0 });
      if (p.paused || still)
        Object.assign(t, {
          freq: 0,
          squat: 0,
          pump: 0,
          armSwing: 0,
          jump: 0,
          breath: 0,
          sweat: 0,
          float: still ? 0 : 0.4,
        });

      for (const key of Object.keys(t) as (keyof typeof t)[])
        s[key] = ease(s[key], t[key], key === 'brow' ? 6 : 3.2, dt);
      osc += s.freq * dt * 2 * Math.PI;
      p.pulse *= Math.exp(-dt * 7);
      p.wobble *= Math.exp(-dt * 4);

      const rep = (1 - Math.cos(osc)) / 2; // 0 standing → 1 bottom of squat
      const squat = s.squat * rep;
      const float = s.float * Math.sin(clock * 2) * 4;
      const hop = s.jump * Math.abs(Math.sin(clock * 4.2)) * 18;
      const breath = s.breath * Math.sin((clock * 2 * Math.PI) / 8); // 4 s in, 4 s out

      v.legScale.setValue(1 - 0.22 * squat);
      v.legRot.setValue(squat * 9);
      v.rigY.setValue((72 * 0.22 * squat - float - hop) * k);
      v.shadow.setValue(1 - (float + hop) / 60);
      v.rigRot.setValue(s.lean * Math.sin(osc) + p.wobble * 7 * Math.sin(clock * 22));
      v.rigScale.setValue(1 + 0.06 * p.pulse + 0.025 * breath);
      const swing = Math.sin(osc) * s.pump,
        idle = Math.sin(clock * 1.6) * s.armSwing;
      v.armL.setValue(s.armBase + swing + idle + s.jump * 8 * Math.sin(clock * 8.4));
      v.armR.setValue(
        -(
          s.armBase +
          (p.mode === 'prepare' ? swing : -swing) +
          idle +
          s.jump * 8 * Math.sin(clock * 8.4)
        ),
      );
      v.browL.setValue(s.brow);
      v.browR.setValue(-s.brow);

      // Blink every few seconds (not when eyes are closed in joy).
      nextBlink -= dt * 1000;
      if (nextBlink <= 0 && blinkT < 0 && !still) {
        blinkT = 0;
        nextBlink = 2500 + Math.random() * 3000;
      }
      if (blinkT >= 0) {
        blinkT += dt;
        v.blink.setValue(
          blinkT < 0.07
            ? 1 - (blinkT / 0.07) * 0.9
            : Math.min(1, 0.1 + ((blinkT - 0.07) / 0.08) * 0.9),
        );
        if (blinkT > 0.15) blinkT = -1;
      }

      // Sweat drop rolls down the forehead on a loop while it is working hard.
      sweatT = (sweatT + dt / 1.1) % 1;
      v.sweatY.setValue(sweatT * 20 * k);
      v.sweatO.setValue(s.sweat * (1 - sweatT));

      // Ring: exact time left, eased only when it jumps (new phase refills smoothly).
      const left =
        p.remaining === null
          ? null
          : p.paused
            ? p.remaining
            : Math.max(0, p.remaining - (now - p.at) / 1000);
      const target = left === null || !p.phaseSeconds ? 1 : left / p.phaseSeconds;
      s.ring = Math.abs(target - s.ring) > 0.04 ? ease(s.ring, target, 9, dt) : target;
      v.ring.setValue(RING_LEN * (1 - s.ring));
      const a = 2 * Math.PI * s.ring;
      v.dotX.setValue(FACE.x + RING_R * Math.sin(a));
      v.dotY.setValue(FACE.y - RING_R * Math.cos(a));

      // Colour cross-fade.
      if (p.fade < 1) {
        p.fade = Math.min(1, p.fade + dt / 0.35);
        v.fade.setValue(p.fade);
      }

      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [v, k]);

  // Drag to tilt in 3D; tap to clank.
  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => v.tilt.setValue({ x: g.dx, y: g.dy }),
      onPanResponderRelease: () =>
        Animated.spring(v.tilt, {
          toValue: { x: 0, y: 0 },
          friction: 4,
          tension: 60,
          useNativeDriver: false,
        }).start(),
      onPanResponderTerminate: () =>
        Animated.spring(v.tilt, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start(),
    }),
  );

  const px = (x: number, y: number) => [x * k, y * k, 0];
  const layer = StyleSheet.absoluteFill;
  const box = { width: size, height };
  const svg = (children: React.ReactNode) => (
    <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`}>
      {children}
    </Svg>
  );
  const limb = { stroke: IRON, strokeWidth: 10, strokeLinecap: 'round' as const, fill: 'none' };
  const overview = mode === 'idle' ? phaseArcs(phases) : [];
  const point = (d: number) =>
    `${FACE.x + RING_R * Math.sin((d * Math.PI) / 180)} ${FACE.y - RING_R * Math.cos((d * Math.PI) / 180)}`;

  const bell = (color: string, coat: 'top' | 'under') =>
    svg(
      <>
        <Defs>
          <RadialGradient id={`${id}p${coat}`} cx="38%" cy="32%" r="72%" fx="33%" fy="26%">
            <Stop offset="0" stopColor={mix(color, '#ffffff', 0.47)} />
            <Stop offset="0.38" stopColor={color} />
            <Stop offset="0.75" stopColor={mix(color, '#000000', 0.48)} />
            <Stop offset="1" stopColor={mix(color, '#000000', 0.74)} />
          </RadialGradient>
          <ClipPath id={`${id}base${coat}`}>
            <Rect x={0} y={0} width={W} height={BASE} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${id}base${coat})`}>
          <Circle cx={BELL.x} cy={BELL.y} r={BELL.r} fill={`url(#${id}p${coat})`} />
          <Path
            d="M 153 226 Q 194 211 209 163 Q 205 206 166 224 Z"
            fill={mix(color, '#ffffff', 0.87)}
            opacity={0.9}
          />
        </G>
        <Ellipse cx={BELL.x} cy={BASE} rx={44} ry={3.5} fill={mix(color, '#000000', 0.6)} />
        <Circle cx={FACE.x} cy={FACE.y} r={FACE.r + 3.5} fill={mix(color, '#000000', 0.35)} />
      </>,
    );

  return (
    <View style={s.wrap}>
      <Pressable
        accessibilityRole="image"
        accessibilityLabel={time ? `${time}${caption ? `, ${caption}` : ''}` : 'Kettlebell coach'}
        onPress={() => {
          if (!reduceMotion) live.current.wobble = 1;
        }}
        style={[s.box, box]}
        {...pan.panHandlers}
      >
        <Animated.View
          style={[
            layer,
            {
              transform: [
                { perspective: 800 },
                {
                  rotateY: v.tilt.x.interpolate({
                    inputRange: [-150, 150],
                    outputRange: ['-24deg', '24deg'],
                    extrapolate: 'clamp',
                  }),
                },
                {
                  rotateX: v.tilt.y.interpolate({
                    inputRange: [-150, 150],
                    outputRange: ['12deg', '-12deg'],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            },
          ]}
        >
          {/* Floor shadow. */}
          <Animated.View
            style={[layer, { transform: [{ scaleX: v.shadow }], transformOrigin: px(130, 294) }]}
          >
            {svg(
              <>
                <Defs>
                  <RadialGradient id={`${id}floor`} cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor={c.text} stopOpacity={0.25} />
                    <Stop offset="1" stopColor={c.text} stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Ellipse cx={130} cy={294} rx={84} ry={6} fill={`url(#${id}floor)`} />
              </>,
            )}
          </Animated.View>

          {/* Legs and sneakers: planted on the floor, compressing for squats. */}
          {(
            [
              ['l', 1],
              ['r', -1],
            ] as const
          ).map(([side, dir]) => (
            <Animated.View
              key={side}
              style={[
                layer,
                {
                  transform: [
                    { scaleY: v.legScale },
                    { rotate: deg(Animated.multiply(v.legRot, dir) as Animated.Value) },
                  ],
                  transformOrigin: px(side === 'l' ? 96 : 164, 290),
                },
              ]}
            >
              {svg(
                <>
                  <Path
                    d={
                      side === 'l'
                        ? 'M 106 218 C 102 244, 92 262, 96 282'
                        : 'M 154 218 C 158 244, 168 262, 164 282'
                    }
                    {...limb}
                    strokeWidth={12}
                  />
                  <Path
                    d={
                      side === 'l'
                        ? 'M 104 226 C 101 244, 95 258, 97 270'
                        : 'M 156 226 C 159 244, 165 258, 163 270'
                    }
                    stroke={IRON_LIGHT}
                    strokeWidth={3}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <Path
                    d={
                      side === 'l'
                        ? 'M 76 292 Q 76 278 94 279 Q 108 280 108 292 Z'
                        : 'M 184 292 Q 184 278 166 279 Q 152 280 152 292 Z'
                    }
                    fill={mix(IRON, '#ffffff', 0.9)}
                    stroke={mix(c.text, '#ffffff', 0.7)}
                    strokeWidth={1.2}
                  />
                  <Path
                    d={side === 'l' ? 'M 81 285 Q 84 281 90 281' : 'M 171 281 Q 176 281 179 285'}
                    stroke="#ffffff"
                    strokeWidth={2}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <Path
                    d={side === 'l' ? 'M 80 287 L 106 287' : 'M 180 287 L 154 287'}
                    stroke={c.accent}
                    strokeWidth={3}
                    strokeLinecap="round"
                  />
                </>,
              )}
            </Animated.View>
          ))}

          {/* Body rig: everything above the legs moves together. */}
          <Animated.View
            style={[
              layer,
              {
                transform: [
                  { translateY: v.rigY },
                  { rotate: deg(v.rigRot) },
                  { scale: v.rigScale },
                ],
                transformOrigin: px(130, 226),
              },
            ]}
          >
            {/* Handle (behind the bell). */}
            <View style={layer}>
              {svg(
                <>
                  <Defs>
                    <LinearGradient id={`${id}iron`} x1="0" y1="0" x2="85%" y2="100%">
                      <Stop offset="0" stopColor="#6b7385" />
                      <Stop offset="0.19" stopColor={mix(IRON_LIGHT, '#ffffff', 0.48)} />
                      <Stop offset="0.36" stopColor={c.bg} />
                      <Stop offset="0.76" stopColor="#3a404d" />
                      <Stop offset="1" stopColor="#1d2129" />
                    </LinearGradient>
                  </Defs>
                  <Path
                    d="M 85 118 L 83 64 C 83 6, 177 6, 177 64 L 175 118"
                    stroke={`url(#${id}iron)`}
                    strokeWidth={17}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  <Path
                    d="M 80 61 C 80 26 116 10 146 20"
                    stroke="#ffffff"
                    strokeOpacity={0.96}
                    strokeWidth={2.8}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <Path
                    d="M 166 37 Q 173 45 174 57"
                    stroke="#ffffff"
                    strokeOpacity={0.32}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    fill="none"
                  />
                </>,
              )}
            </View>

            {/* Painted bell, cross-fading between phase colours. */}
            <View style={layer}>{bell(under, 'under')}</View>
            <Animated.View style={[layer, { opacity: v.fade }]}>{bell(paint, 'top')}</Animated.View>

            {/* Shading, clock face and ring. */}
            <View style={layer}>
              {svg(
                <>
                  <Defs>
                    <RadialGradient id={`${id}well`} cx="50%" cy="42%" r="56%">
                      <Stop offset="0.76" stopColor={c.bg} />
                      <Stop offset="1" stopColor={mix(c.bg, c.text, 0.14)} />
                    </RadialGradient>
                    <RadialGradient id={`${id}spec`} cx="50%" cy="50%" r="50%">
                      <Stop offset="0" stopColor="#ffffff" stopOpacity={0.72} />
                      <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
                    </RadialGradient>
                  </Defs>
                  <Ellipse cx={85} cy={116} rx={11} ry={4.5} fill="#000000" opacity={0.2} />
                  <Ellipse cx={175} cy={116} rx={11} ry={4.5} fill="#000000" opacity={0.2} />
                  <Path
                    d="M 54 147 C 53 116 74 85 105 75 C 82 88 65 111 64 131 Q 60 156 54 166 Z"
                    fill={`url(#${id}spec)`}
                  />
                  <Path
                    d="M 53 147 A 78 78 0 0 1 94 81"
                    stroke="#ffffff"
                    strokeOpacity={0.38}
                    strokeWidth={1.6}
                    fill="none"
                  />
                  <Path
                    d="M 63 124 Q 71 101 86 90 L 93 94 Q 78 106 69 126 Q 66 129 63 124 Z M 89 88 Q 105 75 128 73 Q 125 77 118 81 Q 105 85 96 92 Z"
                    fill="#ffffff"
                    opacity={0.9}
                  />
                  <Ellipse cx={64} cy={133} rx={2} ry={3.1} fill="#ffffff" opacity={0.75} />
                  <Circle cx={FACE.x} cy={FACE.y} r={FACE.r} fill={`url(#${id}well)`} />
                  <Path
                    d="M 86 177 A 44 44 0 0 1 165 151"
                    stroke="#000000"
                    strokeOpacity={0.16}
                    strokeWidth={2}
                    fill="none"
                  />
                  <Path
                    d="M 98 166 C 104 149 127 139 145 149 Q 115 145 98 166 Z"
                    fill="#ffffff"
                    opacity={0.42}
                  />
                  {Array.from({ length: 60 }, (_, i) => {
                    const r = FACE.r - 13,
                      a = (i * 6 * Math.PI) / 180,
                      major = i % 5 === 0;
                    return (
                      <Circle
                        key={i}
                        cx={FACE.x + r * Math.sin(a)}
                        cy={FACE.y - r * Math.cos(a)}
                        r={major ? 1.1 : 0.55}
                        fill={c.textMuted}
                        opacity={major ? 0.75 : 0.4}
                      />
                    );
                  })}
                  <Circle
                    cx={FACE.x}
                    cy={FACE.y}
                    r={RING_R}
                    stroke={c.divider}
                    strokeWidth={5}
                    fill="none"
                  />
                  {overview
                    .filter((a) => a.end - a.start > 0.2)
                    .map(({ phase, start, end }, i) => (
                      <Path
                        key={i}
                        d={`M ${point(start)} A ${RING_R} ${RING_R} 0 ${end - start > 180 ? 1 : 0} 1 ${point(end)}`}
                        fill="none"
                        stroke={c[phase]}
                        strokeWidth={5}
                      />
                    ))}
                  {mode !== 'idle' && (
                    <>
                      <G transform={`rotate(-90 ${FACE.x} ${FACE.y})`}>
                        <AnimatedCircle
                          cx={FACE.x}
                          cy={FACE.y}
                          r={RING_R}
                          stroke={paint}
                          strokeWidth={5}
                          fill="none"
                          strokeLinecap="round"
                          strokeDasharray={`${RING_LEN} ${RING_LEN}`}
                          strokeDashoffset={v.ring}
                        />
                      </G>
                      <AnimatedCircle
                        cx={v.dotX}
                        cy={v.dotY}
                        r={4.2}
                        fill={c.bg}
                        stroke={paint}
                        strokeWidth={2.4}
                      />
                    </>
                  )}
                </>,
              )}
            </View>

            {/* Face: brows, eyes, mouth. */}
            {(
              [
                ['l', 108],
                ['r', 152],
              ] as const
            ).map(([side, x]) => (
              <Animated.View
                key={side}
                style={[
                  layer,
                  {
                    transform: [{ rotate: deg(side === 'l' ? v.browL : v.browR) }],
                    transformOrigin: px(x, 82),
                  },
                ]}
              >
                {svg(
                  <Path
                    d={`M ${x - 9} 82 Q ${x} 77 ${x + 9} 82`}
                    stroke={IRON}
                    strokeWidth={4}
                    strokeLinecap="round"
                    fill="none"
                  />,
                )}
              </Animated.View>
            ))}
            <Animated.View
              style={[layer, { transform: [{ scaleY: v.blink }], transformOrigin: px(130, 98) }]}
            >
              {svg(<Eyes expression={expression} paint={paint} />)}
            </Animated.View>
            <View style={layer}>{svg(<Mouth expression={expression} />)}</View>
            <Animated.View
              style={[layer, { opacity: v.sweatO, transform: [{ translateY: v.sweatY }] }]}
            >
              {svg(
                <>
                  <Path
                    d="M 182 84 Q 176 94 182 98 Q 188 94 182 84 Z"
                    fill="#7cc6ff"
                    stroke="#ffffff"
                    strokeWidth={1}
                  />
                  <Circle cx={180.5} cy={94} r={1.2} fill="#ffffff" />
                </>,
              )}
            </Animated.View>

            {/* Arms with gloves, rotating at the shoulders. */}
            {(['l', 'r'] as const).map((side) => {
              const [sx, sy] = SHOULDER[side],
                m = side === 'l' ? 1 : -1;
              return (
                <Animated.View
                  key={side}
                  style={[
                    layer,
                    {
                      transform: [{ rotate: deg(side === 'l' ? v.armL : v.armR) }],
                      transformOrigin: px(sx, sy),
                    },
                  ]}
                >
                  {svg(
                    <>
                      <Path
                        d={`M ${sx} ${sy} C ${sx - 14 * m} ${sy + 14}, ${sx - 22 * m} ${sy + 32}, ${sx - 18 * m} ${sy + 48}`}
                        {...limb}
                      />
                      <Path
                        d={`M ${sx - 4 * m} ${sy + 8} C ${sx - 14 * m} ${sy + 18}, ${sx - 19 * m} ${sy + 30}, ${sx - 18 * m} ${sy + 38}`}
                        stroke={IRON_LIGHT}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        fill="none"
                      />
                      <Rect
                        x={sx - 18 * m - 7}
                        y={sy + 42}
                        width={14}
                        height={6}
                        rx={3}
                        fill={c.accent}
                      />
                      <Circle
                        cx={sx - 18 * m}
                        cy={sy + 56}
                        r={10}
                        fill={mix(IRON, '#ffffff', 0.87)}
                        stroke={mix(c.text, '#ffffff', 0.65)}
                        strokeWidth={1.2}
                      />
                      <Ellipse
                        cx={sx - 18 * m - 4}
                        cy={sy + 50.5}
                        rx={2.4}
                        ry={1.3}
                        fill="#ffffff"
                      />
                      <Path
                        d={`M ${sx - 18 * m - 4} ${sy + 52} Q ${sx - 18 * m} ${sy + 57} ${sx - 18 * m + 4} ${sy + 52}`}
                        stroke={mix(c.text, '#ffffff', 0.6)}
                        strokeWidth={1}
                        fill="none"
                      />
                    </>,
                  )}
                </Animated.View>
              );
            })}

            {/* Time readout, kept inside the inner edge of the ring. */}
            {time !== undefined && (
              <View
                pointerEvents="none"
                style={[
                  s.readout,
                  {
                    top: (FACE.y - INNER) * k,
                    left: (FACE.x - INNER) * k,
                    width: 2 * INNER * k,
                    height: 2 * INNER * k,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    s.time,
                    { fontSize: fitFont(time, 2 * INNER * k * 0.92, FACE.r * 0.62 * k) },
                  ]}
                >
                  {time}
                </Text>
              </View>
            )}
          </Animated.View>
        </Animated.View>
      </Pressable>
      {caption ? (
        <Text numberOfLines={2} style={s.caption}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

function Eyes({ expression, paint }: { expression: Expression; paint: string }) {
  if (expression === 'joy')
    return (
      <>
        {[108, 152].map((x) => (
          <Path
            key={x}
            d={`M ${x - 9} 101 Q ${x} 88 ${x + 9} 101`}
            stroke={IRON}
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </>
    );
  const pupil = expression === 'shout' ? 4 : 5.5,
    look = expression === 'grit' || expression === 'shout' ? 1.5 : 0;
  return (
    <>
      {[108, 152].map((x) => (
        <G key={x}>
          <Ellipse
            cx={x}
            cy={98}
            rx={10}
            ry={12}
            fill="#ffffff"
            stroke={mix(c.text, '#ffffff', 0.55)}
            strokeWidth={1}
          />
          <Circle cx={x + (x < 130 ? 1 : -1)} cy={98 + look} r={pupil} fill={IRON} />
          <Circle cx={x + 2} cy={95 + look} r={1.6} fill="#ffffff" />
          {expression === 'relaxed' && (
            <Path
              d={`M ${x - 11} 98 A 11 12 0 0 1 ${x + 11} 98 Z`}
              fill={mix(paint, '#000000', 0.15)}
            />
          )}
        </G>
      ))}
    </>
  );
}

function Mouth({ expression }: { expression: Expression }) {
  switch (expression) {
    case 'grit':
      return (
        <G>
          <Rect
            x={118}
            y={116}
            width={24}
            height={10}
            rx={5}
            fill="#ffffff"
            stroke={IRON}
            strokeWidth={2.5}
          />
          <Path
            d="M 120 121 L 140 121 M 126 116 L 126 126 M 134 116 L 134 126"
            stroke={IRON}
            strokeWidth={1}
          />
        </G>
      );
    case 'shout':
      return (
        <G>
          <Ellipse cx={130} cy={121} rx={9} ry={8} fill={IRON} />
          <Ellipse cx={130} cy={125} rx={5} ry={3} fill="#e8687f" />
        </G>
      );
    case 'joy':
      return (
        <G>
          <Path d="M 116 114 Q 130 134 144 114 Z" fill={IRON} />
          <Path d="M 122 122 Q 130 129 138 122 Q 130 126 122 122 Z" fill="#e8687f" />
        </G>
      );
    case 'relaxed':
      return (
        <Path
          d="M 122 118 Q 130 123 138 118"
          stroke={IRON}
          strokeWidth={3}
          strokeLinecap="round"
          fill="none"
        />
      );
    case 'ready':
      return (
        <Path
          d="M 120 116 Q 130 126 140 116 Q 130 121 120 116 Z"
          fill={IRON}
          stroke={IRON}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      );
    default:
      return (
        <Path
          d="M 119 116 Q 130 126 141 116"
          stroke={IRON}
          strokeWidth={3.2}
          strokeLinecap="round"
          fill="none"
        />
      );
  }
}

const s = StyleSheet.create({
  wrap: { alignSelf: 'center', alignItems: 'center' },
  box: { alignSelf: 'center' },
  readout: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  time: { color: c.text, fontFamily: font.heading, textAlign: 'center' },
  caption: {
    marginTop: 2,
    textAlign: 'center',
    color: c.textMuted,
    fontFamily: font.semi,
    fontSize: 13,
  },
});
