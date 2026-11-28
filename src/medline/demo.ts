import { getDoctor } from './catalog.ts';

const copy = {
  hello: ['Здравствуйте! Чем могу помочь?', 'Сәлеметсіз бе! Қалай көмектесе аламын?', 'Hello! How can I help?'],
  question: ['Здравствуйте! У меня вопрос по консультации.', 'Сәлеметсіз бе! Кеңеске қатысты сұрағым бар.', 'Hello! I have a question about my consultation.'],
  ask: ['Конечно. Что хотите уточнить?', 'Әрине. Нені нақтылағыңыз келеді?', 'Of course. What would you like to ask?'],
  reschedule: ['Можно ли перенести запись на другое время?', 'Қабылдауды басқа уақытқа ауыстыруға бола ма?', 'Can I reschedule my appointment?'],
  time: ['Могу предложить сегодня в 16:30 или завтра в 10:00. Как вам удобнее?', 'Бүгін 16:30 немесе ертең 10:00 уақытын ұсына аламын. Қайсысы ыңғайлы?', 'I can offer 4:30 PM today or 10:00 AM tomorrow. Which works for you?'],
  tomorrow: ['Давайте завтра в 10:00.', 'Ертең сағат 10:00 ыңғайлы.', 'Tomorrow at 10:00 AM works for me.'],
  confirmed: ['Хорошо, завтра в 10:00. До встречи!', 'Жақсы, ертең сағат 10:00-де. Кездескенше!', 'Great, tomorrow at 10:00 AM. See you then!'],
  received: ['Спасибо, ваше сообщение получено. Это пример ответа врача в демо MEDLINE.', 'Рақмет, хабарыңыз қабылданды. Бұл MEDLINE демосындағы дәрігер жауабының үлгісі.', 'Thank you, your message was received. This is a sample reply in the MEDLINE demo.'],
  attached: ['Спасибо, демо-вложение получено.', 'Рақмет, демо-тіркеме қабылданды.', 'Thank you, the demo attachment was received.'],
  photo: ['Пример фотографии.jpg', 'Үлгі фотосурет.jpg', 'Sample photo.jpg'],
  document: ['Пример документа.pdf', 'Үлгі құжат.pdf', 'Sample document.pdf'],
} as const;

type Template = keyof typeof copy;
export type Attachment = 'photo' | 'document';
export type Message = { from: 'doctor' | 'patient'; text: string; time: string; template?: Template; attachment?: Attachment; pendingReply?: true };
export type Demo = Record<string, Message[]>;

export const emptyDemo: Demo = {};

function scripted(from: Message['from'], template: Template, time: string): Message {
  return { from, template, text: copy[template][0], time };
}

const sampleConversation = [
  scripted('doctor', 'hello', '09:41'), scripted('patient', 'question', '09:42'),
  scripted('doctor', 'ask', '09:43'), scripted('patient', 'reschedule', '09:44'),
  scripted('doctor', 'time', '09:45'), scripted('patient', 'tomorrow', '09:45'),
  scripted('doctor', 'confirmed', '09:46'),
];

export function messageText(message: Message, language: 'ru' | 'kk' | 'en') {
  const template = message.template ?? (message.from === 'doctor'
    ? message.text === copy.received[0] ? 'received'
      : message.text === 'Здравствуйте! Какой вопрос вы хотите обсудить?' ? 'hello' : undefined
    : undefined);
  return template && Object.hasOwn(copy, template) ? copy[template][{ ru: 0, kk: 1, en: 2 }[language]] : message.text;
}

export function confirmPayment(demo: Demo, doctorId: string): Demo {
  if (!getDoctor(doctorId) || Object.hasOwn(demo, doctorId)) return demo;
  return {
    ...demo,
    [doctorId]: doctorId === 'aidana' ? sampleConversation : [scripted('doctor', 'hello', clock())],
  };
}

export function queueMessage(demo: Demo, doctorId: string, input: string): Demo {
  const text = input.trim();
  if (!text || !Object.hasOwn(demo, doctorId)) return demo;
  return {
    ...demo,
    [doctorId]: [...demo[doctorId], { from: 'patient', text, time: clock(), pendingReply: true }],
  };
}

export function replyToPending(demo: Demo, doctorId: string): Demo {
  const messages = demo[doctorId];
  if (!messages?.some((message) => message.pendingReply)) return demo;
  return {
    ...demo,
    [doctorId]: [...messages.map((message): Message => {
      if (!message.pendingReply) return message;
      const { pendingReply, ...read } = message;
      return read;
    }), scripted('doctor', 'received', clock())],
  };
}

export function appendAttachment(demo: Demo, doctorId: string, attachment: Attachment): Demo {
  if (!Object.hasOwn(demo, doctorId)) return demo;
  const time = clock();
  return {
    ...demo,
    [doctorId]: [...demo[doctorId], { ...scripted('patient', attachment, time), attachment }, scripted('doctor', 'attached', time)],
  };
}

function clock() {
  return new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' }).format(new Date());
}

function isMessage(value: unknown): value is Message {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<Message>;
  return (item.from === 'doctor' || item.from === 'patient') &&
    typeof item.text === 'string' && typeof item.time === 'string' &&
    (item.template === undefined || Object.hasOwn(copy, item.template)) &&
    (item.pendingReply === undefined || (item.pendingReply === true && item.from === 'patient')) &&
    (item.attachment === undefined || item.attachment === 'photo' || item.attachment === 'document');
}

export function parseDemo(value: string | null): Demo {
  try {
    const parsed: unknown = JSON.parse(value ?? '{}');
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return emptyDemo;
    return Object.fromEntries(Object.entries(parsed).filter(([id, messages]) =>
      getDoctor(id) && Array.isArray(messages) && messages.length > 0 && messages.every(isMessage),
    ));
  } catch {
    return emptyDemo;
  }
}
