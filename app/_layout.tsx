import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DemoProvider } from '../src/medline/store';
import { colors } from '../src/medline/ui';

export default function Layout() {
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = 'ru';
  }, []);

  return (
    <SafeAreaProvider>
      <DemoProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="doctor/[id]" />
          <Stack.Screen name="payment/[id]" />
          <Stack.Screen name="chat/[id]" />
        </Stack>
      </DemoProvider>
    </SafeAreaProvider>
  );
}
