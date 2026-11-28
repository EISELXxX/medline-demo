import { createContext, type ComponentRef, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { normalizeDemoPhone, readDemoAccess, type DemoSession } from './access-model';
import { useLocale, type Language } from './locale';
import { MotionPressable } from './motion';
import { colors, common, Icon, Page, PrimaryButton } from './ui';

const storageKey = 'medline-demo-access-v1';

type Access = {
  ready: boolean;
  session: DemoSession | null;
  enterGuest: () => void;
  enterAccount: (phone: string) => void;
  signOut: () => void;
};

const AccessContext = createContext<Access | null>(null);

export const languages = [
  { id: 'ru', label: 'Русский' },
  { id: 'kk', label: 'Қазақша' },
  { id: 'en', label: 'English' },
] as const satisfies readonly { id: Language; label: string }[];

export function AccessProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(Platform.OS !== 'web');
  const [session, setSession] = useState<DemoSession | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    try {
      setSession(readDemoAccess(window.sessionStorage.getItem(storageKey)));
    } catch {
      setSession(null);
    } finally {
      setReady(true);
    }
  }, []);

  function update(next: DemoSession | null) {
    setSession(next);
    if (Platform.OS !== 'web') return;
    try {
      if (next) window.sessionStorage.setItem(storageKey, JSON.stringify(next));
      else window.sessionStorage.removeItem(storageKey);
    } catch {
      // The current demo remains usable when browser storage is blocked.
    }
  }

  return (
    <AccessContext.Provider value={{
      ready,
      session,
      enterGuest: () => update({ kind: 'guest' }),
      enterAccount: (value) => {
        const phone = normalizeDemoPhone(value);
        if (phone) update({ kind: 'account', phone });
      },
      signOut: () => update(null),
    }}>
      {children}
    </AccessContext.Provider>
  );
}

export function useAccess() {
  const value = useContext(AccessContext);
  if (!value) throw new Error('AccessProvider is required');
  return value;
}

export function AccessScreen() {
  const { enterAccount, enterGuest } = useAccess();
  const { language, setLanguage, t } = useLocale();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  const normalizedPhone = normalizeDemoPhone(phone);
  const phoneError = submitted && !normalizedPhone
    ? t('Введите номер в формате +7 701 123 45 67.', 'Нөмірді +7 701 123 45 67 пішімінде енгізіңіз.', 'Enter a number in the format +7 701 123 45 67.')
    : '';
  const passwordError = submitted && password.trim().length < 6
    ? t('Пароль должен содержать не менее 6 символов.', 'Құпиясөз кемінде 6 таңбадан тұруы керек.', 'Use at least 6 characters for the password.')
    : '';
  const phoneLabel = t('Номер телефона', 'Телефон нөмірі', 'Phone number');
  const passwordLabel = t('Пароль', 'Құпиясөз', 'Password');

  function register() {
    setSubmitted(true);
    if (!normalizedPhone || password.trim().length < 6) return;
    setPassword('');
    Keyboard.dismiss();
    enterAccount(normalizedPhone);
  }

  return (
    <Page brand={false}>
      <View style={styles.brand}>
        <Icon name="plus-box-outline" size={28} />
        <Text style={styles.brandName}>MEDLINE</Text>
      </View>
      <View style={[common.card, styles.form]}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={common.title}>{t('Регистрация', 'Тіркелу', 'Registration')}</Text>
          <Text style={common.muted}>
            {t('Демо-доступ. Используйте тестовый номер и пароль.', 'Демо қолжетімділік. Сынақ нөмірі мен құпиясөзді пайдаланыңыз.', 'Demo access. Use a test number and password.')}
          </Text>
        </View>
        <View style={styles.field}>
          <Text style={common.name}>{phoneLabel}</Text>
          <TextInput
            accessibilityLabel={phoneLabel} accessibilityHint={phoneError || undefined}
            style={[styles.input, !!phoneError && styles.invalid]}
            value={phone} onChangeText={setPhone} placeholder="+7 701 123 45 67"
            placeholderTextColor={colors.secondary} keyboardType="phone-pad"
            autoComplete="off" maxLength={24} returnKeyType="next"
            submitBehavior="submit" onSubmitEditing={() => passwordField.current?.focus()}
          />
          {!!phoneError && <Text accessibilityRole="alert" style={styles.error}>{phoneError}</Text>}
        </View>
        <View style={styles.field}>
          <Text style={common.name}>{passwordLabel}</Text>
          <TextInput
            ref={passwordField}
            accessibilityLabel={passwordLabel} accessibilityHint={passwordError || undefined}
            style={[styles.input, !!passwordError && styles.invalid]}
            value={password} onChangeText={setPassword} secureTextEntry
            autoCorrect={false} autoComplete="off" autoCapitalize="none" maxLength={128}
            returnKeyType="go" onSubmitEditing={register}
          />
          {!!passwordError && <Text accessibilityRole="alert" style={styles.error}>{passwordError}</Text>}
        </View>
        <PrimaryButton title={t('Зарегистрироваться', 'Тіркелу', 'Register')} onPress={register} />
        <MotionPressable accessibilityRole="button" style={styles.skip} onPress={() => { Keyboard.dismiss(); enterGuest(); }}>
          <Text style={common.link}>{t('Пропустить', 'Өткізіп жіберу', 'Skip')}</Text>
        </MotionPressable>
      </View>
      <View style={styles.languages}>
        {languages.map(({ id, label }) => (
          <MotionPressable key={id} accessibilityRole="button" accessibilityState={{ selected: language === id }}
            style={[styles.language, language === id && styles.languageActive]} onPress={() => setLanguage(id)}>
            <Text style={[common.muted, language === id && common.link]}>{label}</Text>
          </MotionPressable>
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  brand: { marginTop: 32, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  brandName: { color: colors.text, fontSize: 25, fontWeight: '800' },
  form: { gap: 16, padding: 20 },
  heading: { gap: 6 },
  field: { gap: 6 },
  input: { minHeight: 48, borderRadius: 14, borderColor: colors.border, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, color: colors.text, fontSize: 16, backgroundColor: colors.background },
  invalid: { borderColor: '#A43737' },
  error: { color: '#A43737', fontSize: 14, lineHeight: 19 },
  skip: { minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 14, backgroundColor: colors.blue },
  languages: { justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  language: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 22 },
  languageActive: { backgroundColor: colors.blue },
});
