import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { getDoctor } from './catalog';
import { doctorName, formatVisitDate } from './localized-catalog';
import { useLocale } from './locale';
import { MotionPressable } from './motion';
import { useDemo } from './store';
import { colors, common, Header, Icon, Page } from './ui';

export function NotificationsScreen() {
  const { language, t } = useLocale();
  const { schedule } = useDemo();
  const visit = schedule[0];
  const doctor = visit ? getDoctor(visit.doctorId) : undefined;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <Page brand={false}>
      <Header title={t('Уведомления', 'Хабарландырулар', 'Notifications')} onBack={goBack} />
      <Text style={common.muted}>{t('Демо-уведомления', 'Демо хабарландырулар', 'Demo notifications')}</Text>
      {visit && doctor && (
        <MotionPressable
          accessibilityRole="button"
          onPress={() => router.navigate({ pathname: '/appointments', params: { day: visit.day } })}
          style={[common.card, common.row]}
        >
          <View style={[styles.icon, styles.calendarIcon]}><Icon name="calendar-blank-outline" /></View>
          <View style={[common.fill, styles.copy]}>
            <Text style={common.name}>{t('Ближайшая запись', 'Ең жақын қабылдау', 'Upcoming appointment')}</Text>
            <Text style={common.muted}>{doctorName(doctor, language)}</Text>
            <Text style={common.link}>{formatVisitDate(visit.day, language)} · {visit.time}</Text>
          </View>
          <Icon name="chevron-right" size={20} />
        </MotionPressable>
      )}
      <MotionPressable
        accessibilityRole="button"
        onPress={() => router.navigate('/doctors')}
        style={[common.card, common.row]}
      >
        <View style={styles.icon}><Icon name="message-text-outline" /></View>
        <View style={[common.fill, styles.copy]}>
          <Text style={common.name}>{t('Консультация в чате', 'Чат арқылы кеңес', 'Chat consultation')}</Text>
          <Text style={common.muted}>{t(
            'Выберите врача в каталоге, чтобы начать консультацию.',
            'Кеңес алуды бастау үшін тізімнен дәрігерді таңдаңыз.',
            'Choose a doctor from the directory to start a consultation.',
          )}</Text>
        </View>
        <Icon name="chevron-right" size={20} />
      </MotionPressable>
    </Page>
  );
}

const styles = StyleSheet.create({
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.blue,
  },
  calendarIcon: { backgroundColor: colors.mint },
  copy: { gap: 2 },
});
