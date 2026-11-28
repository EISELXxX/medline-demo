import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../src/medline/motion.css';
import { AccessProvider, useAccess } from '../src/medline/access';
import { LocaleProvider } from '../src/medline/locale';
import { MotionProvider, transitionDuration, useReducedMotion } from '../src/medline/motion';
import { DemoProvider } from '../src/medline/store';
import { colors } from '../src/medline/ui';

export default function Layout() {
  return (
    <SafeAreaProvider>
      <LocaleProvider>
        <AccessProvider>
          <StatusBar style="dark" />
          <MotionProvider><Navigator /></MotionProvider>
        </AccessProvider>
      </LocaleProvider>
    </SafeAreaProvider>
  );
}

function Navigator() {
  const reduced = useReducedMotion();
  const { ready, session } = useAccess();
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  const scope = session?.kind === 'account' ? session.phone : 'guest';
  return (
    <DemoProvider scope={scope}>
      <Stack screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: reduced || Platform.OS === 'web' ? 'none' : 'fade',
        animationDuration: transitionDuration,
      }}>
        <Stack.Protected guard={session === null} redirectTo="/">
          <Stack.Screen name="access" />
        </Stack.Protected>
        <Stack.Protected guard={session !== null} redirectTo="/access">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="doctor/[id]" />
          <Stack.Screen name="payment/[id]" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="notifications" />
        </Stack.Protected>
      </Stack>
    </DemoProvider>
  );
}
