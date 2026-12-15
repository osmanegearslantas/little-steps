import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { clearDirectKey, fileKey, getDirectKey, keyFileStatus, reasonOf, saveDirectKey, testDirectKey } from '../lib/directKey';
import { useBottomInset } from '../lib/layout';
import { useStore } from '../store';
import { colors, font, radius } from '../theme';
import { Button, CloseIcon, PressableScale } from './ui';

/** Kurulumsuz sürüm: kullanıcının kendi Claude API anahtarını girdiği pencere */
export function AiKeySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t, retryTranslate } = useStore();
  const bottom = useBottomInset();
  const [value, setValue] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | 'invalid' | 'network' | 'saved'>('idle');
  const [detail, setDetail] = useState('');
  const [test, setTest] = useState<{ s: 'idle' | 'checking' | 'ok' | 'invalid' | 'network'; d?: string }>({ s: 'idle' });
  const has = !!getDirectKey();
  if (!visible) return null;

  const close = () => {
    setValue('');
    setState('idle');
    onClose();
  };
  const save = async () => {
    setState('checking');
    let r: Awaited<ReturnType<typeof saveDirectKey>>;
    try {
      // Ne olursa olsun en fazla 60 sn bekle; sonra sebebini göster
      r = await Promise.race([
        saveDirectKey(value),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('zaman aşımı (60 sn)')), 60000)),
      ]);
    } catch (e) {
      r = { status: 'network', detail: e instanceof Error ? e.message : String(e) };
    }
    setState(r.status === 'ok' ? 'saved' : r.status);
    setDetail(r.status === 'ok' ? '' : r.detail ?? '');
    if (r.status === 'ok') {
      setValue('');
      retryTranslate(); // daha önce çevrilemeyen görevler varsa şimdi çevrilsin
    }
  };
  const runTest = async () => {
    setTest({ s: 'checking' });
    try {
      const r = await Promise.race([
        testDirectKey(),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('zaman aşımı (60 sn)')), 60000)),
      ]);
      setTest({ s: r.status, d: r.detail });
      if (r.status === 'ok') retryTranslate();
    } catch (e) {
      setTest({ s: 'network', d: e instanceof Error ? e.message : String(e) });
    }
  };
  const fileState = keyFileStatus();
  const remove = () => {
    clearDirectKey();
    setState('idle');
    setValue('');
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel={t.common.close} />
      <View style={[styles.sheet, { paddingBottom: bottom + 16 }]}>
        <View style={styles.head}>
          <Text style={[font.h2, { flex: 1 }]}>{t.aiKey.row}</Text>
          <PressableScale onPress={close} style={styles.close} accessibilityLabel={t.common.close}>
            <CloseIcon size={18} />
          </PressableScale>
        </View>
        <Text style={[font.body, { marginBottom: 10 }]}>{t.aiKey.intro}</Text>
        {has || state === 'saved' ? (
          <>
            <Text style={[font.h3, { color: colors.leaf, marginVertical: 10 }]}>{t.aiKey.saved}</Text>
            {fileKey() && getDirectKey() === fileKey() ? (
              <Text style={font.small}>📄 {t.aiKey.fromFile}</Text>
            ) : (
              <Button title={t.aiKey.remove} variant="secondary" onPress={remove} />
            )}
            <View style={{ marginTop: 12 }}>
              {test.s === 'checking' ? (
                <View style={styles.checking}>
                  <ActivityIndicator color={colors.carrotDeep} />
                  <Text style={font.body}>{t.aiKey.checking}</Text>
                </View>
              ) : (
                <Button title={t.aiKey.test} variant="secondary" onPress={runTest} />
              )}
            </View>
            {test.s === 'ok' ? (
              <Text style={[font.small, { color: colors.leaf, marginTop: 8 }]}>✅ {t.aiKey.testOk}{test.d ? ` (${test.d})` : ''}</Text>
            ) : test.s === 'invalid' || test.s === 'network' ? (
              <>
                <Text style={[font.small, { color: colors.danger, marginTop: 8 }]}>❌ {test.s === 'network' ? t.aiKey.why[reasonOf(test.d)] : t.aiKey[test.s]}</Text>
                {test.d ? <Text style={[font.small, { marginTop: 4, fontSize: 12 }]} selectable>({test.d})</Text> : null}
              </>
            ) : null}
          </>
        ) : (
          <>
            {fileState.status === 'missing' || fileState.status === 'broken' ? (
              <View style={styles.warn}>
                <Text style={font.small}>
                  📄 {fileState.status === 'missing' ? t.aiKey.fileMissing : t.aiKey.fileBroken}
                </Text>
                {fileState.detail ? <Text style={[font.small, { marginTop: 4, fontSize: 12 }]} selectable>({fileState.detail})</Text> : null}
              </View>
            ) : null}
            <TextInput
              value={value}
              onChangeText={(v) => {
                setValue(v);
                if (state !== 'checking') setState('idle');
              }}
              placeholder={t.aiKey.placeholder}
              placeholderTextColor={colors.inkSoft}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              onSubmitEditing={save}
              accessibilityLabel={t.aiKey.row}
            />
            {state === 'invalid' || state === 'network' ? (
              <>
                <Text style={[font.small, { color: colors.danger, marginTop: 8 }]}>{state === 'network' ? t.aiKey.why[reasonOf(detail)] : t.aiKey[state]}</Text>
                {detail ? <Text style={[font.small, { marginTop: 4, fontSize: 12 }]} selectable>({detail})</Text> : null}
              </>
            ) : null}
            <View style={{ marginTop: 12 }}>
              {state === 'checking' ? (
                <View style={styles.checking}>
                  <ActivityIndicator color={colors.carrotDeep} />
                  <Text style={font.body}>{t.aiKey.checking}</Text>
                </View>
              ) : (
                <Button title={t.aiKey.save} onPress={save} disabled={!value.trim()} />
              )}
            </View>
          </>
        )}
        {!fileKey() && <Text style={[font.small, { marginTop: 14 }]}>🔒 {t.aiKey.note}</Text>}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(43,35,32,0.35)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  input: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.line, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink },
  warn: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 12, marginBottom: 10, borderWidth: 2, borderColor: colors.danger },
  checking: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 12 },
});
