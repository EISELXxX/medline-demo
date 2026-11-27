import { getDoctor } from './catalog.ts';

export type Message = { from: 'doctor' | 'patient'; text: string; time: string };
export type Demo = Record<string, Message[]>;

export const emptyDemo: Demo = {};

export function confirmPayment(demo: Demo, doctorId: string): Demo {
  if (!getDoctor(doctorId) || Object.hasOwn(demo, doctorId)) return demo;
  return {
    ...demo,
    [doctorId]: [{ from: 'doctor', text: 'Здравствуйте! Какой вопрос вы хотите обсудить?', time: clock() }],
  };
}

export function appendMessage(demo: Demo, doctorId: string, input: string): Demo {
  const text = input.trim();
  if (!text || !Object.hasOwn(demo, doctorId)) return demo;
  const time = clock();
  return {
    ...demo,
    [doctorId]: [
      ...demo[doctorId],
      { from: 'patient', text, time },
      { from: 'doctor', text: 'Спасибо, ваше сообщение получено. Это пример ответа врача в демо MEDLINE.', time },
    ],
  };
}

function clock() {
  return new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' }).format(new Date());
}

function isMessage(value: unknown): value is Message {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<Message>;
  return (item.from === 'doctor' || item.from === 'patient') &&
    typeof item.text === 'string' && typeof item.time === 'string';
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
