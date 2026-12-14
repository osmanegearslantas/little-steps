import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { formatMinutes, friendlyDue } from '../lib/dates';
import { colors, priorityColor, priorityLabel, radius } from '../theme';
import type { OrganizeResult } from '../types';
import { BellIcon, ClockIcon, SparkleIcon } from './ui';

const THINKING_LINES = ['Söylediklerini okuyorum…', 'Görevleri ayıklıyorum…', 'Nasıl yapılacağını düşünüyorum…', 'Küçük adımlara bölüyorum…'];

/** Ses ekranında, yazı kutusunun altında: "düşünüyorum" animasyonu */
export function PlanThinking() {
  const [i, setI] = useState(0);
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = setInterval(() => setI((n) => Math.min(n + 1, THINKING_LINES.length - 1)), 1400);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      clearInterval(t);
      loop.stop();
    };
  }, [pulse]);
  return (
    <View style={styles.thinking}>
      <Animated.View style={{ opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }}>
        <SparkleIcon size={22} color="#C9BEFF" />
      </Animated.View>
      <Text style={styles.thinkingText}>{THINKING_LINES[i]}</Text>
      {[0, 1].map((k) => (
        <Animated.View key={k} style={[styles.skeleton, { opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.7] }) }]}>
          <View style={[styles.skelLine, { width: '55%', height: 16 }]} />
          <View style={[styles.skelLine, { width: '85%' }]} />
          <View style={[styles.skelLine, { width: '70%' }]} />
          <View style={[styles.skelLine, { width: '78%' }]} />
        </Animated.View>
      ))}
    </View>
  );
}

/** Yapay zekanın çıkardığı görevler ve "nasıl yapılır" adımları, madde madde */
export function PlanList({ plan }: { plan: OrganizeResult }) {
  const appear = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [appear]);

  if (!plan.tasks.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Burada yapılacak bir iş bulamadım. Biraz daha anlatır mısın? Örneğin “Yarın faturayı ödemem lazım”.</Text>
      </View>
    );
  }

  return (
    <Animated.View style={{ gap: 12, opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
      {plan.source === 'local' && (
        <Text style={styles.localNote}>Yapay zekaya ulaşılamadı, basit düzenleme yaptım. İstersen düzenleyebilirsin.</Text>
      )}
      {plan.tasks.map((t, ti) => {
        const due = friendlyDue(t.dueDate);
        const total = t.steps.reduce((a, s) => a + s.minutes, 0);
        return (
          <View key={ti} style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.emoji}>{t.emoji}</Text>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.taskTitle}>{t.title}</Text>
                <View style={styles.metaRow}>
                  <View style={[styles.dot, { backgroundColor: priorityColor[t.priority] }]} />
                  <Text style={styles.meta}>{priorityLabel[t.priority]}</Text>
                  {due && <Text style={styles.meta}>· {due}</Text>}
                  {t.reminderTime && (
                    <View style={styles.metaIcon}>
                      <BellIcon size={12} color={colors.inkFaint} />
                      <Text style={styles.meta}>{t.reminderTime}</Text>
                    </View>
                  )}
                  <View style={styles.metaIcon}>
                    <ClockIcon size={12} color={colors.inkFaint} />
                    <Text style={styles.meta}>~{formatMinutes(total)}</Text>
                  </View>
                </View>
              </View>
            </View>

            <Text style={styles.howTo}>Nasıl yapılır?</Text>
            <View style={{ gap: 8 }}>
              {t.steps.map((s, si) => (
                <View key={si} style={styles.step}>
                  <View style={[styles.num, si === 0 && { backgroundColor: colors.carrot }]}>
                    <Text style={[styles.numText, si === 0 && { color: '#fff' }]}>{si + 1}</Text>
                  </View>
                  <Text style={styles.stepText}>{s.title}</Text>
                  <Text style={styles.stepMin}>{s.minutes} dk</Text>
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  thinking: { gap: 12, alignItems: 'center', paddingTop: 6 },
  thinkingText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  skeleton: { alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.lg, padding: 16, gap: 10 },
  skelLine: { height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.35)' },
  empty: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.lg, padding: 16 },
  emptyText: { color: '#fff', fontSize: 15, fontWeight: '600', lineHeight: 22, textAlign: 'center' },
  localNote: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 10 },
  cardHead: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  emoji: { fontSize: 30 },
  taskTitle: { fontSize: 18, fontWeight: '800', color: colors.ink },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 3 },
  metaIcon: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  meta: { fontSize: 12, fontWeight: '700', color: colors.inkSoft },
  dot: { width: 8, height: 8, borderRadius: 4 },
  howTo: { fontSize: 12, fontWeight: '800', color: colors.lilac, letterSpacing: 0.4, textTransform: 'uppercase', marginTop: 2 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  num: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.carrotSoft, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  numText: { fontSize: 13, fontWeight: '800', color: colors.carrotDeep },
  stepText: { flex: 1, minWidth: 0, fontSize: 15, fontWeight: '600', color: colors.ink, lineHeight: 21 },
  stepMin: { fontSize: 12, fontWeight: '700', color: colors.inkFaint, marginTop: 3 },
});
