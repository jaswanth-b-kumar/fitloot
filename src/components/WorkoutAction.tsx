import { Pressable, StyleSheet, Text, View } from 'react-native';
import { font, palette as c, radius, size, space } from '@/theme';

export function WorkoutAction({ kind }: { kind: 'create' | 'import' }) {
  const create = kind === 'create';
  const label = create ? 'Create workout' : 'Import Excel';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.row, pressed && s.pressed]}>
      <View aria-hidden style={[s.tile, !create && s.alt]}>
        {create ? <><View style={s.cross} /><View style={[s.cross, s.vertical]} /></> :
          <View style={s.sheet}><View style={s.column} /><View style={s.line} /><View style={s.line} /></View>}
      </View>
      <Text style={s.label}>{label}</Text><Text style={s.arrow}>↗</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { minHeight: 73, paddingLeft: 13, paddingRight: 28, paddingVertical: 12, gap: space.md, backgroundColor: c.surface,
    borderRadius: radius.row, flexDirection: 'row', alignItems: 'center' },
  pressed: { opacity: 0.75 },
  tile: { width: 43, height: 43, backgroundColor: c.accentSecondary, borderRadius: radius.tile,
    alignItems: 'center', justifyContent: 'center' },
  alt: { backgroundColor: c.tileAlt },
  cross: { position: 'absolute', width: 20, height: 3, borderRadius: 2, backgroundColor: c.onAccent },
  vertical: { transform: [{ rotate: '90deg' }] },
  sheet: { width: 23, height: 20, borderWidth: 2, borderColor: c.onAccent, borderRadius: 2, justifyContent: 'space-evenly' },
  column: { position: 'absolute', top: 0, bottom: 0, left: 6, width: 2, backgroundColor: c.onAccent },
  line: { height: 2, backgroundColor: c.onAccent },
  label: { flex: 1, fontFamily: font.bold, fontSize: size.action, color: c.text },
  arrow: { color: c.accentSecondary, fontFamily: font.semi, fontSize: 23 },
});
