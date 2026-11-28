import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { clinic, getDoctor, priceLabel } from './catalog';
import { DoctorRating, useExperienceLabel } from './doctor-ui';
import { useLocale } from './locale';
import { doctorDescription, doctorName, doctorSpecialty } from './localized-catalog';
import { Avatar, BackButton, colors, common, Icon, MissingDoctor, Page, PrimaryButton } from './ui';

export function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const doctor = getDoctor(id);
  return doctor ? <DoctorProfile doctor={doctor} /> : <MissingDoctor />;
}

function DoctorProfile({ doctor }: { doctor: NonNullable<ReturnType<typeof getDoctor>> }) {
  const { language, t } = useLocale();
  const { id, experience, price } = doctor;
  const specialty = doctorSpecialty(doctor, language);
  const years = useExperienceLabel(experience);

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/doctors');
  }

  return (
    <Page brand={false} footer={
      <PrimaryButton title={t('Начать онлайн-консультацию', 'Онлайн кеңесті бастау', 'Start an online consultation')}
        onPress={() => router.push({ pathname: '/payment/[id]', params: { id } })} />
    }>
      <View>
        <View style={styles.hero}>
          <Avatar id={id} size={224} style={styles.portrait} />
          <View style={styles.back}><BackButton onPress={back} /></View>
        </View>
        <View style={[common.card, styles.identity]}>
          <Text accessibilityRole="header" style={common.title}>{doctorName(doctor, language)}</Text>
          <Text style={[common.text, styles.specialty]}>{specialty}</Text>
          <View style={[common.row, styles.stats]}>
            <DoctorRating id={id} />
            <View style={[common.row, styles.experience]}>
              <Icon name="briefcase-outline" size={16} />
              <Text style={common.muted}>{years}</Text>
            </View>
          </View>
        </View>
      </View>
      <View style={[common.card, common.row, styles.service]}>
        <View style={styles.iconBox}><Icon name="message-text-outline" /></View>
        <View style={common.fill}>
          <Text style={common.name}>{t('Консультация в чате', 'Чаттағы кеңес', 'Chat consultation')}</Text>
          <Text style={common.muted}>{t('Без записи на приём', 'Қабылдауға жазылусыз', 'No appointment needed')}</Text>
        </View>
        <Text style={styles.price}>{priceLabel(price)}</Text>
      </View>
      <View style={[common.card, styles.section]}>
        <Text accessibilityRole="header" style={common.section}>{t('О враче', 'Дәрігер туралы', 'About the doctor')}</Text>
        <Text style={common.text}>{doctorDescription(doctor, language)}</Text>
        <View style={styles.specialtyPill}><Text style={common.link}>{specialty}</Text></View>
      </View>
      <View style={[common.card, styles.section]}>
        <Text accessibilityRole="header" style={common.section}>{t('Образование', 'Білімі', 'Education')}</Text>
        <View style={common.row}>
          <View style={styles.iconBox}><Icon name="school-outline" /></View>
          <View style={common.fill}>
            <Text style={common.name}>{t('Медицинская академия «Арман»', '«Арман» медицина академиясы', 'Arman Medical Academy')}</Text>
            <Text style={common.muted}>{t('Высшее медицинское образование', 'Жоғары медициналық білім', 'Medical degree')}</Text>
          </View>
        </View>
      </View>
      <View style={[common.card, styles.section]}>
        <Text accessibilityRole="header" style={common.section}>{t('Клиника', 'Клиника', 'Clinic')}</Text>
        <View style={common.row}>
          <View style={styles.iconBox}><Icon name="hospital-building" /></View>
          <View style={common.fill}>
            <Text style={common.name}>{t(clinic, '«Медлайн» клиникасы', 'Medline Clinic')}</Text>
            <Text style={common.muted}>{t('Многопрофильная клиника', 'Көпсалалы клиника', 'Multispecialty clinic')}</Text>
          </View>
        </View>
      </View>
      <Text style={common.muted}>{t('Демонстрационный профиль', 'Демонстрациялық профиль', 'Demo profile')}</Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { height: 232, borderRadius: 24, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  portrait: { borderRadius: 20, marginBottom: -13, backgroundColor: colors.mint },
  back: { position: 'absolute', top: 12, left: 12 },
  identity: { borderRadius: 22, marginTop: -22, padding: 16, gap: 4 },
  specialty: { color: colors.primary, fontWeight: '600' },
  stats: { flexWrap: 'wrap', marginTop: 9, rowGap: 6, columnGap: 16 },
  experience: { gap: 5, flexShrink: 1 },
  service: { padding: 12, gap: 10, backgroundColor: colors.blue },
  price: { color: colors.primary, fontWeight: '700', flexShrink: 0, fontSize: 17, fontVariant: ['tabular-nums'] },
  iconBox: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.white, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  section: { padding: 14, gap: 10 },
  specialtyPill: { alignSelf: 'flex-start', backgroundColor: colors.mint, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 11 },
});
