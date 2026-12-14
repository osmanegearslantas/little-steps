import { dict, getLang } from '../i18n';
/**
 * Hatırlatmaları bildirime çevirir.
 *
 * iPhone/Android uygulaması: expo-notifications ile gerçek sistem bildirimi
 *   (uygulama kapalıyken / telefon kilitliyken de gelir). İlk hatırlatmada izin istenir.
 * Web: uygulama açıkken zamanı gelince ekranın üstünde hatırlatma kartı çıkar;
 *   tarayıcı destekliyorsa ve izin verildiyse sistem bildirimi de gösterilir.
 */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Task } from '../types';

const IS_NATIVE = Platform.OS === 'ios' || Platform.OS === 'android';

if (IS_NATIVE) {
  // Uygulama açıkken de bildirim banner'ı göster
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export const firstOpenStep = (t: Task) => t.steps.find((s) => !s.done)?.title ?? t.title;

export const reminderBody = (t: Task) => dict().reminders.nextStep(firstOpenStep(t));

/** Zamanı gelmemiş, tamamlanmamış hatırlatmalar */
export const upcoming = (tasks: Task[], now = Date.now()) =>
  tasks.filter((t) => !t.done && t.reminderAt && !t.reminderFired && new Date(t.reminderAt).getTime() > now);

/** Telefonda bildirim izni (iOS'ta "Little Steps ADHD bildirim göndermek istiyor" penceresi) */
async function ensureNativePermission() {
  const s = await Notifications.getPermissionsAsync();
  if (s.granted) return true;
  if (!s.canAskAgain) return false;
  const r = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return r.granted;
}

let lastSignature = '';

/**
 * Görevler değiştikçe çağrılır. Telefonda planlanmış bildirimleri görev listesiyle eşitler.
 * Web'de bir şey planlanmaz (bkz. useReminderWatcher).
 */
export async function syncReminders(tasks: Task[]) {
  if (!IS_NATIVE) return;
  const list = upcoming(tasks);
  // Başlık ve dil de imzada: görev çevrilince bildirim yazısı da yenilensin
  const signature = getLang() + '#' + list.map((t) => `${t.id}@${t.reminderAt}:${t.title}:${firstOpenStep(t)}`).join('|');
  if (signature === lastSignature) return;
  lastSignature = signature;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!list.length || !(await ensureNativePermission())) return;
    for (const t of list) {
      await Notifications.scheduleNotificationAsync({
        content: { title: `${t.emoji} ${t.title}`, body: reminderBody(t), data: { taskId: t.id }, sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(t.reminderAt!) },
      });
    }
  } catch (e) {
    lastSignature = '';
    console.warn('[reminders] bildirim planlanamadı', e);
  }
}

/** Web: tarayıcı sistem bildirimi destekliyorsa izni bir dokunuşla iste (Kaydet/Hatırlat düğmesinde) */
export function askWebNotificationPermission() {
  if (IS_NATIVE || typeof window === 'undefined' || !('Notification' in window)) return;
  try {
    if (Notification.permission === 'default') void Notification.requestPermission();
  } catch {
    // Safari'nin eski sürümleri: önemsiz
  }
}

/** Web: zamanı gelen hatırlatmayı sistem bildirimi olarak da göster (destek ve izin varsa) */
export function showWebNotification(t: Task) {
  if (IS_NATIVE || typeof window === 'undefined' || !('Notification' in window)) return;
  try {
    if (Notification.permission === 'granted') new Notification(`${t.emoji} ${t.title}`, { body: reminderBody(t), tag: t.id });
  } catch {
    // iPhone Safari sekmesinde sistem bildirimi yok; ekrandaki kart yeterli
  }
}

export const IS_NATIVE_PLATFORM = IS_NATIVE;
