import { router } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomInset } from '../lib/layout';
import { Bunny } from '../components/Bunny';
import { PushSetupSheet, pushStatusText, usePushStatus } from '../components/PushSetup';
import { BellIcon, Button, CarrotIcon, CloseIcon, PressableScale } from '../components/ui';
import { CARROTS_PER_LEVEL, useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { name, setName, carrots, level, tasks, resetAll } = useStore();
  const [draft, setDraft] = useState(name);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const push = usePushStatus();
  const [pushSheet, setPushSheet] = useState(false);

  const changed = draft.trim() !== name.trim();
  const completed = tasks.filter((t) => t.done).length;

  const save = () => {
    if (!draft.trim()) return;
    setName(draft);
    setSaved(true);
    setTimeout(() => router.back(), 600);
  };

  const reset = () => {
    resetAll();
    router.dismissAll();
    router.replace('/welcome');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 12, paddingBottom: bottomInset + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          <PressableScale onPress={() => router.back()} style={styles.iconBtn} accessibilityLabel="Kapat">
            <CloseIcon />
          </PressableScale>
          <Text style={font.h3}>Ayarlar</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.hero}>
          <Bunny size={120} mood={saved ? 'happy' : 'idle'} />
          <Text style={[font.h2, { marginTop: 4 }]}>{name || 'Dostum'}</Text>
          <Text style={font.small}>Seviye {level} · Tavşan</Text>
        </View>

        <Text style={styles.label}>ADIN</Text>
        <TextInput
          value={draft}
          onChangeText={(t) => {
            setDraft(t);
            setSaved(false);
          }}
          placeholder="Sana nasıl seslenelim?"
          placeholderTextColor={colors.inkFaint}
          style={styles.input}
          maxLength={24}
          returnKeyType="done"
          onSubmitEditing={save}
          accessibilityLabel="Adın"
        />
        <Button title={saved ? 'Kaydedildi ✓' : 'Kaydet'} onPress={save} disabled={!changed || !draft.trim() || saved} style={{ marginTop: 12 }} />

        <Text style={[styles.label, { marginTop: 28 }]}>İSTATİSTİKLER</Text>
        <View style={styles.stats}>
          <Stat icon={<CarrotIcon size={22} />} value={String(carrots)} label="Toplam havuç" />
          <Stat icon={<Text style={{ fontSize: 20 }}>✅</Text>} value={String(completed)} label="Biten görev" />
          <Stat icon={<Text style={{ fontSize: 20 }}>🎯</Text>} value={String(CARROTS_PER_LEVEL - (carrots % CARROTS_PER_LEVEL))} label="Sonraki seviyeye" />
        </View>

        {push.status !== 'unsupported' && (
          <>
            <Text style={[styles.label, { marginTop: 28 }]}>BİLDİRİMLER</Text>
            <PressableScale onPress={() => setPushSheet(true)} style={styles.row}>
              <BellIcon size={18} color={colors.carrotDeep} />
              <Text style={[font.h3, { flex: 1 }]}>Telefon bildirimleri</Text>
              <Text style={[font.small, push.status === 'enabled' && { color: colors.leaf }]}>{pushStatusText(push.status)} ›</Text>
            </PressableScale>
            <PushSetupSheet
              visible={pushSheet}
              onClose={() => {
                setPushSheet(false);
                push.refresh();
              }}
            />
          </>
        )}

        <Text style={[styles.label, { marginTop: 28 }]}>VERİLER</Text>
        {!confirmReset ? (
          <Button title="Her şeyi sıfırla" variant="secondary" onPress={() => setConfirmReset(true)} />
        ) : (
          <View style={styles.confirm}>
            <Text style={[font.body, { textAlign: 'center' }]}>
              Tüm görevlerin, havuçların ve adın silinecek. Bu işlem geri alınamaz. Emin misin?
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Button title="Vazgeç" variant="secondary" onPress={() => setConfirmReset(false)} style={{ flex: 1 }} />
              <Button title="Evet, sil" variant="dark" onPress={reset} style={{ flex: 1 }} />
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <View style={styles.stat}>
      {icon}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, ...shadow, shadowOpacity: 0.06 },
  scroll: { paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', ...shadow, shadowOpacity: 0.06 },
  hero: { alignItems: 'center', marginTop: 8, marginBottom: 24 },
  label: { ...font.tiny, marginBottom: 8, marginLeft: 4 },
  input: {
    height: 60,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.carrotSoft,
    paddingHorizontal: 20,
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, alignItems: 'center', gap: 4, backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 16, paddingHorizontal: 6, ...shadow, shadowOpacity: 0.06 },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.ink },
  statLabel: { ...font.small, fontSize: 11, textAlign: 'center' },
  confirm: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, borderWidth: 2, borderColor: colors.line },
});
