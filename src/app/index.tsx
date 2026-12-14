import { Redirect } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { useStore } from '../store';
import { colors } from '../theme';

/** Açılışta: daha önce tanıştıysak ana ekrana, yoksa karşılama ekranına. */
export default function Index() {
  const { ready, onboarded } = useStore();
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  return <Redirect href={onboarded ? '/home' : '/welcome'} />;
}
