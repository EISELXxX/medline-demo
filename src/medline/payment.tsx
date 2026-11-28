import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getDoctor, priceLabel } from './catalog';
import { useLocale } from './locale';
import { doctorName, doctorSpecialty } from './localized-catalog';
import { MotionPressable, MotionReveal } from './motion';
import { useDemo } from './store';
import { Avatar, colors, common, Header, Icon, type IconName, MissingDoctor, Page, PrimaryButton } from './ui';

const confirmationDuration = 1700;

export function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const doctor = getDoctor(id);
  return doctor ? <Checkout key={id} doctor={doctor} /> : <MissingDoctor />;
}

function Checkout({ doctor }: { doctor: NonNullable<ReturnType<typeof getDoctor>> }) {
  const { language, t } = useLocale();
  const { pay } = useDemo();
  const focused = useIsFocused();
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState<'kaspi' | 'card'>('kaspi');
  const confirmed = useRef(false);
  const opened = useRef(false);
  const { id } = doctor;
  const name = doctorName(doctor, language);
  const price = priceLabel(doctor.price);
  const service = t('Консультация в чате', 'Чаттағы кеңес', 'Chat consultation');
  const titles = [t('Детали', 'Мәліметтер', 'Details'), t('Оплата', 'Төлем', 'Payment'), t('Подтверждение', 'Растау', 'Confirmation')];
  const methods = [
    { id: 'kaspi', label: 'Kaspi', icon: 'cellphone' },
    { id: 'card', label: t('Банковская карта', 'Банк картасы', 'Bank card'), icon: 'credit-card-outline' },
  ] as const;

  function openChat() {
    if (opened.current) return;
    opened.current = true;
    router.replace({ pathname: '/chat/[id]', params: { id } });
  }

  useEffect(() => {
    if (step !== 2 || !focused) return;
    const timer = setTimeout(openChat, confirmationDuration);
    return () => clearTimeout(timer);
  }, [focused, id, step]);

  function backToProfile() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/doctor/[id]', params: { id } });
  }

  function confirm() {
    if (confirmed.current) return;
    confirmed.current = true;
    pay(id);
    setStep(2);
  }

  const action = [
    t('Перейти к оплате', 'Төлемге өту', 'Continue to payment'),
    t('Подтвердить тестовую оплату', 'Сынақ төлемін растау', 'Confirm test payment'),
    t('Открыть чат', 'Чатты ашу', 'Open chat'),
  ][step];

  return (
    <Page key={step} brand={false} footer={
      <PrimaryButton title={action} onPress={step === 0 ? () => setStep(1) : step === 1 ? confirm : openChat} />
    }>
      {step < 2 ? <Header title={step === 0
        ? t('Онлайн-консультация', 'Онлайн кеңес', 'Online consultation')
        : t('Оплата консультации', 'Кеңес үшін төлем', 'Consultation payment')}
        onBack={step === 1 ? () => setStep(0) : backToProfile} />
        : <Text accessibilityRole="header" style={common.title}>{titles[2]}</Text>}
      <View style={[common.card, styles.stepper]}>
        <View style={styles.track} />
        {titles.map((title, index) => (
          <View key={title} style={styles.step} aria-current={step === index ? 'step' : undefined}
            accessibilityLabel={`${index + 1}. ${title}`}>
            <View style={[styles.stepBadge, index === step && styles.currentStep, index < step && styles.doneStep]}>
              {index < step ? <Icon name="check" size={18} color="#225941" />
                : <Text style={[styles.number, index === step && styles.currentNumber]}>{index + 1}</Text>}
            </View>
            <Text style={[styles.stepLabel, index === step && common.link]}>{title}</Text>
          </View>
        ))}
      </View>

      {step === 2 ? (
        <MotionReveal animate kind="message" style={[common.card, styles.success]}>
          <View style={styles.check}><Icon name="check" color="#225941" size={33} /></View>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[common.section, styles.center]}>
            {t('Тестовая оплата прошла', 'Сынақ төлемі сәтті өтті', 'Test payment successful')}
          </Text>
          <Text style={[common.text, styles.center]}>{t('Сейчас откроется чат с врачом.', 'Қазір дәрігермен чат ашылады.', 'Your chat with the doctor will open now.')}</Text>
          <Text style={[common.name, styles.center]}>{name} · {price}</Text>
        </MotionReveal>
      ) : (
        <MotionReveal animate={step > 0} kind="content" style={styles.sections}>
          <View style={[common.card, styles.card]}>
            <Text style={common.section}>{t('Детали консультации', 'Кеңес мәліметтері', 'Consultation details')}</Text>
            <View style={common.row}>
              <Avatar id={id} size={48} />
              <View style={common.fill}>
                <Text style={common.name}>{name}</Text>
                <Text style={common.muted}>{doctorSpecialty(doctor, language)}</Text>
              </View>
            </View>
            <View style={common.row}>
              <PaymentIcon name="message-text-outline" />
              <View style={common.fill}>
                <Text style={common.name}>{service}</Text>
                <Text style={common.muted}>{t('Без записи на приём', 'Қабылдауға жазылусыз', 'No appointment needed')}</Text>
              </View>
            </View>
          </View>

          <View style={[common.card, styles.card]}>
            <Text style={common.section}>{t('К оплате', 'Төлем сомасы', 'Payment summary')}</Text>
            <View style={common.row}>
              <Text style={[common.muted, common.fill]}>{t('Стоимость консультации', 'Кеңес құны', 'Consultation fee')}</Text>
              <Text style={styles.amount}>{price}</Text>
            </View>
            <View style={[common.row, styles.total]}>
              <Text style={[common.name, common.fill]}>{t('Итого', 'Барлығы', 'Total')}</Text>
              <Text style={[styles.amount, styles.totalAmount]}>{price}</Text>
            </View>
          </View>

          {step === 1 && (
            <View style={[common.card, styles.card]}>
              <Text style={common.section}>{t('Способ оплаты', 'Төлем тәсілі', 'Payment method')}</Text>
              <View accessibilityRole="radiogroup" style={styles.methods}>
                {methods.map(({ id, label, icon }) => (
                  <MotionPressable key={id} accessibilityRole="radio" aria-checked={method === id}
                    onPress={() => setMethod(id)} style={[common.row, styles.method, method === id && styles.selectedMethod]}>
                    <PaymentIcon name={icon} />
                    <Text style={[common.name, common.fill]}>{label}</Text>
                    <Icon name={method === id ? 'radiobox-marked' : 'radiobox-blank'} size={21} />
                  </MotionPressable>
                ))}
              </View>
            </View>
          )}

          <View style={[common.row, styles.notice]}>
            <Icon name="information-outline" size={21} />
            <Text style={[common.text, common.fill]}>{t('Тестовая оплата. Деньги не спишутся.',
              'Сынақ төлемі. Ақша алынбайды.', 'Test payment. You will not be charged.')}</Text>
          </View>
          <MotionPressable accessibilityRole="button" onPress={backToProfile} style={styles.cancel}>
            <Text style={common.link}>{t('Отмена', 'Бас тарту', 'Cancel')}</Text>
          </MotionPressable>
        </MotionReveal>
      )}
    </Page>
  );
}

function PaymentIcon({ name }: { name: IconName }) {
  return <View style={styles.iconBox}><Icon name={name} size={20} /></View>;
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', padding: 13, gap: 4 },
  track: { position: 'absolute', top: 29, left: '17%', right: '17%', height: 2, backgroundColor: colors.border },
  step: { flex: 1, minWidth: 0, alignItems: 'center', gap: 5 },
  stepBadge: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  currentStep: { backgroundColor: colors.primary },
  doneStep: { backgroundColor: colors.mint },
  number: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  currentNumber: { color: colors.white },
  stepLabel: { color: colors.secondary, textAlign: 'center', fontSize: 13, lineHeight: 19 },
  sections: { gap: 12 },
  card: { padding: 14, gap: 10 },
  iconBox: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  total: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingTop: 10 },
  amount: { flexShrink: 0, color: colors.text, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  totalAmount: { color: colors.primary, fontSize: 23, lineHeight: 29 },
  methods: { gap: 6 },
  method: { gap: 8, padding: 6, minHeight: 49, borderRadius: 13, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  selectedMethod: { backgroundColor: colors.blue, borderColor: colors.primary },
  notice: { backgroundColor: colors.blue, borderRadius: 13, padding: 12 },
  cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  success: { alignItems: 'center', paddingVertical: 26, gap: 12 },
  check: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
