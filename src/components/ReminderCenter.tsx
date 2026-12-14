import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IS_NATIVE_PLATFORM, reminderBody, showWebNotification, syncReminders } from '../lib/notifications';
import { formatReminder } from '../lib/reminders';
import { pushStatus, syncPush } from '../lib/webPush';
import { useStore, useT } from '../store';
import { colors, radius, shadow } from '../theme';
import type { Task } from '../types';
import { BellIcon, PressableScale } from './ui';

/** Uygulama kapalıyken kaçırılan hatırlatmalardan en fazla bu kadar eskisini göster */
const MISSED_WINDOW = 12 * 60 * 60 * 1000;

/**
 * Hatırlatmaların beyni: bildirimleri planlar, zamanı geleni işaretler
 * ve web'de ekranın üstünde hatırlatma kartı gösterir.
 */
export function ReminderCenter() {
  const { ready, tasks, markReminderFired } = useStore();
  const [shown, setShown] = useState<Task | null>(null);

  // Telefonda: görevler değişince sistem bildirimlerini yeniden planla
  useEffect(() => {
    if (!ready) return;
    void syncReminders(tasks); // telefon uygulaması
    void syncPush(tasks); // web: bildirimler açıksa sunucuyla eşitle
  }, [ready, tasks]);

  // Zamanı gelen hatırlatmaları yakala
  useEffect(() => {
    if (!ready) return;
    const check = () => {
      const now = Date.now();
      const due = tasks.filter((t) => !t.done && t.reminderAt && !t.reminderFired && new Date(t.reminderAt).getTime() <= now);
      if (!due.length) return;
      due.forEach((t) => markReminderFired(t.id));
      if (IS_NATIVE_PLATFORM) return; // telefon bildirimi zaten gösterdi
      const recent = due.filter((t) => now - new Date(t.reminderAt!).getTime() < MISSED_WINDOW);
      if (!recent.length) return;
      // Web bildirimi açıksa sunucu zaten gönderiyor; aynısını tarayıcıdan tekrar gösterme
      if (pushStatus() !== 'enabled') recent.forEach(showWebNotification);
      setShown(recent[recent.length - 1]);
    };
    check();
    const timer = setInterval(check, 15000);
    return () => clearInterval(timer);
  }, [ready, tasks, markReminderFired]);

  return shown ? <ReminderBanner task={shown} onClose={() => setShown(null)} /> : null;
}

function ReminderBanner({ task, onClose }: { task: Task; onClose: () => void }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(y, { toValue: 1, duration: 380, easing: Easing.out(Easing.back(1.2)), useNativeDriver: true }).start();
  }, [y, task.id]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { top: insets.top + 10, opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [-120, 0] }) }] },
      ]}
    >
      <View style={styles.card} accessibilityRole="alert">
        <View style={styles.icon}>
          <BellIcon size={20} color="#fff" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.kicker}>{t.reminders.kicker(formatReminder(task.reminderAt!))}</Text>
          <Text style={styles.title} numberOfLines={1}>
            {task.emoji} {task.title}
          </Text>
          <Text style={styles.body} numberOfLines={2}>
            {reminderBody(task)}
          </Text>
          <View style={styles.actions}>
            <PressableScale
              onPress={() => {
                onClose();
                router.navigate('/home');
              }}
              style={styles.go}
            >
              <Text style={styles.goText}>{t.common.letsGo}</Text>
            </PressableScale>
            <PressableScale onPress={onClose} style={styles.later}>
              <Text style={styles.laterText}>{t.common.close}</Text>
            </PressableScale>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 1000, alignItems: 'center' },
  card: { flexDirection: 'row', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, width: '100%', maxWidth: 520, ...shadow, shadowOpacity: 0.25, borderWidth: 2, borderColor: colors.carrotSoft },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.carrot, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontSize: 12, fontWeight: '800', color: colors.carrotDeep },
  title: { fontSize: 17, fontWeight: '800', color: colors.ink, marginTop: 2 },
  body: { fontSize: 14, fontWeight: '600', color: colors.inkSoft, marginTop: 2, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  go: { backgroundColor: colors.carrot, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  goText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  later: { backgroundColor: colors.bgDeep, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  laterText: { color: colors.inkSoft, fontWeight: '800', fontSize: 14 },
});
