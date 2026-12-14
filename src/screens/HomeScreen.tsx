import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, Platform, ScrollView, StyleSheet, Text, UIManager, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomInset } from '../lib/layout';
import { formatReminder } from '../lib/reminders';
import { ReminderChip, ReminderPicker } from '../components/ReminderPicker';
import { PushNudge, PushSetupSheet, usePushStatus } from '../components/PushSetup';
import { Bunny, BunnyMood } from '../components/Bunny';
import { BellIcon, CarrotIcon, CheckIcon, Chip, ClockIcon, MicIcon, PressableScale, ProgressBar, TrashIcon, UserIcon } from '../components/ui';
import { formatMinutes, friendlyDue, greeting, longToday } from '../lib/dates';
import { startListeningNow } from '../lib/useSpeech';
import { CARROTS_PER_LEVEL, useStore } from '../store';
import { colors, font, priorityColor, radius, shadow } from '../theme';
import type { Task } from '../types';

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { name, tasks, carrotsInLevel, level, lastReward } = useStore();
  const [mood, setMood] = useState<BunnyMood>('idle');
  const [expanded, setExpanded] = useState<string | null>(null);

  // Havuç kazanınca maskot sevinir
  useEffect(() => {
    if (!lastReward) return;
    setMood('happy');
    const t = setTimeout(() => setMood('idle'), 2200);
    return () => clearTimeout(t);
  }, [lastReward]);

  const { open, done } = useMemo(() => {
    const sorted = [...tasks].sort((a, b) => {
      const p = { high: 0, medium: 1, low: 2 };
      return (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || p[a.priority] - p[b.priority] || b.createdAt - a.createdAt;
    });
    return { open: sorted.filter((t) => !t.done), done: sorted.filter((t) => t.done) };
  }, [tasks]);

  const remaining = CARROTS_PER_LEVEL - carrotsInLevel;

  // Web: hatırlatma var ama telefon bildirimi kapalıysa öneri kartı
  const push = usePushStatus();
  const [pushSheet, setPushSheet] = useState(false);
  const [nudgeHidden, setNudgeHidden] = useState(() => typeof localStorage !== 'undefined' && localStorage.getItem(NUDGE_KEY) === '1');
  const hasUpcoming = tasks.some((t) => !t.done && t.reminderAt && !t.reminderFired);
  const showNudge = hasUpcoming && !nudgeHidden && (push.status === 'needs-install' || push.status === 'available');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: bottomInset + 140 }]}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={font.small}>{longToday()}</Text>
            <Text style={styles.hello}>
              {greeting()}
              {name ? `, ${name}` : ''} 👋
            </Text>
          </View>
          <View style={styles.carrotPill}>
            <CarrotIcon size={20} />
            <Text style={styles.carrotPillText}>{carrotsInLevel}</Text>
          </View>
          <PressableScale onPress={() => router.push('/profile')} style={styles.profileBtn} accessibilityLabel="Profil">
            {name ? <Text style={styles.profileInitial}>{name.trim().charAt(0).toLocaleUpperCase('tr')}</Text> : <UserIcon size={20} color={colors.carrotDeep} />}
          </PressableScale>
        </View>

        {/* Mascot card */}
        <LinearGradient colors={['#FFD9BC', '#FFEBDB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mascotCard}>
          <View style={styles.mascotWrap}>
            <Bunny size={112} mood={mood} />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={font.tiny}>SEVİYE {level} · TAVŞAN</Text>
            <Text style={styles.mascotName}>Pofuduk</Text>
            <View style={styles.carrotRow}>
              <CarrotIcon size={16} />
              <Text style={styles.carrotCount}>
                {carrotsInLevel} <Text style={{ color: colors.inkSoft }}>/ {CARROTS_PER_LEVEL}</Text>
              </Text>
            </View>
            <ProgressBar value={carrotsInLevel / CARROTS_PER_LEVEL} track="rgba(255,255,255,0.7)" />
            <Text style={styles.mascotHint}>
              {open.length === 0 ? 'Pofuduk acıktı! Bir görev ekleyelim mi?' : `Yeni arkadaşa ${remaining} havuç kaldı`}
            </Text>
          </View>
        </LinearGradient>

        {/* Tasks */}
        {showNudge && (
          <View style={{ marginTop: -10, marginBottom: 22 }}>
            <PushNudge
              onOpen={() => setPushSheet(true)}
              onDismiss={() => {
                localStorage.setItem(NUDGE_KEY, '1');
                setNudgeHidden(true);
              }}
            />
          </View>
        )}

        <View style={styles.sectionHead}>
          <Text style={font.h2}>Küçük adımların</Text>
          {open.length > 0 && <Chip label={`${open.length} görev`} bg={colors.carrotSoft} color={colors.carrotDeep} />}
        </View>

        {open.length === 0 && done.length === 0 && <EmptyState />}

        <View style={{ gap: 12 }}>
          {open.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              expanded={expanded === t.id}
              onToggle={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setExpanded((e) => (e === t.id ? null : t.id));
              }}
            />
          ))}
        </View>

        {done.length > 0 && (
          <>
            <Text style={[font.h3, { marginTop: 28, marginBottom: 10, color: colors.inkSoft }]}>Tamamlananlar 🎉</Text>
            <View style={{ gap: 10 }}>
              {done.map((t) => (
                <TaskCard key={t.id} task={t} expanded={expanded === t.id} onToggle={() => setExpanded((e) => (e === t.id ? null : t.id))} />
              ))}
            </View>
          </>
        )}
      </ScrollView>

      <RewardToast trigger={lastReward} />

      {/* Floating mic */}
      <PushSetupSheet
        visible={pushSheet}
        onClose={() => {
          setPushSheet(false);
          push.refresh();
        }}
      />
      <View style={[styles.fabWrap, { paddingBottom: bottomInset + 18 }]} pointerEvents="box-none">
        <LinearGradient colors={['rgba(255,248,239,0)', colors.bg]} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <MicFab
          onPress={() => {
            // Tarayıcıda / claude.ai'de: dinlemeyi bu dokunuşun içinde başlat (izin penceresi için),
            // ses ekranı açılır açılmaz konuşulanlar yazılmaya başlasın. Telefonda izin ses ekranında sorulur.
            startListeningNow();
            router.push('/voice');
          }}
        />
        <Text style={styles.fabLabel}>Aklındakileri söyle</Text>
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.empty}>
      <Text style={{ fontSize: 40 }}>🌱</Text>
      <Text style={[font.h3, { textAlign: 'center' }]}>Burası henüz boş</Text>
      <Text style={[font.small, { textAlign: 'center', lineHeight: 19 }]}>
        Aşağıdaki mikrofona dokun ve aklındaki her şeyi söyle.{'\n'}Düzenlemeyi ve küçük adımlara bölmeyi ben yaparım.
      </Text>
    </View>
  );
}

function TaskCard({ task, expanded, onToggle }: { task: Task; expanded: boolean; onToggle: () => void }) {
  const { toggleStep, deleteTask, setReminder } = useStore();
  const [picking, setPicking] = useState(false);
  const doneCount = task.steps.filter((s) => s.done).length;
  const total = task.steps.length;
  const minutesLeft = task.steps.filter((s) => !s.done).reduce((a, s) => a + s.minutes, 0);
  const due = friendlyDue(task.dueDate);
  const next = task.steps.find((s) => !s.done);

  return (
    <View style={[styles.card, task.done && { opacity: 0.6 }]}>
      <PressableScale onPress={onToggle} haptic={false} style={styles.cardTop}>
        <View style={[styles.emoji, { backgroundColor: task.done ? colors.leafSoft : colors.bgDeep }]}>
          <Text style={{ fontSize: 22 }}>{task.done ? '✅' : task.emoji}</Text>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[font.h3, task.done && { textDecorationLine: 'line-through' }]} numberOfLines={2}>
            {task.title}
          </Text>
          <View style={styles.metaRow}>
            <View style={[styles.prioDot, { backgroundColor: priorityColor[task.priority] }]} />
            <Text style={font.small}>
              {doneCount}/{total} adım
            </Text>
            {!task.done && minutesLeft > 0 && (
              <View style={styles.metaItem}>
                <ClockIcon />
                <Text style={font.small}>{formatMinutes(minutesLeft)}</Text>
              </View>
            )}
            {due && (
              <Text style={[font.small, due === 'Gecikti' && { color: colors.danger }, due === 'Bugün' && { color: colors.carrotDeep }]}>· {due}</Text>
            )}
            {task.reminderAt && !task.done && (
              <View style={styles.metaItem}>
                <BellIcon size={13} color={task.reminderFired ? colors.inkFaint : colors.carrotDeep} />
                <Text style={[font.small, { color: task.reminderFired ? colors.inkFaint : colors.carrotDeep }]}>{formatReminder(task.reminderAt)}</Text>
              </View>
            )}
          </View>
        </View>
      </PressableScale>

      <View style={{ marginTop: 12 }}>
        <ProgressBar value={total ? doneCount / total : 0} color={task.done ? colors.leaf : colors.carrot} height={6} />
      </View>

      {!expanded && next && !task.done && (
        <PressableScale onPress={() => toggleStep(task.id, next.id)} style={styles.nextStep}>
          <View style={styles.checkbox} />
          <Text style={[font.body, { flex: 1 }]} numberOfLines={1}>
            <Text style={{ color: colors.inkSoft }}>Sıradaki: </Text>
            {next.title}
          </Text>
        </PressableScale>
      )}

      {expanded && (
        <View style={{ marginTop: 10, gap: 2 }}>
          {task.steps.map((s) => (
            <PressableScale key={s.id} onPress={() => toggleStep(task.id, s.id)} style={styles.stepRow}>
              <View style={[styles.checkbox, s.done && styles.checkboxOn]}>{s.done && <CheckIcon size={14} />}</View>
              <Text style={[font.body, { flex: 1 }, s.done && { color: colors.inkFaint, textDecorationLine: 'line-through' }]}>{s.title}</Text>
              <Text style={font.small}>{s.minutes} dk</Text>
            </PressableScale>
          ))}
          {!task.done && (
            <View style={{ marginTop: 6 }}>
              <ReminderChip value={task.reminderFired ? null : task.reminderAt} onPress={() => setPicking(true)} />
            </View>
          )}
          <ReminderPicker
            visible={picking}
            value={task.reminderFired ? null : task.reminderAt}
            taskTitle={task.title}
            onClose={() => setPicking(false)}
            onSave={(at) => setReminder(task.id, at)}
          />
          <PressableScale onPress={() => deleteTask(task.id)} style={styles.deleteRow}>
            <TrashIcon size={16} />
            <Text style={font.small}>Görevi sil</Text>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

function MicFab({ onPress }: { onPress: () => void }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 2000, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.fabPulse,
          { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) }] },
        ]}
      />
      <PressableScale onPress={onPress} style={styles.fab} accessibilityLabel="Sesli görev ekle">
        <MicIcon size={34} />
      </PressableScale>
    </View>
  );
}

function RewardToast({ trigger }: { trigger: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger) return;
    v.setValue(0);
    Animated.sequence([
      Animated.spring(v, { toValue: 1, useNativeDriver: true, bounciness: 12 }),
      Animated.delay(1600),
      Animated.timing(v, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start();
  }, [trigger, v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] },
      ]}
    >
      <CarrotIcon size={26} />
      <Text style={styles.toastText}>+1 havuç! Pofuduk çok mutlu</Text>
    </Animated.View>
  );
}

const NUDGE_KEY = 'little-steps/push-nudge-hidden';

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  hello: { ...font.h1, fontSize: 26, marginTop: 2 },
  carrotPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, ...shadow, shadowOpacity: 0.08 },
  profileBtn: { width: 42, height: 42, borderRadius: 21, marginLeft: 8, backgroundColor: colors.carrotSoft, alignItems: 'center', justifyContent: 'center' },
  profileInitial: { fontSize: 18, fontWeight: '800', color: colors.carrotDeep },
  carrotPillText: { fontSize: 16, fontWeight: '800', color: colors.carrotDeep },
  mascotCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.xl, padding: 18, gap: 14, marginBottom: 26 },
  mascotWrap: { width: 112, alignItems: 'center' },
  mascotName: { ...font.h2, marginTop: -2 },
  carrotRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  carrotCount: { fontSize: 15, fontWeight: '800', color: colors.ink },
  mascotHint: { ...font.small, fontSize: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  empty: { alignItems: 'center', gap: 8, padding: 28, borderRadius: radius.xl, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.line, backgroundColor: 'rgba(255,255,255,0.5)' },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, ...shadow, shadowOpacity: 0.07 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emoji: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  prioDot: { width: 8, height: 8, borderRadius: 4 },
  nextStep: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, backgroundColor: colors.bg, borderRadius: radius.md, padding: 12 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  checkbox: { width: 24, height: 24, borderRadius: 8, borderWidth: 2.5, borderColor: colors.carrot, alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: colors.leaf, borderColor: colors.leaf },
  deleteRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', paddingTop: 8 },
  fabWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingTop: 40 },
  fab: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.carrot, alignItems: 'center', justifyContent: 'center', ...shadow, shadowColor: colors.carrotDeep, shadowOpacity: 0.4, shadowRadius: 18 },
  fabPulse: { position: 'absolute', width: 76, height: 76, borderRadius: 38, backgroundColor: colors.carrot },
  fabLabel: { ...font.small, marginTop: 10, color: colors.ink },
  toast: { position: 'absolute', top: 60, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.ink, paddingHorizontal: 18, paddingVertical: 12, borderRadius: radius.pill },
  toastText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
