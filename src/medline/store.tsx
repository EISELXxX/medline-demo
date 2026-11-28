import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { appendAttachment, type Attachment, confirmPayment, type Demo, emptyDemo, parseDemo, queueMessage, replyToPending } from './demo';
import { initialSchedule, moveVisit, parseSchedule, type Visit } from './schedule';

const storageKey = 'medline-demo-conversations-v1';
const replyDelay = 950;
const DemoContext = createContext<{
  conversations: Demo;
  schedule: Visit[];
  pay: (doctorId: string) => void;
  send: (doctorId: string, text: string) => void;
  attach: (doctorId: string, attachment: Attachment) => void;
  reschedule: (visitId: string, day: string, time: string) => void;
} | null>(null);

function keys(scope: string) {
  return {
    conversations: scope === 'guest' ? storageKey : storageKey + ':' + scope,
    schedule: 'medline-demo-schedule-v1:' + scope,
  };
}

function readDemo(scope: string) {
  const empty = { scope, conversations: emptyDemo, schedule: initialSchedule };
  try {
    if (Platform.OS !== 'web') return empty;
    const storage = keys(scope);
    return {
      scope,
      conversations: parseDemo(globalThis.sessionStorage.getItem(storage.conversations)),
      schedule: parseSchedule(globalThis.sessionStorage.getItem(storage.schedule)),
    };
  } catch {
    return empty;
  }
}

export function DemoProvider({ children, scope }: { children: ReactNode; scope: string }) {
  const [state, setState] = useState(() => readDemo(scope));
  const current = useRef(state);
  useEffect(() => {
    if (current.current.scope === scope) return;
    const saved = readDemo(scope);
    current.current = saved;
    setState(saved);
  }, [scope]);

  function persist(update: (previous: typeof state) => typeof state) {
    const previous = current.current.scope === scope ? current.current : readDemo(scope);
    const next = update(previous);
    if (next.conversations === previous.conversations && next.schedule === previous.schedule) return;
    current.current = next;
    setState(next);
    try {
      if (Platform.OS === 'web') {
        const storage = keys(scope);
        if (next.conversations !== previous.conversations) globalThis.sessionStorage.setItem(storage.conversations, JSON.stringify(next.conversations));
        if (next.schedule !== previous.schedule) globalThis.sessionStorage.setItem(storage.schedule, JSON.stringify(next.schedule));
      }
    } catch {
      // Keep the current session usable if browser storage is disabled.
    }
  }

  const visible = state.scope === scope ? state : { conversations: emptyDemo, schedule: initialSchedule };
  const pendingChats = Object.entries(visible.conversations)
    .filter(([, messages]) => messages.some((message) => message.pendingReply))
    .map(([id]) => id).join(',');
  useEffect(() => {
    if (!pendingChats) return;
    const timer = setTimeout(() => {
      persist((previous) => ({
        ...previous,
        conversations: pendingChats.split(',').reduce(replyToPending, previous.conversations),
      }));
    }, replyDelay);
    return () => clearTimeout(timer);
  }, [pendingChats, scope]);

  return (
    <DemoContext.Provider value={{
      conversations: visible.conversations,
      schedule: visible.schedule,
      pay: (id) => persist((previous) => ({ ...previous, conversations: confirmPayment(previous.conversations, id) })),
      send: (id, text) => persist((previous) => ({ ...previous, conversations: queueMessage(previous.conversations, id, text) })),
      attach: (id, attachment) => persist((previous) => ({ ...previous, conversations: appendAttachment(previous.conversations, id, attachment) })),
      reschedule: (id, day, time) => persist((previous) => ({ ...previous, schedule: moveVisit(previous.schedule, id, day, time) })),
    }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error('DemoProvider is required');
  return value;
}
