import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, LayoutAnimation, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomInset } from '../lib/layout';
import { Bunny } from '../components/Bunny';
import { BellIcon, Button, Chip, ClockIcon, CloseIcon, MicIcon, PencilIcon, PlusIcon, PressableScale, SparkleIcon, TrashIcon } from '../components/ui';
import { organizeTasks } from '../lib/ai';
import { maskProfanity } from '../lib/contentFilter';
import { formatMinutes, friendlyDue } from '../lib/dates';
import { uid, useStore } from '../store';
import { colors, font, priorityColor, priorityLabel, radius, shadow } from '../theme';
import type { DraftTask, Priority } from '../types';

type EditableTask = Omit<DraftTask, 'steps'> & { key: string; reminder: boolean; steps: { key: string; title: string; minutes: number }[] };

const THINKING_LINES = ['Söylediklerini dinliyorum…', 'Görevleri ayıklıyorum…', 'Küçük adımlara bölüyorum…', 'Neredeyse hazır…'];

export default function ReviewScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { transcript, addTasks } = useStore();
  const [tasks, setTasks] = useState<EditableTask[] | null>(null);
  const [source, setSource] = useState<'ai' | 'local'>('ai');
  const [editing, setEditing] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    if (!transcript) {
      router.dismissTo('/home');
      return;
    }
    let alive = true;
    organizeTasks(transcript).then((res) => {
      if (!alive) return;
      setSource(res.source);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setTasks(
        res.tasks.map((t) => ({
          ...t,
          key: uid(),
          reminder: !!t.reminderTime,
          steps: t.steps.map((s) => ({ ...s, key: uid() })),
        })),
      );
    });
    return () => {
      alive = false;
    };
  }, [transcript]);

  if (!tasks) return <Thinking />;

  const update = (key: string, patch: Partial<EditableTask>) => setTasks((ts) => ts!.map((t) => (t.key === key ? { ...t, ...patch } : t)));
  const remove = (key: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTasks((ts) => ts!.filter((t) => t.key !== key));
  };
  const addEmpty = () => {
    const key = uid();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTasks((ts) => [
      ...ts!,
      { key, title: '', emoji: '✨', priority: 'medium', dueDate: null, reminderTime: null, reminder: false, steps: [{ key: uid(), title: '', minutes: 5 }] },
    ]);
    setEditing(key);
  };

  const save = () => {
    const clean = tasks
      .map((t) => ({ ...t, title: t.title.trim(), steps: t.steps.filter((s) => s.title.trim()) }))
      .filter((t) => t.title);
    addTasks(
      clean.map((t) => ({
        title: t.title,
        emoji: t.emoji,
        priority: t.priority,
        dueDate: t.dueDate,
        reminderTime: t.reminder ? t.reminderTime ?? '09:00' : null,
        steps: t.steps.length ? t.steps.map((s) => ({ title: s.title.trim(), minutes: s.minutes })) : [{ title: t.title, minutes: 10 }],
      })),
    );
    router.dismissTo('/home');
  };

  const totalSteps = tasks.reduce((a, t) => a + t.steps.length, 0);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 12, paddingBottom: bottomInset + 130 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.topBar}>
          <PressableScale onPress={() => router.dismissTo('/home')} style={styles.iconBtn} accessibilityLabel="Vazgeç">
            <CloseIcon />
          </PressableScale>
          <Chip
            label={source === 'ai' ? 'Yapay zeka düzenledi' : 'Çevrimdışı düzenleme'}
            icon={<SparkleIcon size={14} color={source === 'ai' ? colors.lilac : colors.inkFaint} />}
            bg={source === 'ai' ? colors.lilacSoft : colors.bgDeep}
            color={source === 'ai' ? '#6B5BD6' : colors.inkSoft}
          />
        </View>

        <View style={styles.hero}>
          <Bunny size={92} mood="happy" />
          <View style={{ flex: 1 }}>
            <Text style={font.h1}>Planın hazır!</Text>
            <Text style={[font.body, { color: colors.inkSoft }]}>
              {tasks.length} görev, {totalSteps} küçük adım. Göz at, istediğini değiştir.
            </Text>
          </View>
        </View>

        <PressableScale onPress={() => setShowTranscript((s) => !s)} haptic={false} style={styles.transcriptToggle}>
          <Text style={font.small}>{showTranscript ? '▾' : '▸'} Söylediklerin</Text>
        </PressableScale>
        {showTranscript && <Text style={styles.transcript}>“{maskProfanity(transcript)}”</Text>}

        <View style={{ gap: 14, marginTop: 8 }}>
          {tasks.map((t, i) => (
            <ReviewCard
              key={t.key}
              index={i}
              task={t}
              editing={editing === t.key}
              onEdit={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setEditing((e) => (e === t.key ? null : t.key));
              }}
              onChange={(patch) => update(t.key, patch)}
              onDelete={() => remove(t.key)}
            />
          ))}
        </View>

        {tasks.length === 0 && (
          <Text style={[font.body, { textAlign: 'center', color: colors.inkSoft, marginVertical: 24 }]}>Hiç görev kalmadı. Yeni bir tane ekleyebilir ya da tekrar söyleyebilirsin.</Text>
        )}

        <PressableScale onPress={addEmpty} style={styles.addTask}>
          <PlusIcon />
          <Text style={[font.h3, { color: colors.carrotDeep }]}>Görev ekle</Text>
        </PressableScale>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: bottomInset + 16 }]}>
        <PressableScale onPress={() => router.replace('/voice')} style={styles.againBtn} accessibilityLabel="Tekrar söyle">
          <MicIcon size={22} color={colors.ink} />
        </PressableScale>
        <Button title="Planı kaydet" onPress={save} disabled={tasks.length === 0} style={{ flex: 1 }} />
      </View>
    </KeyboardAvoidingView>
  );
}

function ReviewCard({
  task,
  index,
  editing,
  onEdit,
  onChange,
  onDelete,
}: {
  task: EditableTask;
  index: number;
  editing: boolean;
  onEdit: () => void;
  onChange: (p: Partial<EditableTask>) => void;
  onDelete: () => void;
}) {
  const appear = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: 420, delay: index * 110, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  }, [appear, index]);

  const total = task.steps.reduce((a, s) => a + (Number(s.minutes) || 0), 0);
  const due = friendlyDue(task.dueDate);
  const cyclePriority = () => {
    const order: Priority[] = ['low', 'medium', 'high'];
    onChange({ priority: order[(order.indexOf(task.priority) + 1) % 3] });
  };
  const setStep = (key: string, patch: Partial<{ title: string; minutes: number }>) =>
    onChange({ steps: task.steps.map((s) => (s.key === key ? { ...s, ...patch } : s)) });

  return (
    <Animated.View
      style={[
        styles.card,
        editing && styles.cardEditing,
        { opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] },
      ]}
    >
      <View style={styles.cardHead}>
        <View style={styles.emoji}>
          <Text style={{ fontSize: 22 }}>{task.emoji}</Text>
        </View>
        {editing ? (
          <TextInput value={task.title} onChangeText={(title) => onChange({ title })} placeholder="Görev adı" placeholderTextColor={colors.inkFaint} style={styles.titleInput} autoFocus={!task.title} />
        ) : (
          <Text style={[font.h3, { flex: 1 }]}>{task.title}</Text>
        )}
        <PressableScale onPress={onEdit} style={[styles.roundBtn, editing && { backgroundColor: colors.carrot }]} accessibilityLabel="Düzenle">
          {editing ? <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Tamam</Text> : <PencilIcon />}
        </PressableScale>
      </View>

      <View style={styles.chips}>
        <PressableScale onPress={cyclePriority} haptic>
          <Chip label={priorityLabel[task.priority]} icon={<View style={[styles.dot, { backgroundColor: priorityColor[task.priority] }]} />} />
        </PressableScale>
        {due && <Chip label={due} bg={colors.skySoft} color="#2F7FB0" />}
        <Chip label={`~${formatMinutes(total)}`} icon={<ClockIcon size={12} />} />
        <PressableScale onPress={() => onChange({ reminder: !task.reminder, reminderTime: task.reminderTime ?? '09:00' })}>
          <Chip
            label={task.reminder ? `Hatırlat ${task.reminderTime ?? '09:00'}` : 'Hatırlatma yok'}
            icon={<BellIcon size={12} color={task.reminder ? colors.carrotDeep : colors.inkFaint} />}
            bg={task.reminder ? colors.carrotSoft : colors.bgDeep}
            color={task.reminder ? colors.carrotDeep : colors.inkFaint}
          />
        </PressableScale>
      </View>

      <View style={styles.steps}>
        {task.steps.map((s, i) => (
          <View key={s.key} style={styles.stepRow}>
            <View style={styles.stepNum}>
              <Text style={styles.stepNumText}>{i + 1}</Text>
            </View>
            {editing ? (
              <>
                <TextInput value={s.title} onChangeText={(title) => setStep(s.key, { title })} placeholder="Küçük bir adım" placeholderTextColor={colors.inkFaint} style={styles.stepInput} />
                <TextInput
                  value={String(s.minutes)}
                  onChangeText={(v) => setStep(s.key, { minutes: Math.min(240, parseInt(v.replace(/\D/g, '') || '0', 10)) })}
                  keyboardType="number-pad"
                  style={styles.minInput}
                />
                <Text style={font.small}>dk</Text>
                <PressableScale onPress={() => onChange({ steps: task.steps.filter((x) => x.key !== s.key) })} style={styles.stepDel} accessibilityLabel="Adımı sil">
                  <CloseIcon size={14} color={colors.inkSoft} />
                </PressableScale>
              </>
            ) : (
              <>
                <Text style={[font.body, { flex: 1 }]}>{s.title}</Text>
                <Text style={font.small}>{s.minutes} dk</Text>
              </>
            )}
          </View>
        ))}
      </View>

      {editing && (
        <View style={styles.editFooter}>
          <PressableScale onPress={() => onChange({ steps: [...task.steps, { key: uid(), title: '', minutes: 5 }] })} style={styles.footerBtn}>
            <PlusIcon size={16} />
            <Text style={[font.small, { color: colors.carrotDeep }]}>Adım ekle</Text>
          </PressableScale>
          <PressableScale onPress={onDelete} style={styles.footerBtn}>
            <TrashIcon size={16} color={colors.danger} />
            <Text style={[font.small, { color: colors.danger }]}>Görevi sil</Text>
          </PressableScale>
        </View>
      )}
    </Animated.View>
  );
}

function Thinking() {
  const insets = useSafeAreaInsets();
  const [line, setLine] = useState(0);
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const t = setInterval(() => setLine((l) => Math.min(l + 1, THINKING_LINES.length - 1)), 1300);
    const loops = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(d, { toValue: 1, duration: 320, useNativeDriver: true }),
          Animated.timing(d, { toValue: 0, duration: 320, useNativeDriver: true }),
          Animated.delay((2 - i) * 160),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => {
      clearInterval(t);
      loops.forEach((l) => l.stop());
    };
  }, [dots]);

  return (
    <View style={[styles.thinking, { paddingTop: insets.top }]}>
      <View style={styles.thoughtBubble}>
        {dots.map((d, i) => (
          <Animated.View key={i} style={[styles.thoughtDot, { transform: [{ translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] }]} />
        ))}
      </View>
      <Bunny size={170} mood="thinking" />
      <Text style={[font.h2, { marginTop: 24, textAlign: 'center' }]}>{THINKING_LINES[line]}</Text>
      <Text style={[font.body, { color: colors.inkSoft, marginTop: 6, textAlign: 'center' }]}>Pofuduk her işi minik adımlara ayırıyor</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', ...shadow, shadowOpacity: 0.06 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 8 },
  transcriptToggle: { paddingVertical: 6 },
  transcript: { ...font.body, color: colors.inkSoft, fontStyle: 'italic', backgroundColor: colors.bgDeep, padding: 14, borderRadius: radius.md },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, ...shadow, shadowOpacity: 0.07, borderWidth: 2, borderColor: 'transparent' },
  cardEditing: { borderColor: colors.carrotSoft },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emoji: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.bgDeep, alignItems: 'center', justifyContent: 'center' },
  titleInput: { flex: 1, minWidth: 0, ...font.h3, borderBottomWidth: 2, borderColor: colors.carrotSoft, paddingVertical: 6 },
  roundBtn: { minWidth: 38, height: 38, paddingHorizontal: 10, borderRadius: 19, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  steps: { marginTop: 12, gap: 2 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 },
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.carrotSoft, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { fontSize: 12, fontWeight: '800', color: colors.carrotDeep },
  stepInput: { flex: 1, minWidth: 0, ...font.body, backgroundColor: colors.bg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  minInput: { width: 44, flexShrink: 0, ...font.body, textAlign: 'center', backgroundColor: colors.bg, borderRadius: 10, paddingVertical: 8 },
  stepDel: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgDeep },
  editFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderColor: colors.line },
  footerBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6 },
  addTask: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16, padding: 16, borderRadius: radius.lg, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.carrotSoft },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 14, backgroundColor: colors.bg, borderTopWidth: 1, borderColor: colors.line },
  againBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  thinking: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  thoughtBubble: { flexDirection: 'row', gap: 6, backgroundColor: colors.card, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.pill, marginBottom: -6, marginLeft: 110, ...shadow, shadowOpacity: 0.08 },
  thoughtDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.lilac },
});
