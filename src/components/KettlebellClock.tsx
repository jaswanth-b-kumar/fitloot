import { useEffect, useId, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { mix } from '@/theme/color';
import { font, palette as c } from '@/theme';
import { phaseArcs } from '@/timer/arcs';
import type { Phase, PhaseKind } from '@/timer/phases';

/*
 * A competition kettlebell whose bell is a clock. It is drawn as 2.5D layers (SVG lighting plus
 * perspective transforms) rather than a 3D engine: same depth cues, 60fps, no extra bundle.
 *
 * Layers, back to front: floor shadow, heat glow, painted bell + iron handle, recessed clock
 * face with phase arcs, specular highlight (moves against the tilt for parallax), digits.
 */

export type BellMode = 'idle' | PhaseKind | 'done';

interface Props {
  size: number;
  time: string;
  caption: string;
  mode?: BellMode;
  /** Overview arcs (idle) — the whole run in order. */
  phases?: Phase[];
  /** Fraction of the current phase still to go, 1 → 0 (running modes). */
  remainingFraction?: number;
  /** Seconds left in a timed phase; drives the final-seconds speed-up and pulses. */
  remaining?: number | null;
}

const W = 200, H = 240;            // viewBox; the bell is 1.2× taller than wide
const BELL = { x: 100, y: 142, r: 82 }, FACE = { x: 100, y: 148, r: 58 };
const native = Platform.OS !== 'web';

export function KettlebellClock({ size, time, caption, mode = 'idle', phases = [], remainingFraction = 1, remaining = null }: Props) {
  const id = 'k' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const height = size * H / W;
  const paint = mode === 'idle' ? c.accent : mode === 'done' ? c.done : c[mode];
  const ink = mode === 'idle' ? c.onAccent : mode === 'done' ? c.onDone : mode === 'prepare' ? c.onPrepare : mode === 'work' ? c.onWork : c.onRest;
  const final = remaining !== null && remaining <= 10 && remaining > 0;
  const second = remaining === null ? null : Math.ceil(remaining);

  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  // One Animated.Value per motion so they compose: bob, swing, wobble, pulse/breath, tilt, spin, heat.
  const [bob] = useState(() => new Animated.Value(0));
  const [swing] = useState(() => new Animated.Value(0));
  const [wobble] = useState(() => new Animated.Value(0));
  const [scale] = useState(() => new Animated.Value(1));
  const [tilt] = useState(() => new Animated.ValueXY());
  const [spin] = useState(() => new Animated.Value(0));
  const [heat] = useState(() => new Animated.Value(0));

  // Idle float (all modes except work, where the swing takes over).
  useEffect(() => {
    if (reduceMotion || mode === 'work') { bob.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(bob, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [bob, mode, reduceMotion]);

  // Work: pendulum swing that speeds up for the final ten seconds. Prepare: a gentle rock.
  useEffect(() => {
    if (reduceMotion || (mode !== 'work' && mode !== 'prepare')) {
      Animated.spring(swing, { toValue: 0, useNativeDriver: native }).start();
      return;
    }
    const half = mode === 'prepare' ? 1400 : final ? 330 : 600;
    const reach = mode === 'prepare' ? 0.35 : 1;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(swing, { toValue: reach, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(swing, { toValue: -reach, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [swing, mode, final, reduceMotion]);

  // Rest: slow breathing (4s in, 4s out) to pace recovery.
  useEffect(() => {
    if (reduceMotion || mode !== 'rest') { scale.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(scale, { toValue: 1.035, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(scale, { toValue: 0.975, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [scale, mode, reduceMotion]);

  // 3-2-1: one punch per second.
  useEffect(() => {
    if (reduceMotion || second === null || second > 3 || second < 1 || mode === 'idle') return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.08, duration: 90, useNativeDriver: native }),
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: native }),
    ]).start();
  }, [scale, second, mode, reduceMotion]);

  // Heat: the glow builds through a work phase and is strongest in the final seconds.
  useEffect(() => {
    const target = mode === 'work' ? (final ? 1 : 0.25 + 0.5 * (1 - remainingFraction)) : 0;
    Animated.timing(heat, { toValue: target, duration: 400, useNativeDriver: native }).start();
  }, [heat, mode, final, remainingFraction]);

  // Done: one celebratory turn.
  useEffect(() => {
    if (mode !== 'done' || reduceMotion) return;
    spin.setValue(0);
    Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [spin, mode, reduceMotion]);

  // Drag to tilt; horizontal drags only, so vertical page scrolling still works.
  const [pan] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => tilt.setValue({ x: g.dx, y: g.dy }),
    onPanResponderRelease: () => Animated.spring(tilt, { toValue: { x: 0, y: 0 }, friction: 4, tension: 60, useNativeDriver: native }).start(),
    onPanResponderTerminate: () => Animated.spring(tilt, { toValue: { x: 0, y: 0 }, useNativeDriver: native }).start(),
  }));

  function clank() {
    if (reduceMotion) return;
    wobble.setValue(1);
    Animated.spring(wobble, { toValue: 0, friction: 3, tension: 120, useNativeDriver: native }).start();
  }

  const rotateY = Animated.add(tilt.x.interpolate({ inputRange: [-150, 150], outputRange: [-25, 25], extrapolate: 'clamp' }),
    spin.interpolate({ inputRange: [0, 1], outputRange: [0, 360] }));
  const transform = [
    { perspective: 700 },
    { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
    { rotateY: rotateY.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] }) },
    { rotateX: tilt.y.interpolate({ inputRange: [-150, 150], outputRange: ['14deg', '-14deg'], extrapolate: 'clamp' }) },
    { rotateZ: Animated.add(swing.interpolate({ inputRange: [-1, 1], outputRange: [-9, 9] }), wobble.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }))
      .interpolate({ inputRange: [-20, 20], outputRange: ['-20deg', '20deg'] }) },
    { scale },
  ];
  // The highlight slides against the tilt, which is what sells the curvature.
  const shine = [
    { translateX: tilt.x.interpolate({ inputRange: [-150, 150], outputRange: [size * 0.07, -size * 0.07], extrapolate: 'clamp' }) },
    { translateY: tilt.y.interpolate({ inputRange: [-150, 150], outputRange: [size * 0.05, -size * 0.05], extrapolate: 'clamp' }) },
  ];

  // Face ring: the whole run when idle; the current phase draining away while running.
  const ringR = FACE.r - 7;
  const arcs = mode === 'idle' ? phaseArcs(phases) : [{ phase: mode === 'done' ? 'work' as const : mode, start: 0, end: 359.99 * Math.max(0, Math.min(1, remainingFraction)) }];
  const point = (deg: number) => {
    const rad = deg * Math.PI / 180;
    return `${FACE.x + ringR * Math.sin(rad)} ${FACE.y - ringR * Math.cos(rad)}`;
  };
  const faceTop = (FACE.y / H) * height;

  return <Pressable accessibilityRole="image" accessibilityLabel={`${time}, ${caption}`} onPress={clank}
    style={[s.box, { width: size, height }]} {...pan.panHandlers}>
    {/* Floor contact shadow stays put and shrinks as the bell lifts. */}
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scaleX: bob.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) }] }]}>
      <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <RadialGradient id={`${id}floor`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={c.text} stopOpacity={0.28} />
            <Stop offset="1" stopColor={c.text} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={100} cy={228} rx={70} ry={9} fill={`url(#${id}floor)`} />
      </Svg>
    </Animated.View>

    <Animated.View style={[StyleSheet.absoluteFill, { transform, transformOrigin: '50% 10%' }]}>
      {/* Heat glow behind the bell. */}
      <Animated.View style={[s.glow, {
        opacity: heat, boxShadow: `0px 0px ${Math.round(size * 0.18)}px ${Math.round(size * 0.04)}px ${paint}`,
        width: size * 0.78, height: size * 0.78, borderRadius: size, left: size * 0.11, top: (BELL.y - BELL.r * 0.95) / H * height,
      }]} />
      <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <RadialGradient id={`${id}paint`} cx="38%" cy="34%" r="72%" fx="34%" fy="28%">
            <Stop offset="0" stopColor={mix(paint, '#ffffff', 0.45)} />
            <Stop offset="0.45" stopColor={paint} />
            <Stop offset="1" stopColor={mix(paint, '#000000', 0.45)} />
          </RadialGradient>
          <LinearGradient id={`${id}iron`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#6b7385" />
            <Stop offset="0.5" stopColor="#3a404d" />
            <Stop offset="1" stopColor="#1d2129" />
          </LinearGradient>
          <LinearGradient id={`${id}bevel`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={mix(paint, '#000000', 0.5)} />
            <Stop offset="1" stopColor={mix(paint, '#ffffff', 0.55)} />
          </LinearGradient>
          <RadialGradient id={`${id}well`} cx="50%" cy="44%" r="55%">
            <Stop offset="0.78" stopColor={c.bg} />
            <Stop offset="1" stopColor={mix(c.bg, c.text, 0.12)} />
          </RadialGradient>
          <ClipPath id={`${id}base`}><Rect x={0} y={0} width={W} height={216} /></ClipPath>
        </Defs>

        {/* Handle: a thick iron arch with a soft top highlight. */}
        <Path d="M 47 112 L 45 62 C 45 8, 155 8, 155 62 L 153 112" stroke={`url(#${id}iron)`} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M 42 66 C 43 14, 120 6, 140 22" stroke="#ffffff" strokeOpacity={0.28} strokeWidth={3.5} strokeLinecap="round" fill="none" />

        {/* Bell: painted sphere with the flat base every kettlebell sits on. */}
        <G clipPath={`url(#${id}base)`}>
          <Circle cx={BELL.x} cy={BELL.y} r={BELL.r} fill={`url(#${id}paint)`} />
          <Ellipse cx={BELL.x} cy={216} rx={36} ry={3.5} fill={mix(paint, '#000000', 0.6)} />
        </G>
        {/* Where the horns meet the bell. */}
        <Ellipse cx={47} cy={112} rx={12} ry={5} fill="#000000" opacity={0.2} />
        <Ellipse cx={153} cy={112} rx={12} ry={5} fill="#000000" opacity={0.2} />
        {/* Rim light on the shadow side. */}
        <Path d={`M ${BELL.x + 74} ${BELL.y - 30} A ${BELL.r - 3} ${BELL.r - 3} 0 0 1 ${BELL.x + 30} ${BELL.y + 72}`}
          stroke="#ffffff" strokeOpacity={0.3} strokeWidth={2.5} fill="none" strokeLinecap="round" />

        {/* Recessed clock face. */}
        <Circle cx={FACE.x} cy={FACE.y} r={FACE.r + 3} fill={`url(#${id}bevel)`} />
        <Circle cx={FACE.x} cy={FACE.y} r={FACE.r} fill={`url(#${id}well)`} />
        {Array.from({ length: 60 }, (_, i) => {
          const rad = i * 6 * Math.PI / 180, quarter = i % 15 === 0, r = FACE.r - 15;
          return <Circle key={i} cx={FACE.x + r * Math.sin(rad)} cy={FACE.y - r * Math.cos(rad)} r={quarter ? 1.4 : 0.7} fill={c.textMuted} opacity={quarter ? 0.8 : 0.45} />;
        })}
        <Circle cx={FACE.x} cy={FACE.y} r={ringR} stroke={c.divider} strokeWidth={6} fill="none" />
        {arcs.filter(a => a.end - a.start > 0.2).map(({ phase, start, end }, i) =>
          <Path key={i} d={`M ${point(start)} A ${ringR} ${ringR} 0 ${end - start > 180 ? 1 : 0} 1 ${point(end)}`}
            fill="none" stroke={mode === 'done' ? c.done : c[phase]} strokeWidth={6} strokeLinecap={mode === 'idle' ? 'butt' : 'round'} />)}
      </Svg>

      {/* Specular hotspot, on its own layer for parallax. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: shine }]}>
        <Svg width={size} height={height} viewBox={`0 0 ${W} ${H}`}>
          <Defs>
            <RadialGradient id={`${id}spec`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#ffffff" stopOpacity={0.85} />
              <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={62} cy={104} rx={20} ry={11} transform="rotate(-35 62 104)" fill={`url(#${id}spec)`} />
        </Svg>
      </Animated.View>

      <View pointerEvents="none" style={[s.readout, { top: faceTop - size * 0.2, height: size * 0.4 }]}>
        <Text adjustsFontSizeToFit numberOfLines={1} style={[s.time, { fontSize: size * 0.2 }]}>{time}</Text>
        <Text numberOfLines={2} style={[s.caption, { fontSize: Math.max(11, size * 0.045), maxWidth: size * 0.42 }]}>{caption}</Text>
      </View>
      {/* Weight-plate style badge low on the bell, in the paint's contrast colour. */}
      <View pointerEvents="none" style={[s.badge, { top: (BELL.y + BELL.r * 0.8) / H * height - 9, backgroundColor: mix(paint, '#000000', 0.25) }]}>
        <Text style={[s.badgeText, { color: ink }]}>FITLOOT</Text>
      </View>
    </Animated.View>
  </Pressable>;
}

const s = StyleSheet.create({
  box: { alignSelf: 'center' },
  glow: { position: 'absolute' },
  readout: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  time: { maxWidth: '50%', color: c.text, fontFamily: font.heading },
  caption: { textAlign: 'center', color: c.textMuted, fontFamily: font.semi },
  badge: { position: 'absolute', alignSelf: 'center', paddingHorizontal: 8, height: 18, justifyContent: 'center', borderRadius: 9 },
  badgeText: { fontFamily: font.extraItalic, fontSize: 10, letterSpacing: 1.5 },
});
