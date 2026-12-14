import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ReminderCenter } from '../components/ReminderCenter';
import { loadDictation } from '../lib/claudeHost';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../store';
import { colors } from '../theme';

export default function RootLayout() {
  // Ses özelliğini önceden hazırla: mikrofona basıldığı an hazır olsun
  useEffect(() => {
    loadDictation();
  }, []);
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" />
          <Stack.Screen name="home" options={{ animation: 'none' }} />
          <Stack.Screen name="tasks" options={{ animation: 'none' }} />
          <Stack.Screen name="settings" options={{ animation: 'none' }} />
          <Stack.Screen name="focus" options={{ animation: 'none' }} />
          <Stack.Screen name="mascots" options={{ animation: 'none' }} />
          <Stack.Screen name="saved" options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="focus-session" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="voice" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="review" options={{ animation: 'fade' }} />
          <Stack.Screen name="profile" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack>
        <ReminderCenter />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
