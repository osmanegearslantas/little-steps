import { router } from 'expo-router';
import { goBack } from '../lib/goBack';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomInset } from '../lib/layout';
import { Buddy } from '../components/Buddy';
import { FoodIcon } from '../components/MascotArt';
import { currentMascot, foodWord } from '../lib/mascots';
import { Button, CloseIcon, PressableScale } from '../components/ui';
import { CARROTS_PER_LEVEL, useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { name, setName, carrots, level, tasks, t } = useStore();
  const [draft, setDraft] = useState(name);
  const [saved, setSaved] = useState(false);

  const changed = draft.trim() !== name.trim();
  const completed = tasks.filter((t) => t.done).length;

  const save = () => {
    if (!draft.trim()) return;
    setName(draft);
    setSaved(true);
    setTimeout(() => goBack(), 600);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 12, paddingBottom: bottomInset + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          <PressableScale onPress={() => goBack()} style={styles.iconBtn} accessibilityLabel={t.common.close}>
            <CloseIcon />
          </PressableScale>
          <Text style={font.h3}>{t.profile.title}</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.hero}>
          <Buddy size={120} mood={saved ? 'happy' : 'idle'} />
          <Text style={[font.h2, { marginTop: 4 }]}>{name || t.common.defaultName}</Text>
          <Text style={font.small}>{t.profile.level(level, currentMascot(level).name, currentMascot(level).animal)}</Text>
        </View>

        <Text style={styles.label}>{t.profile.nameLabel}</Text>
        <TextInput
          value={draft}
          onChangeText={(t) => {
            setDraft(t);
            setSaved(false);
          }}
          placeholder={t.profile.namePlaceholder}
          placeholderTextColor={colors.inkFaint}
          style={styles.input}
          maxLength={24}
          returnKeyType="done"
          onSubmitEditing={save}
          accessibilityLabel={t.profile.nameA11y}
        />
        <Button title={saved ? t.common.saved : t.common.save} onPress={save} disabled={!changed || !draft.trim() || saved} style={{ marginTop: 12 }} />

        <Text style={[styles.label, { marginTop: 28 }]}>{t.profile.stats}</Text>
        <View style={styles.stats}>
          <Stat icon={<FoodIcon food={currentMascot(level).food} size={22} />} value={String(carrots)} label={t.profile.collected} />
          <Stat icon={<Text style={{ fontSize: 20 }}>✅</Text>} value={String(completed)} label={t.profile.completed} />
          <Stat icon={<Text style={{ fontSize: 20 }}>🎯</Text>} value={String(CARROTS_PER_LEVEL - (carrots % CARROTS_PER_LEVEL))} label={t.profile.toNext(foodWord(currentMascot(level)))} />
        </View>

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
});
