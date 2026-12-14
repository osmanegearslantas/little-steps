import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BOTTOM_BAR_SPACE, BottomBar } from '../components/BottomBar';
import { Bunny } from '../components/Bunny';
import { MascotArt } from '../components/MascotArt';
import { ClockIcon, FocusIcon, PressableScale } from '../components/ui';
import { suggestedMinutes } from '../lib/focus';
import { currentMascot } from '../lib/mascots';
import { useBottomInset } from '../lib/layout';
import { sortTasks } from '../lib/sortTasks';
import { useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

/** Odak Mod 1. adım: hangi göreve odaklanılacağını seç */
export default function FocusScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { tasks, level } = useStore();
  const buddy = currentMascot(level);
  const open = useMemo(() => sortTasks(tasks).filter((t) => !t.done), [tasks]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: bottomInset + BOTTOM_BAR_SPACE + 20 }]}>
        <View style={styles.hero}>
          <View style={{ flex: 1 }}>
            <Text style={font.h1}>Odak Mod</Text>
            <Text style={[font.body, { color: colors.inkSoft, marginTop: 4 }]}>Hangi göreve odaklanalım? Sen çalışırken {buddy.name} {buddy.focusAction} 🌱</Text>
          </View>
          {buddy.species === 'rabbit' ? <Bunny holding size={84} mood="idle" /> : <MascotArt species={buddy.species} size={84} />}
        </View>

        {open.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 38 }}>🌱</Text>
            <Text style={[font.h3, { textAlign: 'center' }]}>Odaklanacak görev yok</Text>
            <Text style={[font.small, { textAlign: 'center', lineHeight: 19 }]}>Ana sayfadaki “Görev ekle” ile bir görev söyle, sonra buraya dön.</Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            <Text style={font.tiny}>GÖREV SEÇ</Text>
            {open.map((t) => {
              const done = t.steps.filter((s) => s.done).length;
              return (
                <PressableScale
                  key={t.id}
                  onPress={() => router.push({ pathname: '/focus-session', params: { id: t.id } })}
                  style={styles.card}
                  accessibilityLabel={`Odaklan: ${t.title}`}
                >
                  <View style={styles.emoji}>
                    <Text style={{ fontSize: 22 }}>{t.emoji}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={font.h3} numberOfLines={2}>
                      {t.title}
                    </Text>
                    <View style={styles.meta}>
                      <ClockIcon />
                      <Text style={font.small}>Önerilen {suggestedMinutes(t)} dk</Text>
                      <Text style={font.small}>
                        · {done}/{t.steps.length} adım
                      </Text>
                    </View>
                  </View>
                  <View style={styles.go}>
                    <FocusIcon size={20} color="#fff" />
                  </View>
                </PressableScale>
              );
            })}
          </View>
        )}
      </ScrollView>
      <BottomBar active="focus" />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, ...shadow, shadowOpacity: 0.07 },
  emoji: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.bgDeep, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  go: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.carrot, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 8, padding: 28, borderRadius: radius.xl, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.line, backgroundColor: 'rgba(255,255,255,0.5)' },
});
