import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getDoctor } from './catalog';
import { type Attachment, type Message, messageText } from './demo';
import { useLocale } from './locale';
import { doctorName } from './localized-catalog';
import { MotionPressable, MotionReveal, useReducedMotion, webReveal } from './motion';
import { useDemo } from './store';
import { Avatar, colors, common, DemoDialog, Empty, Header, Icon, IconButton, MissingDoctor, Page, PrimaryButton } from './ui';

function toDoctor(id: string) {
  router.replace({ pathname: '/doctor/[id]', params: { id } });
}

export function ChatsScreen() {
  const { language, t } = useLocale();
  const { conversations } = useDemo();
  return (
    <Page compact>
      <Text accessibilityRole="header" style={common.title}>{t('Чаты', 'Чаттар', 'Chats')}</Text>
      {Object.keys(conversations).length === 0 && (
        <>
          <Empty title={t('У вас пока нет чатов', 'Әзірге чаттар жоқ', 'No chats yet')} detail={t(
            'Выберите врача и подтвердите тестовую оплату, чтобы начать переписку.',
            'Жазысуды бастау үшін дәрігерді таңдап, сынақ төлемін растаңыз.',
            'Choose a doctor and confirm a test payment to start a conversation.',
          )} />
          <PrimaryButton title={t('Выбрать врача', 'Дәрігерді таңдау', 'Choose a doctor')} onPress={() => router.navigate('/doctors')} />
        </>
      )}
      {Object.entries(conversations).map(([id, messages]) => {
        const doctor = getDoctor(id)!;
        const latest = messages.at(-1);
        return (
          <MotionPressable key={id} accessibilityRole="button"
            onPress={() => router.push({ pathname: '/chat/[id]', params: { id } })}
            style={[common.card, common.row]}>
            <Avatar id={id} round />
            <View style={common.fill}>
              <Text style={common.name}>{doctorName(doctor, language)}</Text>
              {latest && <Text style={common.muted} numberOfLines={1}>{messageText(latest, language)}</Text>}
            </View>
            <View style={styles.chatArrow}><Icon name="chevron-right" size={20} /></View>
          </MotionPressable>
        );
      })}
    </Page>
  );
}

export function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { language, t } = useLocale();
  const { conversations, send, attach } = useDemo();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const [draft, setDraft] = useState('');
  const [dialog, setDialog] = useState<'call' | 'attach' | 'options' | null>(null);
  const [webHeight, setWebHeight] = useState<number>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const lastScroll = useRef<{ doctor: string; messages: number }>(null);
  const nearEnd = useRef(true);
  const composing = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || !window.visualViewport) return;
    const viewport = window.visualViewport;
    const resize = () => setWebHeight(viewport.height);
    resize();
    viewport.addEventListener('resize', resize);
    return () => viewport.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    if (webHeight === undefined || (!nearEnd.current && !composing.current)) return;
    const frame = requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: false }));
    return () => cancelAnimationFrame(frame);
  }, [webHeight]);
  const doctor = getDoctor(id);
  if (!doctor) return <MissingDoctor />;
  const name = doctorName(doctor, language);
  const messages = conversations[id];
  const typing = messages?.some((message) => message.pendingReply);
  const canSend = Boolean(draft.trim());

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/chats');
  }

  function submit() {
    if (!canSend) return;
    send(id, draft);
    setDraft('');
  }

  if (!messages) {
    return (
      <Page brand={false}>
        <Header title={name} doctorId={id} onBack={back} />
        <Empty title={t('Чат откроется после тестовой оплаты', 'Чат сынақ төлемінен кейін ашылады', 'The chat opens after a test payment')} />
        <PrimaryButton title={t('Открыть профиль', 'Профильді ашу', 'Open profile')} onPress={() => toDoctor(id)} />
      </Page>
    );
  }

  function scrollToLatest(messageCount: number) {
    const previous = lastScroll.current;
    scroll.current?.scrollToEnd({
      animated: !reduced && !composing.current && previous?.doctor === id && previous.messages !== messageCount,
    });
    lastScroll.current = { doctor: id, messages: messageCount };
  }

  function sendAttachment(attachment: Attachment) {
    setDialog(null);
    attach(id, attachment);
  }

  const messageLabel = t('Сообщение', 'Хабарлама', 'Message');
  return (
    <SafeAreaView {...webReveal('screen', focused)} style={[common.page, styles.chatPage, { maxHeight: webHeight }]} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.chatHeader}>
          <Header title={name} doctorId={id} onBack={back} actions={
            <View style={styles.chatActions}>
              <IconButton name="phone-outline" compact label={t('Позвонить', 'Қоңырау шалу', 'Call')} onPress={() => setDialog('call')} />
              <IconButton name="dots-vertical" compact label={t('Меню чата', 'Чат мәзірі', 'Chat menu')} onPress={() => setDialog('options')} />
            </View>
          } />
        </View>
        <ScrollView style={common.scroll} ref={scroll} keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            if (nearEnd.current || composing.current) scrollToLatest(messages.length);
          }}
          onLayout={() => {
            if (nearEnd.current || composing.current) scroll.current?.scrollToEnd({ animated: false });
          }}
          onScroll={({ nativeEvent: { contentSize, contentOffset, layoutMeasurement } }) => {
            nearEnd.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 100;
          }} scrollEventThrottle={64}
          contentContainerStyle={styles.messages}>
          <View style={[common.row, styles.demoChat]}>
            <Icon name="message-text-outline" size={15} />
            <Text style={common.muted}>{t('Демо-переписка', 'Демо-хат алмасу', 'Demo conversation')}</Text>
          </View>
          <ChatMessages key={id} id={id} messages={messages} />
          {typing && (
            <MotionReveal animate kind="message" style={styles.message}>
              <Avatar id={id} round size={32} />
              <View style={[styles.bubble, styles.typing]}>
                <Icon name="dots-horizontal" size={21} />
                <Text accessibilityLiveRegion="polite" style={common.muted}>{t('Врач печатает…', 'Дәрігер жазып жатыр…', 'Doctor is typing…')}</Text>
              </View>
            </MotionReveal>
          )}
        </ScrollView>
        <View style={[common.row, styles.composer]}>
          <IconButton name="paperclip" label={t('Прикрепить файл', 'Файл тіркеу', 'Attach a file')} onPress={() => setDialog('attach')} />
          <TextInput accessibilityLabel={messageLabel} placeholder={messageLabel} placeholderTextColor={colors.secondary}
            returnKeyType="send" submitBehavior="submit" maxLength={1000} value={draft}
            onFocus={() => { composing.current = true; }}
            onBlur={() => { composing.current = false; }}
            onChangeText={setDraft} onSubmitEditing={submit} style={[common.fill, styles.messageInput]} />
          <MotionPressable accessibilityRole="button" accessibilityLabel={t('Отправить', 'Жіберу', 'Send')} disabled={!canSend}
            onPress={submit} style={[styles.send, !canSend && styles.sendDisabled]}>
            <Icon name="send" size={21} color={canSend ? colors.white : colors.secondary} />
          </MotionPressable>
        </View>
      </KeyboardAvoidingView>
      {dialog === 'call' && (
        <DemoDialog title={t('Демо-звонок', 'Демо-қоңырау', 'Demo call')} onClose={() => setDialog(null)}>
          <View style={[common.row, styles.call]}>
            <Avatar id={id} size={56} round />
            <View style={common.fill}>
              <Text style={common.name}>{name}</Text>
              <Text style={common.muted}>{t('Имитация звонка', 'Қоңырау үлгісі', 'Simulated call')}</Text>
            </View>
          </View>
          <PrimaryButton title={t('Завершить звонок', 'Қоңырауды аяқтау', 'End call')} onPress={() => setDialog(null)} />
        </DemoDialog>
      )}
      {dialog === 'attach' && (
        <DemoDialog title={t('Вложения', 'Тіркемелер', 'Attachments')} onClose={() => setDialog(null)}>
          <Text style={common.muted}>{t('Выберите пример вложения для демо.', 'Демо үшін тіркеме үлгісін таңдаңыз.', 'Choose a sample attachment for the demo.')}</Text>
          <PrimaryButton title={t('Пример фотографии', 'Үлгі фотосурет', 'Sample photo')} onPress={() => sendAttachment('photo')} />
          <PrimaryButton title={t('Пример документа', 'Үлгі құжат', 'Sample document')} onPress={() => sendAttachment('document')} />
        </DemoDialog>
      )}
      {dialog === 'options' && (
        <DemoDialog title={t('Меню чата', 'Чат мәзірі', 'Chat menu')} onClose={() => setDialog(null)}>
          <PrimaryButton title={t('Профиль врача', 'Дәрігер профилі', 'Doctor profile')} onPress={() => {
            setDialog(null);
            router.push({ pathname: '/doctor/[id]', params: { id } });
          }} />
          <PrimaryButton title={t('Все чаты', 'Барлық чаттар', 'All chats')} onPress={() => {
            setDialog(null);
            router.navigate('/chats');
          }} />
        </DemoDialog>
      )}
    </SafeAreaView>
  );
}

function ChatMessages({ id, messages }: { id: string; messages: Message[] }) {
  const { language, t } = useLocale();
  const seenCount = useRef(messages.length);
  const animateFrom = seenCount.current;
  useEffect(() => { seenCount.current = messages.length; }, [messages.length]);

  return messages.map((message, index) => (
    <MotionReveal key={index} animate={index >= animateFrom} kind="message"
      style={[styles.message, message.from === 'patient' && styles.patientMessage]}>
      {message.from === 'doctor' && <Avatar id={id} round size={32} />}
      <View style={[styles.bubble, message.from === 'patient' && styles.patientBubble]}>
        <View style={message.attachment && [common.row, styles.attachment]}>
          {message.attachment && <Icon name={message.attachment === 'photo' ? 'image-outline' : 'file-document-outline'} size={18} />}
          <Text style={[common.text, styles.messageText, message.attachment && common.fill]}>{messageText(message, language)}</Text>
        </View>
        <View style={styles.messageMeta}>
          <Text style={styles.timestamp}>{message.time}</Text>
          {message.from === 'patient' && (
            <View accessible accessibilityLabel={message.pendingReply ? t('Отправлено', 'Жіберілді', 'Sent')
              : t('Прочитано в демо', 'Демода оқылды', 'Read in demo')}>
              <Icon name={message.pendingReply ? 'check' : 'check-all'} size={17} color={message.pendingReply ? colors.secondary : colors.primary} />
            </View>
          )}
        </View>
      </View>
    </MotionReveal>
  ));
}

const styles = StyleSheet.create({
  chatPage: { backgroundColor: colors.white },
  chatArrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  keyboard: { flex: 1 },
  chatHeader: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border, backgroundColor: colors.white },
  chatActions: { flexDirection: 'row', gap: 5 },
  messages: { gap: 13, padding: 14 },
  demoChat: { alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 4, backgroundColor: colors.mint, borderRadius: 12, gap: 6 },
  call: { paddingVertical: 8 },
  message: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', alignSelf: 'flex-start', maxWidth: '91%' },
  patientMessage: { alignSelf: 'flex-end', maxWidth: '84%' },
  bubble: { flexShrink: 1, borderRadius: 18, borderTopLeftRadius: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.background },
  patientBubble: { borderTopLeftRadius: 18, borderTopRightRadius: 6, borderColor: colors.blue, backgroundColor: colors.blue },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  messageText: { fontSize: 16, lineHeight: 23 },
  messageMeta: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  attachment: { gap: 7 },
  timestamp: { color: colors.secondary, fontSize: 12 },
  composer: { paddingHorizontal: 12, paddingVertical: 8, borderColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, backgroundColor: colors.white, gap: 8 },
  messageInput: { color: colors.text, minHeight: 44, paddingHorizontal: 12, fontSize: 16, backgroundColor: colors.background, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  send: { height: 44, width: 44, borderRadius: 22, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  sendDisabled: { backgroundColor: colors.line },
});
