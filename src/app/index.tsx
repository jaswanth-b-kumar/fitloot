import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FeaturedWorkout } from '@/components/FeaturedWorkout';
import { WorkoutAction } from '@/components/WorkoutAction';
import { font, palette as c, radius, size } from '@/theme';

const CONTENT_MAX_WIDTH = 600;

export default function HomeScreen() {
  return (
    <SafeAreaView style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.header}>
          <Text accessibilityRole="header" style={s.brand}>FitLoot</Text>
          <View aria-hidden style={s.mark}>
            <View style={s.slash} /><View style={s.slash} /><View style={[s.slash, s.secondary]} />
          </View>
        </View>
        <FeaturedWorkout />
        <View style={s.actions}>
          <Text accessibilityRole="header" style={s.heading}>Your workouts</Text>
          <WorkoutAction kind="create" />
          <WorkoutAction kind="import" />
        </View>
      </ScrollView>
      <View style={s.tabContainer}>
        <View style={s.tabs}>
          <View style={[s.tab, s.selected]}><Text style={s.activeLabel}>Home</Text></View>
          <View style={s.tab}><Text style={s.inactiveLabel}>Workouts</Text></View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 18, paddingVertical: 22, gap: 27 },
  header: { minHeight: 39, paddingLeft: 5, paddingRight: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontFamily: font.extraItalic, fontSize: size.heading, color: c.text },
  mark: { flexDirection: 'row', gap: 5 },
  slash: { width: 8, height: 20, transform: [{ rotate: '-22deg' }], backgroundColor: c.accent },
  secondary: { backgroundColor: c.accentSecondary },
  actions: { gap: 13 },
  heading: { marginLeft: 5, minHeight: 43, fontFamily: font.heading, fontSize: size.heading, color: c.text },
  tabContainer: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  tabs: { marginHorizontal: 24, minHeight: 80, borderTopWidth: 1, borderColor: c.divider, flexDirection: 'row', justifyContent: 'space-evenly',
    alignItems: 'center', paddingVertical: 8 },
  tab: { width: 113, maxWidth: '48%', minHeight: 38, alignItems: 'center', justifyContent: 'center' },
  selected: { borderRadius: radius.pill, backgroundColor: c.surfaceSelected },
  activeLabel: { color: c.accent, fontFamily: font.bold, fontSize: size.tab },
  inactiveLabel: { color: c.textMuted, fontFamily: font.semi, fontSize: size.tab },
});
