import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomInset } from '../lib/layout';
import { Buddy } from '../components/Buddy';
import { Button, CarrotIcon } from '../components/ui';
import { currentMascot } from '../lib/mascots';
import { useStore } from '../store';
import { colors, font, radius, shadow } from '../theme';

const FEATURES = [
  { icon: '🎙️', title: 'Aklındakini söyle', text: 'Dağınık olabilir, sorun değil.' },
  { icon: '🪄', title: 'Küçük adımlara bölelim', text: 'Her görev minik, yapılabilir parçalara ayrılır.' },
  { icon: '🥕', title: 'Yiyecek topla', text: 'Her biten görev maskotunu besler, 20 olunca yeni arkadaş gelir.' },
];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset();
  const { finishOnboarding, level } = useStore();
  const [step, setStep] = useState<0 | 1>(0);
  const [name, setName] = useState('');
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [step, fade]);

  const slideUp = fade.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });

  const done = () => {
    finishOnboarding(name || 'Dostum');
    router.replace('/home');
  };

  return (
    <LinearGradient colors={[colors.bg, '#FFE9D6']} style={{ flex: 1 }}>
      <FloatingCarrots />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[styles.container, { paddingTop: insets.top + 24, paddingBottom: bottomInset + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <View style={styles.halo} />
            <Buddy size={step === 0 ? 190 : 150} mood={step === 0 ? 'happy' : 'idle'} />
          </View>

          <Animated.View style={{ opacity: fade, transform: [{ translateY: slideUp }], width: '100%' }}>
            {step === 0 ? (
              <>
                <Text style={styles.brand}>
                  Little Steps <Text style={{ color: colors.carrotDeep }}>ADHD</Text>
                </Text>
                <Text style={styles.tagline}>Büyük işler, küçük adımlarla.</Text>

                <View style={styles.features}>
                  {FEATURES.map((f) => (
                    <View key={f.title} style={styles.feature}>
                      <View style={styles.featureIcon}>
                        <Text style={{ fontSize: 22 }}>{f.icon}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={font.h3}>{f.title}</Text>
                        <Text style={font.small}>{f.text}</Text>
                      </View>
                    </View>
                  ))}
                </View>

                <Button title="Hadi başlayalım" onPress={() => setStep(1)} />
              </>
            ) : (
              <>
                <View style={styles.bubble}>
                  <Text style={styles.bubbleText}>Merhaba! Ben {currentMascot(level).name} {currentMascot(level).species === 'rabbit' ? '🐰' : '👋'}{'\n'}Sana nasıl seslenelim?</Text>
                </View>

                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Adın"
                  placeholderTextColor={colors.inkFaint}
                  style={styles.input}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={done}
                  maxLength={24}
                />

                <Button title={name.trim() ? `Tanıştığımıza sevindim, ${name.trim()}!` : 'Devam et'} onPress={done} />
                <Button title="Geri" variant="ghost" onPress={() => setStep(0)} style={{ marginTop: 4 }} />
              </>
            )}
          </Animated.View>

          <View style={styles.dots}>
            <View style={[styles.dot, step === 0 && styles.dotActive]} />
            <View style={[styles.dot, step === 1 && styles.dotActive]} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

/** Arka planda yavaşça süzülen havuçlar */
function FloatingCarrots() {
  const items = useRef(
    [
      { left: '8%', top: '10%', size: 26, delay: 0, rot: '-20deg' },
      { left: '82%', top: '14%', size: 22, delay: 600, rot: '25deg' },
      { left: '86%', top: '46%', size: 18, delay: 1200, rot: '-10deg' },
      { left: '6%', top: '52%', size: 20, delay: 300, rot: '15deg' },
    ].map((c) => ({ ...c, v: new Animated.Value(0) })),
  ).current;

  useEffect(() => {
    const loops = items.map((c) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(c.delay),
          Animated.timing(c.v, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(c.v, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [items]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {items.map((c, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: c.left as `${number}%`,
            top: c.top as `${number}%`,
            opacity: 0.55,
            transform: [{ translateY: c.v.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }, { rotate: c.rot }],
          }}
        >
          <CarrotIcon size={c.size} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 24, maxWidth: 520, width: '100%', alignSelf: 'center' },
  hero: { alignItems: 'center', justifyContent: 'center', marginTop: 8, marginBottom: 12 },
  halo: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: '#FFFFFF', opacity: 0.7 },
  brand: { ...font.h1, fontSize: 38, textAlign: 'center' },
  tagline: { ...font.body, fontSize: 17, color: colors.inkSoft, textAlign: 'center', marginTop: 6, marginBottom: 24 },
  features: { gap: 12, marginBottom: 28 },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    ...shadow,
    shadowOpacity: 0.06,
  },
  featureIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: colors.bgDeep, alignItems: 'center', justifyContent: 'center' },
  bubble: {
    alignSelf: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: radius.lg,
    marginBottom: 20,
    ...shadow,
    shadowOpacity: 0.08,
  },
  bubbleText: { ...font.h3, textAlign: 'center', lineHeight: 24 },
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
    textAlign: 'center',
    marginBottom: 16,
  },
  dots: { flexDirection: 'row', gap: 8, marginTop: 'auto', paddingTop: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.line },
  dotActive: { width: 24, backgroundColor: colors.carrot },
});
