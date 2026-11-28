import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useIsFocused } from 'expo-router';
import { type ComponentProps, type ReactNode } from 'react';
import { Image, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getDoctor } from './catalog';
import { useLocale } from './locale';
import { doctorSpecialty } from './localized-catalog';
import { MotionPressable, webReveal } from './motion';

export const colors = {
  primary: '#2457A6',
  blue: '#EAF1FB',
  mint: '#E1F2E8',
  background: '#F7F9FC',
  white: '#FFFFFF',
  text: '#203044',
  secondary: '#475569',
  border: '#DCE4EF',
  line: '#E5EBF3',
};

export const pageWidth = 480;
export const pageGutter = 16;

export const common = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: pageWidth, alignSelf: 'center' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: pageGutter, paddingTop: 12, paddingBottom: 24, gap: 16 },
  title: { color: colors.text, fontSize: 26, lineHeight: 32, fontWeight: '700' },
  section: { color: colors.text, fontSize: 20, lineHeight: 26, fontWeight: '700' },
  name: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: '700' },
  text: { color: colors.text, fontSize: 16, lineHeight: 24 },
  muted: { color: colors.secondary, fontSize: 14, lineHeight: 20 },
  link: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fill: { flex: 1, minWidth: 0 },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 18,
    padding: 12,
    boxShadow: '0 2px 8px rgba(32,48,68,0.04)',
  },
});

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon({ name, size = 22, color = colors.primary }: { name: IconName; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} accessible={false} aria-hidden />;
}

const portraits: Record<string, number> = {
  aidana: require('../../assets/aidana.jpg'),
  erlan: require('../../assets/erlan.jpg'),
  dinara: require('../../assets/dinara.jpg'),
  nurlan: require('../../assets/nurlan.jpg'),
  bekzat: require('../../assets/bekzat.jpg'),
  aliya: require('../../assets/aliya.jpg'),
  madi: require('../../assets/madi.jpg'),
  aigerim: require('../../assets/aigerim.jpg'),
  ruslan: require('../../assets/ruslan.jpg'),
};

export function Avatar({ id, size = 56, round = false, style }: {
  id: string; size?: number; round?: boolean; style?: ComponentProps<typeof Image>['style'];
}) {
  return <Image accessible={false} source={portraits[id]}
    style={[{ width: size, height: size, borderRadius: round ? size / 2 : 12, backgroundColor: colors.blue }, style]} />;
}

export function Brand() {
  const { t } = useLocale();
  return (
    <View style={[common.row, styles.brandBar]}>
      <View style={[common.row, common.fill, styles.brandRow]}>
        <Icon name="plus-box-outline" size={23} />
        <Text style={styles.brand}>MEDLINE</Text>
        <Text style={styles.badge}>{t('Демо-версия', 'Демо-нұсқа', 'Demo')}</Text>
      </View>
      <IconButton name="cog-outline" compact label={t('Настройки', 'Баптаулар', 'Settings')} onPress={() => router.push('/settings')} />
      <IconButton name="bell-outline" compact label={t('Уведомления', 'Хабарландырулар', 'Notifications')} onPress={() => router.push('/notifications')} />
    </View>
  );
}

export function Page({ children, brand = true, compact = false, footer }: {
  children: ReactNode; brand?: boolean; compact?: boolean; footer?: ReactNode;
}) {
  const focused = useIsFocused();
  return (
    <SafeAreaView {...webReveal('screen', focused)} style={[common.page, Platform.OS === 'web' && !focused && styles.hidden]} edges={footer ? ['top', 'bottom', 'left', 'right'] : ['top', 'left', 'right']}>
      <ScrollView style={common.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[common.content, compact && styles.compactContent]}>
        {brand && <Brand />}
        {children}
      </ScrollView>
      {footer && <View style={styles.footer}>{footer}</View>}
    </SafeAreaView>
  );
}

export function BackButton({ onPress }: { onPress: () => void }) {
  const { t } = useLocale();
  return <IconButton name="chevron-left" label={t('Назад', 'Артқа', 'Back')} onPress={onPress} />;
}

export function IconButton({ name, label, onPress, compact = false }: {
  name: IconName;
  label: string;
  onPress: () => void;
  compact?: boolean;
}) {
  return (
    <MotionPressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      hitSlop={compact ? 4 : undefined} style={[styles.iconButton, compact && styles.compactIcon]}>
      <Icon name={name} size={name === 'chevron-left' ? 25 : 20} />
    </MotionPressable>
  );
}

export function Header({ title, doctorId, onBack, actions }: { title: string; doctorId?: string; onBack: () => void; actions?: ReactNode }) {
  const { language } = useLocale();
  const doctor = doctorId ? getDoctor(doctorId) : undefined;
  return (
    <View style={[common.row, doctor && styles.doctorHeader]}>
      <BackButton onPress={onBack} />
      {doctor && <Avatar id={doctor.id} size={42} round />}
      <View style={common.fill}>
        <Text accessibilityRole="header" style={doctor ? common.name : common.section}>{title}</Text>
        {doctor && <Text style={common.muted}>{doctorSpecialty(doctor, language)}</Text>}
      </View>
      {actions}
    </View>
  );
}

export function DemoDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <Modal transparent visible onRequestClose={onClose}>
      <View style={styles.dialogBackdrop}>
        <View accessibilityViewIsModal style={[common.card, styles.dialog]}>
          <View style={common.row}>
            <Text accessibilityRole="header" style={[common.section, common.fill]}>{title}</Text>
            <IconButton label={t('Закрыть', 'Жабу', 'Close')} name="close" onPress={onClose} />
          </View>
          <ScrollView style={styles.dialogScroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.dialogContent}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function PrimaryButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <MotionPressable accessibilityRole="button" onPress={onPress} style={styles.primary}>
      <Text style={styles.buttonText}>{title}</Text>
    </MotionPressable>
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
  const { t } = useLocale();
  return (
    <Page>
      <Empty title={t('Врач не найден', 'Дәрігер табылмады', 'Doctor not found')} />
      <PrimaryButton title={t('К списку врачей', 'Дәрігерлер тізіміне', 'All doctors')} onPress={() => router.replace('/doctors')} />
    </Page>
  );
}

const styles = StyleSheet.create({
  hidden: { display: 'none' },
  compactContent: { gap: 10 },
  footer: { backgroundColor: colors.white, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingHorizontal: pageGutter, paddingVertical: 10 },
  brandBar: { gap: 6 },
  brandRow: { gap: 6, flexWrap: 'wrap' },
  brand: { color: colors.text, fontSize: 18, fontWeight: '800', letterSpacing: -0.35 },
  badge: { backgroundColor: colors.blue, color: colors.primary, fontSize: 11, fontWeight: '600', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 14 },
  iconButton: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44, backgroundColor: colors.white, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  compactIcon: { width: 36, height: 36, borderRadius: 18 },
  doctorHeader: { gap: 7 },
  dialogBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(32,48,68,0.28)' },
  dialog: { width: '100%', maxWidth: 420, maxHeight: '88%', padding: 16, gap: 12 },
  dialogScroll: { flexGrow: 0 },
  dialogContent: { gap: 10 },
  primary: { minHeight: 48, justifyContent: 'center', alignItems: 'center', padding: 12, borderRadius: 14, backgroundColor: colors.primary },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
