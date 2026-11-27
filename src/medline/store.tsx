import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { appendMessage, confirmPayment, type Demo, emptyDemo, parseDemo } from './demo';

const storageKey = 'medline-demo-conversations-v1';
const DemoContext = createContext<{
  conversations: Demo;
  pay: (doctorId: string) => void;
  send: (doctorId: string, text: string) => void;
} | null>(null);

function readDemo() {
  try {
    return Platform.OS === 'web' ? parseDemo(globalThis.sessionStorage.getItem(storageKey)) : emptyDemo;
  } catch {
    return emptyDemo;
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState(emptyDemo);
  const current = useRef(emptyDemo);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const saved = readDemo();
    current.current = saved;
    setConversations(saved);
  }, []);

  function persist(next: Demo) {
    if (next === current.current) return;
    current.current = next;
    setConversations(next);
    try {
      if (Platform.OS === 'web') globalThis.sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Keep the current session usable if browser storage is disabled.
    }
  }

  return (
    <DemoContext.Provider value={{
      conversations,
      pay: (id) => persist(confirmPayment(current.current, id)),
      send: (id, text) => persist(appendMessage(current.current, id, text)),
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
