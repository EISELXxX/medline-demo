import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { languages, useAccess } from './access';
import { useLocale } from './locale';
import { MotionPressable } from './motion';
import { colors, common, Header, Icon, Page } from './ui';

export function SettingsScreen() {
  const { session, signOut } = useAccess();
  const { language, setLanguage, t } = useLocale();
  const account = session?.kind === 'account' ? session : null;

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <Page brand={false}>
      <Header title={t('Настройки', 'Баптаулар', 'Settings')} onBack={back} />
      <View style={[common.card, common.row]}>
        <View style={styles.avatar}><Icon name="account-outline" /></View>
        <View style={common.fill}>
          <Text style={common.name}>{account ? t('Демо-аккаунт', 'Демо есептік жазба', 'Demo account') : t('Гость', 'Қонақ', 'Guest')}</Text>
          {account && <Text style={common.muted}>{account.phone}</Text>}
        </View>
      </View>
      <View style={[common.card, styles.section]}>
        <Text accessibilityRole="header" style={common.section}>{t('Язык приложения', 'Қолданба тілі', 'App language')}</Text>
        {languages.map(({ id, label }) => (
          <MotionPressable key={id} accessibilityRole="button" accessibilityState={{ selected: language === id }}
            style={[common.row, styles.option, language === id && styles.selected]}
            onPress={() => setLanguage(id)}>
            <Text style={[common.name, common.fill]}>{label}</Text>
            {language === id && <Icon name="check" size={20} />}
          </MotionPressable>
        ))}
      </View>
      <MotionPressable accessibilityRole="button" style={[common.card, common.row, styles.exit]} onPress={signOut}>
        <Icon name="logout" size={21} />
        <Text style={[common.name, common.fill, styles.exitLabel]}>
          {account ? t('Выйти из аккаунта', 'Есептік жазбадан шығу', 'Sign out') : t('Выйти из демо', 'Демодан шығу', 'Exit demo')}
        </Text>
        <Icon name="chevron-right" size={19} />
      </MotionPressable>
    </Page>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blue },
  section: { gap: 8 },
  option: { minHeight: 48, borderRadius: 13, paddingHorizontal: 10 },
  selected: { backgroundColor: colors.blue },
  exit: { minHeight: 52 },
  exitLabel: { color: colors.primary },
});
