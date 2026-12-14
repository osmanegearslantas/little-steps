import React, { useMemo, useState } from 'react';
import { LayoutAnimation, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BOTTOM_BAR_SPACE, BottomBar } from '../components/BottomBar';
import { TaskCard } from '../components/TaskCard';
import { PressableScale } from '../components/ui';
import { useBottomInset } from '../lib/layout';
import { sortTasks } from '../lib/sortTasks';
import { useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

type Filter = 'open' | 'done';

/** Görevlerim: "Yapılacaklar" ve "Tamamlananlar" ayrı ayrı */
export default function TasksScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { tasks } = useStore();
  const [filter, setFilter] = useState<Filter>('open');
  const [expanded, setExpanded] = useState<string | null>(null);

  const { open, done } = useMemo(() => {
    const sorted = sortTasks(tasks);
    // Tamamlananlar: en son biten en üstte
    const finished = sorted.filter((t) => t.done).sort((a, b) => (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt));
    return { open: sorted.filter((t) => !t.done), done: finished };
  }, [tasks]);

  const list = filter === 'open' ? open : done;

  const toggle = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((e) => (e === id ? null : id));
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: bottomInset + BOTTOM_BAR_SPACE + 20 }]}>
        <Text style={font.h1}>Görevlerim</Text>
        <Text style={[font.small, { marginTop: 4 }]}>
          {open.length} yapılacak · {done.length} tamamlandı
        </Text>

        <View style={styles.segment}>
          <Segment label="Yapılacaklar" count={open.length} on={filter === 'open'} onPress={() => setFilter('open')} />
          <Segment label="Tamamlananlar" count={done.length} on={filter === 'done'} onPress={() => setFilter('done')} />
        </View>

        {list.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 38 }}>{filter === 'open' ? (done.length ? '🎉' : '🌱') : '🏆'}</Text>
            <Text style={[font.h3, { textAlign: 'center' }]}>
              {filter === 'open' ? (done.length ? 'Yapılacak görev kalmadı!' : 'Henüz görev yok') : 'Henüz biten görev yok'}
            </Text>
            <Text style={[font.small, { textAlign: 'center', lineHeight: 19 }]}>
              {filter === 'open'
                ? 'Ana sayfadaki “Görev ekle”ye bas ve aklındakileri söyle.'
                : 'Bir görevin tüm adımlarını bitirince burada görünür ve arkadaşın 1 yiyecek kazanır.'}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {list.map((t) => (
              <TaskCard key={t.id} task={t} expanded={expanded === t.id} onToggle={() => toggle(t.id)} />
            ))}
          </View>
        )}
      </ScrollView>
      <BottomBar active="tasks" />
    </View>
  );
}

function Segment({ label, count, on, onPress }: { label: string; count: number; on: boolean; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} style={[styles.seg, on && styles.segOn]} accessibilityLabel={label}>
      <Text style={[styles.segText, on && styles.segTextOn]}>{label}</Text>
      <View style={[styles.count, on && styles.countOn]}>
        <Text style={[styles.countText, on && { color: colors.carrotDeep }]}>{count}</Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  segment: { flexDirection: 'row', backgroundColor: colors.bgDeep, borderRadius: radius.pill, padding: 4, marginTop: 18, marginBottom: 18 },
  seg: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.card, ...shadow, shadowOpacity: 0.08 },
  segText: { fontSize: 14, fontWeight: '800', color: colors.inkSoft },
  segTextOn: { color: colors.ink },
  count: { minWidth: 22, paddingHorizontal: 6, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.06)', alignItems: 'center', justifyContent: 'center' },
  countOn: { backgroundColor: colors.carrotSoft },
  countText: { fontSize: 12, fontWeight: '800', color: colors.inkSoft },
  empty: { alignItems: 'center', gap: 8, padding: 28, borderRadius: radius.xl, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.line, backgroundColor: 'rgba(255,255,255,0.5)' },
});
