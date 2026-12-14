import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LANGS, langInfo, type Lang } from '../i18n';
import { useBottomInset } from '../lib/layout';
import { useStore } from '../store';
import { colors, font, radius } from '../theme';
import { CheckIcon, CloseIcon, PressableScale } from './ui';

/** Dil seçme penceresi: seçince tüm uygulama hemen o dile geçer */
export function LanguageSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { lang, setLang, t } = useStore();
  const bottom = useBottomInset();
  if (!visible) return null;
  const pick = (l: Lang) => {
    setLang(l);
    onClose();
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t.common.close} />
      <View style={[styles.sheet, { paddingBottom: bottom + 16 }]}>
        <View style={styles.head}>
          <Text style={[font.h2, { flex: 1 }]}>{t.settings.languageRow}</Text>
          <PressableScale onPress={onClose} style={styles.close} accessibilityLabel={t.common.close}>
            <CloseIcon size={18} />
          </PressableScale>
        </View>
        <Text style={[font.small, { marginBottom: 12 }]}>{t.settings.languageHint}</Text>
        <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 8 }}>
          {LANGS.map((l) => {
            const on = l.code === lang;
            return (
              <PressableScale key={l.code} onPress={() => pick(l.code)} style={[styles.item, on && styles.itemOn]} accessibilityLabel={l.name}>
                <Text style={{ fontSize: 22 }}>{l.flag}</Text>
                <Text style={[font.h3, { flex: 1 }]}>{l.name}</Text>
                {on && (
                  <View style={styles.check}>
                    <CheckIcon size={14} />
                  </View>
                )}
              </PressableScale>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

/** Küçük dil düğmesi (bayrak + dil adı) */
export function LanguageButton({ onPress }: { onPress: () => void }) {
  const { lang, t } = useStore();
  const info = langInfo(lang);
  return (
    <PressableScale onPress={onPress} style={styles.pill} accessibilityLabel={t.settings.languageRow}>
      <Text style={{ fontSize: 16 }}>{info.flag}</Text>
      <Text style={styles.pillText}>{info.name}</Text>
      <Text style={[styles.pillText, { color: colors.inkSoft }]}>▾</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(30,20,40,0.45)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.bgDeep, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 13, paddingHorizontal: 16, borderWidth: 2, borderColor: 'transparent' },
  itemOn: { borderColor: colors.carrot, backgroundColor: colors.carrotSoft },
  check: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.carrot, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  pillText: { fontSize: 14, fontWeight: '700', color: colors.ink },
});
