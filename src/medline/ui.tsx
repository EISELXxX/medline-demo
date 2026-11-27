import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useIsFocused } from 'expo-router';
import { type ComponentProps, type ReactNode } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getDoctor } from './catalog';

export const colors = {
  primary: '#2457A6',
  blue: '#EAF1FB',
  mint: '#E1F2E8',
  background: '#F7F9FC',
  white: '#FFFFFF',
  text: '#203044',
  secondary: '#475569',
  border: '#DCE4EF',
};

export const common = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 20, gap: 16 },
  title: { color: colors.text, fontSize: 28, fontWeight: '800' },
  section: { color: colors.text, fontSize: 20, fontWeight: '700' },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  text: { color: colors.text, fontSize: 16, lineHeight: 23 },
  muted: { color: colors.secondary, fontSize: 14, lineHeight: 20 },
  link: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fill: { flex: 1, minWidth: 0 },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 18,
    padding: 14,
    boxShadow: '0 3px 10px rgba(32,48,68,0.05)',
  },
});

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon({ name, size = 23, color = colors.primary }: { name: IconName; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} accessible={false} aria-hidden />;
}

const portraits: Record<string, number> = {
  aidana: require('../../assets/aidana.png'),
  erlan: require('../../assets/erlan.png'),
  dinara: require('../../assets/dinara.png'),
  nurlan: require('../../assets/nurlan.png'),
  bekzat: require('../../assets/bekzat.png'),
  aliya: require('../../assets/aliya.png'),
};

export function Avatar({ id, size = 56, round = false }: { id: string; size?: number; round?: boolean }) {
  return <Image source={portraits[id]} style={{ width: size, height: size, borderRadius: round ? size / 2 : 12, backgroundColor: colors.blue }} />;
}

export function Brand() {
  return (
    <View style={common.row}>
      <Icon name="plus-box-outline" size={26} />
      <Text style={styles.brand}>MEDLINE</Text>
      <Text style={styles.badge}>Демо-версия</Text>
    </View>
  );
}

export function Page({ children, brand = true }: { children: ReactNode; brand?: boolean }) {
  const focused = useIsFocused();
  return (
    <SafeAreaView style={[common.page, Platform.OS === 'web' && !focused && styles.hidden]} edges={['top', 'left', 'right']}>
      <ScrollView style={common.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={common.content}>
        {brand && <Brand />}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Назад" onPress={onPress} style={styles.iconButton}>
      <Icon name="chevron-left" size={25} />
    </Pressable>
  );
}

export function Header({ title, doctorId, onBack }: { title: string; doctorId?: string; onBack: () => void }) {
  const doctor = doctorId ? getDoctor(doctorId) : undefined;
  return (
    <View style={common.row}>
      <BackButton onPress={onBack} />
      {doctor && <Avatar id={doctor.id} size={42} round />}
      <View style={common.fill}>
        <Text accessibilityRole="header" style={doctor ? common.name : common.section}>{title}</Text>
        {doctor && <Text style={common.muted}>{doctor.specialty}</Text>}
      </View>
    </View>
  );
}

export function PrimaryButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

export function Empty({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={[common.card, { gap: 5 }]}>
      <Text style={common.name}>{title}</Text>
      {detail && <Text style={common.muted}>{detail}</Text>}
    </View>
  );
}

export function MissingDoctor() {
  return (
    <Page>
      <Empty title="Врач не найден" />
      <PrimaryButton title="К списку врачей" onPress={() => router.replace('/doctors')} />
    </Page>
  );
}

const styles = StyleSheet.create({
  hidden: { display: 'none' },
  brand: { color: colors.text, fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  badge: { backgroundColor: colors.blue, color: colors.primary, fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
  iconButton: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44, backgroundColor: colors.white, borderRadius: 22, borderWidth: 1, borderColor: colors.border },
  primary: { minHeight: 48, justifyContent: 'center', alignItems: 'center', padding: 12, borderRadius: 14, backgroundColor: colors.primary },
  pressed: { opacity: 0.85 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
