import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useBottomInset } from '../lib/layout';
import { askWebNotificationPermission } from '../lib/notifications';
import { combine, formatReminder, hhmm, nextDays, quickPresets, roundUp } from '../lib/reminders';
import { toISODate } from '../lib/dates';
import { colors, font, radius } from '../theme';
import { BellIcon, Button, PressableScale } from './ui';

const TIMES = ['08:00', '09:00', '12:30', '15:00', '18:00', '19:00', '21:00'];

/**
 * Alttan açılan hızlı hatırlatma seçici.
 * Hazır seçenekler (1 saat sonra, bu akşam…), gün ve saat seçimi, ±15 dk ince ayar.
 */
export function ReminderPicker({
  visible,
  value,
  taskTitle,
  onClose,
  onSave,
}: {
  visible: boolean;
  value: string | null | undefined;
  taskTitle: string;
  onClose: () => void;
  onSave: (at: string | null) => void;
}) {
  const bottom = useBottomInset();
  const initial = () => {
    const base = value ? new Date(value) : roundUp(new Date(Date.now() + 60 * 60000));
    return { day: toISODate(base), time: hhmm(base) };
  };
  const [day, setDay] = useState(initial().day);
  const [time, setTime] = useState(initial().time);

  useEffect(() => {
    if (!visible) return;
    const i = initial();
    setDay(i.day);
    setTime(i.time);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, value]);

  const days = useMemo(() => nextDays(7), [visible]);
  const presets = useMemo(() => quickPresets(), [visible]);
  const at = combine(day, time);
  const past = at.getTime() <= Date.now();

  const nudge = (min: number) => {
    const d = new Date(at.getTime() + min * 60000);
    setDay(toISODate(d));
    setTime(hhmm(d));
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={[styles.sheet, { paddingBottom: bottom + 16 }]}>
        <View style={styles.handle} />
        <View style={styles.head}>
          <BellIcon size={20} color={colors.carrotDeep} />
          <Text style={font.h2}>Ne zaman hatırlatayım?</Text>
        </View>
        <Text style={[font.small, { marginBottom: 14 }]} numberOfLines={1}>
          {taskTitle}
        </Text>

        <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
          <Text style={styles.label}>Hızlı seç</Text>
          <View style={styles.wrap}>
            {presets.map((p) => (
              <PressableScale
                key={p.label}
                onPress={() => {
                  askWebNotificationPermission();
                  onSave(p.at.toISOString());
                  onClose();
                }}
                style={styles.preset}
              >
                <Text style={styles.presetText}>{p.label}</Text>
                <Text style={styles.presetSub}>{formatReminder(p.at.toISOString())}</Text>
              </PressableScale>
            ))}
          </View>

          <Text style={styles.label}>Gün</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {days.map((d) => {
              const on = d.iso === day;
              return (
                <PressableScale key={d.iso} onPress={() => setDay(d.iso)} style={[styles.dayChip, on && styles.on]}>
                  <Text style={[styles.dayText, on && styles.onText]}>{d.label}</Text>
                  <Text style={[styles.daySub, on && styles.onText]}>{d.sub}</Text>
                </PressableScale>
              );
            })}
          </ScrollView>

          <Text style={styles.label}>Saat</Text>
          <View style={styles.wrap}>
            {TIMES.map((t) => {
              const on = t === time;
              return (
                <PressableScale key={t} onPress={() => setTime(t)} style={[styles.timeChip, on && styles.on]}>
                  <Text style={[styles.timeText, on && styles.onText]}>{t}</Text>
                </PressableScale>
              );
            })}
          </View>

          <View style={styles.fine}>
            <PressableScale onPress={() => nudge(-15)} style={styles.nudge} accessibilityLabel="15 dakika önce">
              <Text style={styles.nudgeText}>−15 dk</Text>
            </PressableScale>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={styles.big}>{time}</Text>
              <Text style={[font.small, past && { color: colors.danger }]}>{past ? 'Bu saat geçti' : formatReminder(at.toISOString())}</Text>
            </View>
            <PressableScale onPress={() => nudge(15)} style={styles.nudge} accessibilityLabel="15 dakika sonra">
              <Text style={styles.nudgeText}>+15 dk</Text>
            </PressableScale>
          </View>
        </ScrollView>

        <View style={styles.actions}>
          {value ? (
            <Button
              title="Kaldır"
              variant="secondary"
              onPress={() => {
                onSave(null);
                onClose();
              }}
              style={{ flex: 1, minHeight: 54 }}
            />
          ) : (
            <Button title="Vazgeç" variant="secondary" onPress={onClose} style={{ flex: 1, minHeight: 54 }} />
          )}
          <Button
            title="Hatırlat"
            icon={<BellIcon size={16} color="#fff" />}
            disabled={past}
            onPress={() => {
              askWebNotificationPermission();
              onSave(at.toISOString());
              onClose();
            }}
            style={{ flex: 1.4, minHeight: 54 }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(30,20,40,0.45)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, maxWidth: 560, width: '100%', alignSelf: 'center' },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.line, marginBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { ...font.tiny, marginTop: 14, marginBottom: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preset: { backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 2, borderColor: colors.line },
  presetText: { fontSize: 15, fontWeight: '800', color: colors.ink },
  presetSub: { fontSize: 12, fontWeight: '600', color: colors.inkSoft, marginTop: 2 },
  dayChip: { backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center', borderWidth: 2, borderColor: colors.line, minWidth: 74 },
  dayText: { fontSize: 14, fontWeight: '800', color: colors.ink },
  daySub: { fontSize: 11, fontWeight: '600', color: colors.inkSoft, marginTop: 1 },
  timeChip: { backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 2, borderColor: colors.line },
  timeText: { fontSize: 15, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  on: { backgroundColor: colors.carrot, borderColor: colors.carrot },
  onText: { color: '#fff' },
  fine: { flexDirection: 'row', alignItems: 'center', marginTop: 16, backgroundColor: colors.card, borderRadius: radius.lg, padding: 12 },
  nudge: { backgroundColor: colors.bgDeep, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 10 },
  nudgeText: { fontSize: 14, fontWeight: '800', color: colors.inkSoft },
  big: { fontSize: 30, fontWeight: '800', color: colors.ink, fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
});

/** Görev kartındaki hatırlatma düğmesi: "🔔 Yarın 10:00" ya da "Hatırlatma ekle" */
export function ReminderChip({ value, onPress, dark }: { value: string | null | undefined; onPress: () => void; dark?: boolean }) {
  const set = !!value;
  return (
    <PressableScale onPress={onPress} style={[chip.box, set ? chip.on : dark ? chip.offDark : chip.off]} accessibilityLabel={set ? 'Hatırlatmayı değiştir' : 'Hatırlatma ekle'}>
      <BellIcon size={14} color={set ? colors.carrotDeep : colors.inkSoft} />
      <Text style={[chip.text, { color: set ? colors.carrotDeep : colors.inkSoft }]}>{set ? formatReminder(value!) : 'Hatırlatma ekle'}</Text>
    </PressableScale>
  );
}

const chip = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, alignSelf: 'flex-start' },
  on: { backgroundColor: colors.carrotSoft },
  off: { backgroundColor: colors.bgDeep, borderWidth: 1.5, borderColor: colors.line, borderStyle: 'dashed' },
  offDark: { backgroundColor: colors.bgDeep },
  text: { fontSize: 13, fontWeight: '800' },
});
