import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BOTTOM_BAR_SPACE, BottomBar } from '../components/BottomBar';
import { PushSetupSheet, pushStatusText, usePushStatus } from '../components/PushSetup';
import { BellIcon, Button, PressableScale, UserIcon } from '../components/ui';
import { useBottomInset } from '../lib/layout';
import { useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

/** Ayarlar: bildirimler, profil kısayolu, verileri sıfırlama, hakkında */
export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { name, resetAll } = useStore();
  const push = usePushStatus();
  const [pushSheet, setPushSheet] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const reset = () => {
    resetAll();
    router.dismissAll();
    router.replace('/welcome');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: bottomInset + BOTTOM_BAR_SPACE + 20 }]}>
        <Text style={font.h1}>Ayarlar</Text>

        <Text style={styles.label}>HESAP</Text>
        <PressableScale onPress={() => router.push('/profile')} style={styles.row}>
          <UserIcon size={18} color={colors.carrotDeep} />
          <Text style={[font.h3, { flex: 1 }]}>Profil</Text>
          <Text style={font.small}>{name || 'Adını ekle'} ›</Text>
        </PressableScale>

        <Text style={styles.label}>BİLDİRİMLER</Text>
        {push.status === 'unsupported' ? (
          <View style={styles.row}>
            <BellIcon size={18} color={colors.inkSoft} />
            <Text style={[font.body, { flex: 1 }]}>Bu tarayıcıda telefon bildirimleri desteklenmiyor. Hatırlatmalar uygulama açıkken ekranda görünür.</Text>
          </View>
        ) : (
          <PressableScale onPress={() => setPushSheet(true)} style={styles.row}>
            <BellIcon size={18} color={colors.carrotDeep} />
            <Text style={[font.h3, { flex: 1 }]}>Telefon bildirimleri</Text>
            <Text style={[font.small, push.status === 'enabled' && { color: colors.leaf }]}>{pushStatusText(push.status)} ›</Text>
          </PressableScale>
        )}
        <PushSetupSheet
          visible={pushSheet}
          onClose={() => {
            setPushSheet(false);
            push.refresh();
          }}
        />

        <Text style={styles.label}>VERİLER</Text>
        {!confirmReset ? (
          <Button title="Her şeyi sıfırla" variant="secondary" onPress={() => setConfirmReset(true)} />
        ) : (
          <View style={styles.confirm}>
            <Text style={[font.body, { textAlign: 'center' }]}>
              Tüm görevlerin, topladığın yiyecekler ve adın silinecek. Bu işlem geri alınamaz. Emin misin?
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Button title="Vazgeç" variant="secondary" onPress={() => setConfirmReset(false)} style={{ flex: 1 }} />
              <Button title="Evet, sil" variant="dark" onPress={reset} style={{ flex: 1 }} />
            </View>
          </View>
        )}

        <Text style={styles.label}>HAKKINDA</Text>
        <View style={styles.row}>
          <Text style={{ fontSize: 18 }}>🐰</Text>
          <Text style={[font.h3, { flex: 1 }]}>Little Steps ADHD</Text>
          <Text style={font.small}>Sürüm 1.0</Text>
        </View>
      </ScrollView>
      <BottomBar active="settings" />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  label: { ...font.tiny, marginTop: 26, marginBottom: 8, marginLeft: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, ...shadow, shadowOpacity: 0.06 },
  confirm: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 2, borderColor: colors.line },
});
