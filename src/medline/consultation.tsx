import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { clinic, getDoctor, priceLabel } from './catalog';
import { useDemo } from './store';
import { Avatar, colors, common, Empty, Header, Icon, MissingDoctor, Page, PrimaryButton } from './ui';

function toDoctor(id: string) {
  router.replace({ pathname: '/doctor/[id]', params: { id } });
}

function backToCatalog() {
  if (router.canGoBack()) router.back();
  else router.replace('/doctors');
}

export function ProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const doctor = getDoctor(id);
  if (!doctor) return <MissingDoctor />;
  return (
    <Page brand={false}>
      <Header title="Профиль врача" onBack={backToCatalog} />
      <View style={[common.card, styles.profile]}>
        <Avatar id={doctor.id} size={108} />
        <Text accessibilityRole="header" style={common.title}>{doctor.name}</Text>
        <Text style={common.text}>{doctor.specialty}</Text>
        <Text style={common.muted}>{clinic} · Стаж {doctor.experience} лет</Text>
      </View>
      <View style={[common.card, styles.details]}>
        <Text style={common.section}>О враче</Text>
        <Text style={common.text}>{doctor.description}</Text>
      </View>
      <View style={[common.card, styles.details]}>
        <Text style={common.section}>Консультация в чате</Text>
        <Text style={styles.amount}>{priceLabel(doctor.price)}</Text>
        <PrimaryButton title="Перейти к оплате" onPress={() => router.push({ pathname: '/payment/[id]', params: { id } })} />
      </View>
    </Page>
  );
}

export function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pay } = useDemo();
  const confirmed = useRef(false);
  const doctor = getDoctor(id);
  if (!doctor) return <MissingDoctor />;

  function cancel() {
    if (router.canGoBack()) router.back();
    else toDoctor(id);
  }

  function confirm() {
    if (confirmed.current) return;
    confirmed.current = true;
    pay(id);
    router.replace({ pathname: '/chat/[id]', params: { id } });
  }

  return (
    <Page brand={false}>
      <Header title="Оплата консультации" onBack={cancel} />
      <View style={[common.card, common.row]}>
        <Avatar id={id} />
        <View style={common.fill}>
          <Text style={common.name}>{doctor.name}</Text>
          <Text style={common.muted}>{doctor.specialty}</Text>
        </View>
      </View>
      <View style={[common.card, styles.details]}>
        <Text style={common.muted}>К оплате</Text>
        <Text style={styles.amount}>{priceLabel(doctor.price)}</Text>
        <View style={[common.row, styles.notice]}>
          <Icon name="information-outline" size={21} />
          <Text style={[common.text, common.fill]}>Тестовая оплата. Деньги не спишутся.</Text>
        </View>
        <PrimaryButton title="Подтвердить тестовую оплату" onPress={confirm} />
        <Pressable accessibilityRole="button" onPress={cancel} style={styles.cancel}>
          <Text style={common.link}>Отмена</Text>
        </Pressable>
      </View>
    </Page>
  );
}

export function ChatsScreen() {
  const { conversations } = useDemo();
  return (
    <Page>
      <Text accessibilityRole="header" style={common.title}>Чаты</Text>
      {Object.keys(conversations).length === 0 && (
        <>
          <Empty title="У вас пока нет чатов" detail="Выберите врача и подтвердите тестовую оплату, чтобы начать переписку." />
          <PrimaryButton title="Выбрать врача" onPress={() => router.navigate('/doctors')} />
        </>
      )}
      {Object.entries(conversations).map(([id, messages]) => {
        const doctor = getDoctor(id)!;
        return (
          <Pressable key={id} accessibilityRole="button"
            onPress={() => router.push({ pathname: '/chat/[id]', params: { id } })}
            style={[common.card, common.row]}>
            <Avatar id={id} round />
            <View style={common.fill}>
              <Text style={common.name}>{doctor.name}</Text>
              <Text style={common.muted} numberOfLines={1}>{messages.at(-1)?.text}</Text>
            </View>
            <Icon name="chevron-right" size={20} />
          </Pressable>
        );
      })}
    </Page>
  );
}

export function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { conversations, send } = useDemo();
  const [draft, setDraft] = useState('');
  const [webHeight, setWebHeight] = useState<number>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !window.visualViewport) return;
    const viewport = window.visualViewport;
    const resize = () => setWebHeight(viewport.height);
    resize();
    viewport.addEventListener('resize', resize);
    return () => viewport.removeEventListener('resize', resize);
  }, []);
  const doctor = getDoctor(id);
  if (!doctor) return <MissingDoctor />;
  const messages = conversations[id];

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/chats');
  }

  function submit() {
    if (!draft.trim()) return;
    send(id, draft);
    setDraft('');
  }

  if (!messages) {
    return (
      <Page brand={false}>
        <Header title={doctor.name} doctorId={id} onBack={back} />
        <Empty title="Чат откроется после тестовой оплаты" />
        <PrimaryButton title="Открыть профиль" onPress={() => toDoctor(id)} />
      </Page>
    );
  }

  return (
    <SafeAreaView style={[common.page, { maxHeight: webHeight }]} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.chatHeader}><Header title={doctor.name} doctorId={id} onBack={back} /></View>
        <ScrollView style={common.scroll} ref={scroll} keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          contentContainerStyle={styles.messages}>
          {messages.map((message, index) => (
            <View key={index} style={[styles.message, message.from === 'patient' && styles.patientMessage]}>
              {message.from === 'doctor' && <Avatar id={id} round size={30} />}
              <View style={[styles.bubble, message.from === 'patient' && styles.patientBubble]}>
                <Text style={common.text}>{message.text}</Text>
                <Text style={styles.timestamp}>{message.time}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
        <View style={[common.row, styles.composer]}>
          <TextInput accessibilityLabel="Сообщение" placeholder="Сообщение" placeholderTextColor={colors.secondary}
            returnKeyType="send" submitBehavior="submit" maxLength={1000} value={draft}
            onChangeText={setDraft} onSubmitEditing={submit} style={[common.fill, styles.messageInput]} />
          <Pressable accessibilityRole="button" accessibilityLabel="Отправить" disabled={!draft.trim()}
            onPress={submit} style={[styles.send, !draft.trim() && styles.sendDisabled]}>
            <Icon name="send" size={21} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  profile: { alignItems: 'center', paddingVertical: 24, gap: 7 },
  details: { gap: 12 },
  amount: { fontSize: 28, fontWeight: '800', color: colors.text },
  notice: { backgroundColor: colors.blue, borderRadius: 13, padding: 12 },
  cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  keyboard: { flex: 1 },
  chatHeader: { paddingHorizontal: 15, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border },
  messages: { gap: 11, padding: 15 },
  message: { flexDirection: 'row', gap: 7, alignItems: 'flex-start', alignSelf: 'flex-start', maxWidth: '91%' },
  patientMessage: { alignSelf: 'flex-end', maxWidth: '84%' },
  bubble: { flexShrink: 1, borderRadius: 17, borderWidth: 1, borderColor: colors.border, padding: 10, backgroundColor: colors.white },
  patientBubble: { borderColor: colors.blue, backgroundColor: colors.blue },
  timestamp: { alignSelf: 'flex-end', color: colors.secondary, fontSize: 12, marginTop: 2 },
  composer: { padding: 8, borderRadius: 28, borderColor: colors.border, borderWidth: 1, backgroundColor: colors.white, marginHorizontal: 12, marginBottom: 8, gap: 8 },
  messageInput: { color: colors.text, minHeight: 44, paddingHorizontal: 13, fontSize: 16 },
  send: { height: 44, width: 44, borderRadius: 22, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  sendDisabled: { backgroundColor: colors.secondary },
});
