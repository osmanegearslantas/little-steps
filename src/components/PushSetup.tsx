import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useBottomInset } from '../lib/layout';
import { disablePush, enablePush, pushStatus, sendTestPush, type PushStatus } from '../lib/webPush';
import { useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';
import { BellIcon, Button, CloseIcon, PressableScale } from './ui';

/** Bildirim durumunu takip eden küçük kanca */
export function usePushStatus() {
  const [status, setStatus] = useState<PushStatus>(() => pushStatus());
  const refresh = useCallback(() => setStatus(pushStatus()), []);
  return { status, setStatus, refresh };
}

const STATUS_TEXT: Record<PushStatus, string> = {
  enabled: 'Açık',
  available: 'Kapalı',
  'needs-install': 'Kurulum gerekli',
  denied: 'İzin verilmedi',
  unsupported: 'Desteklenmiyor',
};

export const pushStatusText = (s: PushStatus) => STATUS_TEXT[s];

/**
 * Bildirim kurulum paneli: duruma göre adımları gösterir.
 *  - iPhone Safari'de: Ana Ekrana Ekle adımları
 *  - Ana ekrandan açıldıysa: "Bildirimleri aç" + deneme bildirimi
 */
export function PushSetupSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const bottom = useBottomInset();
  const { tasks } = useStore();
  const { status, setStatus, refresh } = usePushStatus();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      refresh();
      setMessage(null);
    }
  }, [visible, refresh]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch (e) {
      setMessage('Bir sorun oldu: ' + (e instanceof Error ? e.message : 'bilinmeyen hata'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Kapat" />
      <View style={[styles.sheet, { paddingBottom: bottom + 16 }]}>
        <View style={styles.head}>
          <View style={styles.bell}>
            <BellIcon size={20} color="#fff" />
          </View>
          <Text style={[font.h2, { flex: 1 }]}>Telefon bildirimleri</Text>
          <PressableScale onPress={onClose} style={styles.close} accessibilityLabel="Kapat">
            <CloseIcon size={16} />
          </PressableScale>
        </View>
        <Text style={[font.body, { color: colors.inkSoft, marginTop: 6 }]}>
          Hatırlatmaların uygulama kapalıyken ve telefon kilitliyken de gelsin.
        </Text>

        {status === 'needs-install' && (
          <View style={styles.box}>
            <Text style={styles.boxTitle}>iPhone’da 3 adım:</Text>
            <Step n={1} text={'Safari’nin altındaki Paylaş düğmesine bas (yukarı oklu kare).'} />
            <Step n={2} text={'Listeden “Ana Ekrana Ekle”yi seç, sonra “Ekle”ye bas.'} />
            <Step n={3} text={'Ana ekrandaki Little Steps ADHD simgesinden aç ve buraya gelip “Bildirimleri aç”a bas.'} />
            <Text style={styles.note}>
              Not: Ana ekrandaki uygulama, Safari’de eklediğin görevleri göremez. Görevlerini orada yeniden söylemen gerekir.
            </Text>
          </View>
        )}

        {status === 'available' && (
          <View style={styles.box}>
            <Text style={styles.boxText}>Bir dokunuş yeter. iPhone “bildirim göndermek istiyor” diye soracak, “İzin Ver” de.</Text>
            <Button
              title={busy ? 'Açılıyor…' : 'Bildirimleri aç'}
              icon={<BellIcon size={16} color="#fff" />}
              disabled={busy}
              onPress={() =>
                run(async () => {
                  const s = await enablePush(tasks);
                  setStatus(s);
                  if (s === 'enabled') setMessage('Bildirimler açıldı! İstersen bir deneme bildirimi gönder.');
                })
              }
              style={{ minHeight: 54, marginTop: 12 }}
            />
          </View>
        )}

        {status === 'enabled' && (
          <View style={styles.box}>
            <Text style={styles.boxTitle}>✅ Bildirimler açık</Text>
            <Text style={styles.boxText}>Hatırlatma zamanı gelince telefonuna bildirim gelecek (en fazla 1 dakika gecikmeyle).</Text>
            <Button
              title={busy ? 'Gönderiliyor…' : 'Deneme bildirimi gönder'}
              variant="secondary"
              disabled={busy}
              onPress={() =>
                run(async () => {
                  await sendTestPush(tasks);
                  setMessage('Tamam! Yaklaşık 1 dakika içinde bir bildirim gelecek. Uygulamayı kapatıp bekleyebilirsin.');
                })
              }
              style={{ minHeight: 50, marginTop: 12 }}
            />
            <Button
              title="Bildirimleri kapat"
              variant="ghost"
              disabled={busy}
              onPress={() =>
                run(async () => {
                  await disablePush();
                  refresh();
                })
              }
              style={{ marginTop: 4 }}
            />
          </View>
        )}

        {status === 'denied' && (
          <View style={styles.box}>
            <Text style={styles.boxText}>Bildirim izni kapalı. Açmak için: iPhone Ayarlar → Bildirimler → Little Steps ADHD → Bildirimlere İzin Ver.</Text>
          </View>
        )}

        {status === 'unsupported' && (
          <View style={styles.box}>
            <Text style={styles.boxText}>Bu tarayıcı bildirim desteklemiyor. iPhone’da Safari ile aç (iOS 16.4 veya üstü).</Text>
          </View>
        )}

        {message && <Text style={styles.message}>{message}</Text>}
      </View>
    </Modal>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <View style={styles.step}>
      <View style={styles.num}>
        <Text style={styles.numText}>{n}</Text>
      </View>
      <Text style={[font.body, { flex: 1 }]}>{text}</Text>
    </View>
  );
}

/** Ana ekranda: hatırlatma varken bildirim kapalıysa küçük öneri kartı */
export function PushNudge({ onOpen, onDismiss }: { onOpen: () => void; onDismiss: () => void }) {
  return (
    <View style={styles.nudge}>
      <Text style={{ fontSize: 24 }}>🔔</Text>
      <View style={{ flex: 1 }}>
        <Text style={font.h3}>Kilitliyken de hatırlatayım mı?</Text>
        <Text style={font.small}>Telefon bildirimlerini aç, hatırlatmaları kaçırma.</Text>
      </View>
      <PressableScale onPress={onOpen} style={styles.nudgeBtn}>
        <Text style={styles.nudgeBtnText}>Aç</Text>
      </PressableScale>
      <PressableScale onPress={onDismiss} style={styles.nudgeX} accessibilityLabel="Şimdilik kapat">
        <CloseIcon size={14} color={colors.inkSoft} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(30,20,40,0.45)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bell: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.carrot, alignItems: 'center', justifyContent: 'center' },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.bgDeep, alignItems: 'center', justifyContent: 'center' },
  box: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, marginTop: 16, ...shadow, shadowOpacity: 0.05 },
  boxTitle: { ...font.h3, marginBottom: 6 },
  boxText: { ...font.body, color: colors.ink },
  step: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 10 },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.carrotSoft, alignItems: 'center', justifyContent: 'center' },
  numText: { fontWeight: '800', color: colors.carrotDeep },
  note: { ...font.small, marginTop: 14, lineHeight: 18 },
  message: { ...font.body, color: colors.carrotDeep, textAlign: 'center', marginTop: 14, fontWeight: '700' },
  nudge: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, paddingRight: 8, borderWidth: 2, borderColor: colors.carrotSoft },
  nudgeBtn: { backgroundColor: colors.carrot, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 9 },
  nudgeBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  nudgeX: { width: 30, height: 30, borderRadius: 15, marginLeft: -4, alignItems: 'center', justifyContent: 'center' },
});
