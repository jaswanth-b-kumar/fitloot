import { Pressable, StyleSheet, Text, View } from 'react-native';
import { font, palette as c, radius, size, space } from '@/theme';

export function FeaturedWorkout() {
  return (
    <View style={s.card}>
      <Text style={s.eyebrow}>FEATURED WORKOUT</Text>
      <View style={s.rule} />
      <Text style={s.beginner}>Beginner</Text>
      <View style={s.titleRow}>
        <Text style={s.title}>Tabata</Text>
        <View aria-hidden style={s.bars}>
          {[69, 63, 57, 51, 45].map((height, i) => (
            <View key={height} style={[s.bar, { height, left: 16 + i * 18, top: (4 - i) * 14.5 }]} />
          ))}
        </View>
      </View>
      <View style={s.metaRow}>
        <Text style={s.meta}>20 min</Text><View style={s.separator} /><Text style={s.meta}>2 rounds</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Start workout"
        style={({ pressed }) => [s.button, pressed && s.pressed]}>
        <Text style={s.buttonText}>Start workout</Text><Text style={s.arrow}>→</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: c.accent, borderRadius: radius.card, minHeight: 395, paddingHorizontal: 20, paddingVertical: 22 },
  eyebrow: { fontFamily: font.extra, fontSize: size.eyebrow, marginHorizontal: 2, color: c.onAccent },
  rule: { height: 1, backgroundColor: c.onAccent, opacity: 0.45, marginVertical: space.md },
  beginner: { fontFamily: font.display, fontSize: size.beginner, lineHeight: 65, color: c.onAccent },
  titleRow: { flexDirection: 'row', alignItems: 'center', columnGap: 13, flexWrap: 'wrap' },
  title: { fontFamily: font.displayItalic, fontSize: size.tabata, lineHeight: 82, color: c.onAccent },
  bars: { width: 110, height: 82 },
  bar: { position: 'absolute', marginTop: -54, transform: [{ rotate: '-28deg' }], width: 10, borderRadius: 5, backgroundColor: c.onAccent },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 20, marginTop: 28, marginBottom: 16 },
  meta: { fontFamily: font.bold, fontSize: size.meta, color: c.onAccent },
  separator: { width: 1, height: 19, backgroundColor: c.onAccent, opacity: 0.45 },
  button: { marginTop: 'auto', backgroundColor: c.onAccent, borderRadius: radius.pill, minHeight: 60, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg },
  buttonText: { fontFamily: font.bold, fontSize: size.action, color: c.text, flexShrink: 1 },
  arrow: { fontFamily: font.semi, fontSize: 30, color: c.accent },
  pressed: { opacity: 0.85 },
});
