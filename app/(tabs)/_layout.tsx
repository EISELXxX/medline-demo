import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, Icon } from '../../src/medline/ui';

export default function TabLayout() {
  const { bottom } = useSafeAreaInsets();
  const margin = Math.max(12, bottom);
  return (
    <Tabs screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: colors.background },
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.secondary,
      tabBarLabelPosition: 'below-icon',
      tabBarLabelStyle: styles.label,
      tabBarHideOnKeyboard: true,
      tabBarStyle: [styles.bar, { marginBottom: margin }],
    }}>
      <Tabs.Screen name="index" options={{ title: 'Главная', tabBarIcon: ({ focused }) => <Icon name={focused ? 'home-variant' : 'home-variant-outline'} color={focused ? colors.primary : colors.secondary} /> }} />
      <Tabs.Screen name="doctors" options={{ title: 'Врачи', tabBarIcon: ({ focused }) => <Icon name={focused ? 'account-group' : 'account-group-outline'} color={focused ? colors.primary : colors.secondary} /> }} />
      <Tabs.Screen name="appointments" options={{ title: 'Записи', tabBarIcon: ({ focused }) => <Icon name={focused ? 'calendar-check' : 'calendar-blank-outline'} color={focused ? colors.primary : colors.secondary} /> }} />
      <Tabs.Screen name="chats" options={{ title: 'Чаты', tabBarIcon: ({ focused }) => <Icon name={focused ? 'chat' : 'chat-outline'} color={focused ? colors.primary : colors.secondary} /> }} />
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
    boxShadow: '0 4px 18px rgba(32,48,68,0.11)',
  },
  label: { fontSize: 12, fontWeight: '600' },
});
