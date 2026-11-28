import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '../../src/medline/motion';
import { useLocale } from '../../src/medline/locale';
import { colors, Icon, type IconName } from '../../src/medline/ui';

function tabIcon(name: IconName, activeName: IconName) {
  return ({ focused }: { focused: boolean }) => (
    <View style={[styles.icon, focused && styles.activeIcon]}>
      <Icon name={focused ? activeName : name} color={focused ? colors.primary : colors.secondary} />
    </View>
  );
}

export default function TabLayout() {
  const { bottom } = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { t } = useLocale();
  const margin = Math.max(12, bottom);
  return (
    <Tabs screenOptions={{
      headerShown: false,
      animation: reduced || Platform.OS === 'web' ? 'none' : 'fade',
      sceneStyle: { backgroundColor: colors.background },
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.secondary,
      tabBarLabelPosition: 'below-icon',
      tabBarLabelStyle: styles.label,
      tabBarHideOnKeyboard: true,
      tabBarStyle: [styles.bar, { marginBottom: margin }],
    }}>
      <Tabs.Screen name="index" options={{ title: t('Главная', 'Басты бет', 'Home'), tabBarIcon: tabIcon('home-outline', 'home') }} />
      <Tabs.Screen name="doctors" options={{ title: t('Врачи', 'Дәрігерлер', 'Doctors'), tabBarIcon: tabIcon('account-multiple-outline', 'account-group') }} />
      <Tabs.Screen name="appointments" options={{ title: t('Записи', 'Жазбалар', 'Visits'), tabBarIcon: tabIcon('calendar-blank-outline', 'calendar-check') }} />
      <Tabs.Screen name="chats" options={{ title: t('Чаты', 'Чаттар', 'Chats'), tabBarIcon: tabIcon('chat-processing-outline', 'chat-processing') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignSelf: 'center',
    width: '94%',
    maxWidth: 456,
    height: 64,
    paddingVertical: 5,
    paddingHorizontal: 4,
    marginTop: 2,
    borderTopWidth: 0,
    borderRadius: 25,
    backgroundColor: colors.white,
    boxShadow: '0 3px 14px rgba(32,48,68,0.08)',
  },
  icon: { justifyContent: 'center', alignItems: 'center', width: 36, height: 28, borderRadius: 14 },
  activeIcon: { backgroundColor: colors.blue },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
});
