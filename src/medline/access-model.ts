export type DemoSession = { kind: 'guest' } | { kind: 'account'; phone: string };

export function normalizeDemoPhone(input: string): string | null {
  const compact = input.trim().replace(/[\s().-]/g, '');
  if (/^\+7\d{10}$/.test(compact)) return compact;
  if (/^[78]\d{10}$/.test(compact)) return '+7' + compact.slice(1);
  if (/^\d{10}$/.test(compact)) return '+7' + compact;
  return null;
}

export function readDemoAccess(stored: string | null): DemoSession | null {
  if (!stored) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object' || !('kind' in parsed)) return null;
    if (parsed.kind === 'guest') return { kind: 'guest' };
    if (parsed.kind === 'account' && 'phone' in parsed && typeof parsed.phone === 'string') {
      const phone = normalizeDemoPhone(parsed.phone);
      if (phone) return { kind: 'account', phone };
    }
  } catch {
    return null;
  }
  return null;
}
