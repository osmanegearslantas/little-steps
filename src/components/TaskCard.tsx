import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatMinutes, friendlyDue } from '../lib/dates';
import { formatReminder } from '../lib/reminders';
import { useStore, useT } from '../store';
import { colors, font, priorityColor, radius, shadow } from '../theme';
import type { Task } from '../types';
import { ReminderChip, ReminderPicker } from './ReminderPicker';
import { BellIcon, CheckIcon, ClockIcon, FocusIcon, PressableScale, ProgressBar, TrashIcon } from './ui';

/** Görev kartı: dokununca adımlar açılır; ana sayfada ve Görevlerim'de kullanılır */
export function TaskCard({ task, expanded, onToggle }: { task: Task; expanded: boolean; onToggle: () => void }) {
  const { toggleStep, deleteTask, setReminder, t } = useStore();
  const [picking, setPicking] = useState(false);
  const doneCount = task.steps.filter((s) => s.done).length;
  const total = task.steps.length;
  const minutesLeft = task.steps.filter((s) => !s.done).reduce((a, s) => a + s.minutes, 0);
  const due = friendlyDue(task.dueDate);
  const next = task.steps.find((s) => !s.done);

  return (
    <View style={[styles.card, task.done && { opacity: 0.6 }]}>
      <View style={styles.headRow}>
      <PressableScale onPress={onToggle} haptic={false} style={[styles.cardTop, { flex: 1 }]}>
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
              {t.common.steps(doneCount, total)}
            </Text>
            {!task.done && minutesLeft > 0 && (
              <View style={styles.metaItem}>
                <ClockIcon />
                <Text style={font.small}>{formatMinutes(minutesLeft)}</Text>
              </View>
            )}
            {due && (
              <Text style={[font.small, due.kind === 'overdue' && { color: colors.danger }, due.kind === 'today' && { color: colors.carrotDeep }]}>· {due.label}</Text>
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
        {!task.done && <FocusButton taskId={task.id} />}
      </View>

      <View style={{ marginTop: 12 }}>
        <ProgressBar value={total ? doneCount / total : 0} color={task.done ? colors.leaf : colors.carrot} height={6} />
      </View>

      {!expanded && next && !task.done && (
        <PressableScale onPress={() => toggleStep(task.id, next.id)} style={styles.nextStep}>
          <View style={styles.checkbox} />
          <Text style={[font.body, { flex: 1 }]} numberOfLines={1}>
            <Text style={{ color: colors.inkSoft }}>{t.taskCard.next}</Text>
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
              <Text style={font.small}>{t.common.min(s.minutes)}</Text>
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
            <Text style={font.small}>{t.taskCard.deleteTask}</Text>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

/** Bu görev için Odak Mod'u açar (süre seçme ekranı) */
function FocusButton({ taskId }: { taskId: string }) {
  const t = useT();
  return (
    <PressableScale
      onPress={() => router.push({ pathname: '/focus-session', params: { id: taskId } })}
      style={styles.focusBtn}
      accessibilityLabel={t.taskCard.focusA11y}
    >
      <FocusIcon size={20} color="#fff" />
      <Text style={styles.focusText} numberOfLines={1} adjustsFontSizeToFit>
        {t.taskCard.focus}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  focusBtn: { alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.carrot, borderRadius: 16, width: 62, height: 56, paddingHorizontal: 3 },
  focusText: { color: '#fff', fontWeight: '800', fontSize: 12 },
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
});
