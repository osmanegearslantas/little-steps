import React, { useEffect, useMemo, useState } from 'react';
import { useT } from '../store';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useBottomInset } from '../lib/layout';
import { askWebNotificationPermission } from '../lib/notifications';
import { combine, dayWheel, formatReminder, quickPresets, roundUp } from '../lib/reminders';
import { colors, font, radius } from '../theme';
import { BellIcon, Button, PressableScale } from './ui';
import { Wheel } from './Wheel';

const p2 = (n: number) => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, i) => p2(i));
const MINUTES = Array.from({ length: 60 }, (_, i) => p2(i));
const DAY_COUNT = 730; // 2 yıl ileriye kadar

/**
 * Alttan açılan hızlı hatırlatma seçici.
 * Hazır seçenekler (1 saat sonra, bu akşam…) + sürgülü gün / saat / dakika çarkları.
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
  const t = useT();
  const days = useMemo(() => dayWheel(DAY_COUNT), [visible, t]);
  const presets = useMemo(() => quickPresets(), [visible, t]);

  const initial = () => {
    const base = value ? new Date(value) : roundUp(new Date(Date.now() + 60 * 60000), 5);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const day = new Date(base);
    day.setHours(0, 0, 0, 0);
    const diff = Math.round((day.getTime() - today.getTime()) / 86400000);
    return { day: Math.max(0, Math.min(DAY_COUNT - 1, diff)), hour: base.getHours(), minute: base.getMinutes() };
  };
  const [day, setDay] = useState(() => initial().day);
  const [hour, setHour] = useState(() => initial().hour);
  const [minute, setMinute] = useState(() => initial().minute);

  useEffect(() => {
    if (!visible) return;
    const i = initial();
    setDay(i.day);
    setHour(i.hour);
    setMinute(i.minute);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, value]);

  const at = combine(days[day].iso, `${p2(hour)}:${p2(minute)}`);
  const past = at.getTime() <= Date.now();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t.common.close} />
      <View style={[styles.sheet, { paddingBottom: bottom + 16 }]}>
        <View style={styles.handle} />
        <View style={styles.head}>
          <BellIcon size={20} color={colors.carrotDeep} />
          <Text style={font.h2}>{t.reminders.when}</Text>
        </View>
        <Text style={[font.small, { marginBottom: 14 }]} numberOfLines={1}>
          {taskTitle}
        </Text>

        <Text style={styles.label}>{t.reminders.quick}</Text>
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

        <Text style={styles.label}>{t.reminders.orScroll}</Text>
        <View style={styles.wheels}>
          <Wheel label={t.reminders.day} items={days.map((d) => d.label)} index={day} onChange={setDay} flex={2.4} compact />
          <Wheel label={t.reminders.hour} items={HOURS} index={hour} onChange={setHour} />
          <Text style={styles.colon}>:</Text>
          <Wheel label={t.reminders.minute} items={MINUTES} index={minute} onChange={setMinute} />
        </View>
        <Text style={[styles.summary, past && { color: colors.danger }]}>
          {past ? t.reminders.past : `🔔 ${formatReminder(at.toISOString())}`}
        </Text>

        <View style={styles.actions}>
          {value ? (
            <Button
              title={t.reminders.remove}
              variant="secondary"
              onPress={() => {
                onSave(null);
                onClose();
              }}
              style={{ flex: 1, minHeight: 54 }}
            />
          ) : (
            <Button title={t.common.cancel} variant="secondary" onPress={onClose} style={{ flex: 1, minHeight: 54 }} />
          )}
          <Button
            title={t.reminders.remind}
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
  wheels: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: 8, paddingVertical: 6 },
  colon: { fontSize: 20, fontWeight: '800', color: colors.carrotDeep, marginHorizontal: -2 },
  summary: { textAlign: 'center', fontSize: 15, fontWeight: '800', color: colors.carrotDeep, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 16 },
});

/** Görev kartındaki hatırlatma düğmesi: "🔔 Yarın 10:00" ya da "Hatırlatma ekle" */
export function ReminderChip({ value, onPress, dark }: { value: string | null | undefined; onPress: () => void; dark?: boolean }) {
  const set = !!value;
  const t = useT();
  return (
    <PressableScale onPress={onPress} style={[chip.box, set ? chip.on : dark ? chip.offDark : chip.off]} accessibilityLabel={set ? t.reminders.change : t.reminders.add}>
      <BellIcon size={14} color={set ? colors.carrotDeep : colors.inkSoft} />
      <Text style={[chip.text, { color: set ? colors.carrotDeep : colors.inkSoft }]}>{set ? formatReminder(value!) : t.reminders.add}</Text>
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
