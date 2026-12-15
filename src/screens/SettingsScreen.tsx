import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BOTTOM_BAR_SPACE, BottomBar } from '../components/BottomBar';
import { PushSetupSheet, usePushStatus } from '../components/PushSetup';
import { BellIcon, Button, PressableScale, UserIcon } from '../components/ui';
import { useBottomInset } from '../lib/layout';
import { LanguageSheet } from '../components/LanguagePicker';
import { AiKeySheet } from '../components/AiKeySheet';
import { clearDirectKey, directKeySupported, getDirectKey } from '../lib/directKey';
import { langInfo } from '../i18n';
import { useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

/** Ayarlar: bildirimler, profil kısayolu, verileri sıfırlama, hakkında */
export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { name, resetAll, lang, t, translating, retryTranslate } = useStore();
  const [langSheet, setLangSheet] = useState(false);
  const push = usePushStatus();
  const [pushSheet, setPushSheet] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [keySheet, setKeySheet] = useState(false);
  const showKey = directKeySupported();

  const reset = () => {
    resetAll();
    clearDirectKey();
    router.dismissAll();
    router.replace('/welcome');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 16, paddingBottom: bottomInset + BOTTOM_BAR_SPACE + 20 }]}>
        <Text style={font.h1}>{t.settings.title}</Text>

        <Text style={styles.label}>{t.settings.account}</Text>
        <PressableScale onPress={() => router.push('/profile')} style={styles.row}>
          <UserIcon size={18} color={colors.carrotDeep} />
          <Text style={[font.h3, { flex: 1 }]}>{t.settings.profile}</Text>
          <Text style={font.small}>{name || t.settings.addName} ›</Text>
        </PressableScale>

        <Text style={styles.label}>{t.settings.language}</Text>
        <PressableScale onPress={() => setLangSheet(true)} style={styles.row} accessibilityLabel={t.settings.languageRow}>
          <Text style={{ fontSize: 18 }}>🌐</Text>
          <Text style={[font.h3, { flex: 1 }]}>{t.settings.languageRow}</Text>
          <Text style={font.small}>
            {langInfo(lang).flag} {langInfo(lang).name} ›
          </Text>
        </PressableScale>
        {translating === 'busy' ? (
          <Text style={[font.small, { marginTop: 8, marginLeft: 4 }]}>⏳ {t.settings.translating}</Text>
        ) : translating === 'failed' ? (
          <Text style={[font.small, { marginTop: 8, marginLeft: 4, color: colors.danger }]} onPress={retryTranslate} accessibilityRole="button">
            {t.settings.translateFailed} <Text style={{ fontWeight: '800', textDecorationLine: 'underline' }}>{t.settings.translateRetry}</Text>
          </Text>
        ) : null}
        <LanguageSheet visible={langSheet} onClose={() => setLangSheet(false)} />

        {showKey && (
          <>
            <Text style={styles.label}>{t.aiKey.section}</Text>
            <PressableScale onPress={() => setKeySheet(true)} style={styles.row} accessibilityLabel={t.aiKey.row}>
              <Text style={{ fontSize: 18 }}>✨</Text>
              <Text style={[font.h3, { flex: 1 }]}>{t.aiKey.row}</Text>
              <Text style={[font.small, getDirectKey() ? { color: colors.leaf } : null]}>{getDirectKey() ? t.aiKey.on : t.aiKey.off} ›</Text>
            </PressableScale>
            <AiKeySheet visible={keySheet} onClose={() => setKeySheet(false)} />
          </>
        )}

        <Text style={styles.label}>{t.settings.notifications}</Text>
        {push.status === 'unsupported' ? (
          <View style={styles.row}>
            <BellIcon size={18} color={colors.inkSoft} />
            <Text style={[font.body, { flex: 1 }]}>{t.settings.pushUnsupported}</Text>
          </View>
        ) : (
          <PressableScale onPress={() => setPushSheet(true)} style={styles.row}>
            <BellIcon size={18} color={colors.carrotDeep} />
            <Text style={[font.h3, { flex: 1 }]}>{t.settings.phoneNotifications}</Text>
            <Text style={[font.small, push.status === 'enabled' && { color: colors.leaf }]}>{t.push.status[push.status]} ›</Text>
          </PressableScale>
        )}
        <PushSetupSheet
          visible={pushSheet}
          onClose={() => {
            setPushSheet(false);
            push.refresh();
          }}
        />

        <Text style={styles.label}>{t.settings.data}</Text>
        {!confirmReset ? (
          <Button title={t.settings.resetAll} variant="secondary" onPress={() => setConfirmReset(true)} />
        ) : (
          <View style={styles.confirm}>
            <Text style={[font.body, { textAlign: 'center' }]}>
              {t.settings.resetConfirm}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Button title={t.common.cancel} variant="secondary" onPress={() => setConfirmReset(false)} style={{ flex: 1 }} />
              <Button title={t.settings.resetYes} variant="dark" onPress={reset} style={{ flex: 1 }} />
            </View>
          </View>
        )}

        <Text style={styles.label}>{t.settings.about}</Text>
        <View style={styles.row}>
          <Text style={{ fontSize: 18 }}>🐰</Text>
          <Text style={[font.h3, { flex: 1 }]}>Little Steps ADHD</Text>
          <Text style={font.small}>{t.settings.version}</Text>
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
