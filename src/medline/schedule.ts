import { visits } from './catalog.ts';

export type Visit = { id: string; doctorId: string; day: string; time: string };
export const demoMonth = '2026-12';
export const visitTimes = ['09:00', '10:00', '10:30', '11:00', '12:00', '14:00', '16:30', '18:00'];

export function dateId(date: number) {
  return demoMonth + '-' + String(date).padStart(2, '0');
}

export function isDemoDay(day: unknown): day is string {
  return typeof day === 'string' && /^2026-12-(0[1-9]|[12]\d|3[01])$/.test(day);
}

function sortSchedule(schedule: Visit[]) {
  return schedule.sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
}

export const initialSchedule = sortSchedule([
  ...visits.map((visit, index) => ({ ...visit, id: String(index + 1) })),
  { id: '5', doctorId: 'nurlan', day: dateId(12), time: '18:00' },
]);

export function slotIsFree(schedule: Visit[], id: string, day: string, time: string) {
  return !schedule.some((visit) => visit.id !== id && visit.day === day && visit.time === time);
}

export function moveVisit(schedule: Visit[], id: string, day: string, time: string) {
  const visit = schedule.find((item) => item.id === id);
  if (!visit || !isDemoDay(day) || !visitTimes.includes(time) || !slotIsFree(schedule, id, day, time)) return schedule;
  if (visit.day === day && visit.time === time) return schedule;
  return sortSchedule(schedule.map((item) => item.id === id ? { ...item, day, time } : item));
}

export function parseSchedule(value: string | null): Visit[] {
  if (value === null) return initialSchedule;
  try {
    const saved: unknown = JSON.parse(value);
    if (!Array.isArray(saved) || saved.length !== initialSchedule.length) return initialSchedule;
    const restored = initialSchedule.map((visit) => {
      const entry = saved.find((item) => item?.id === visit.id);
      return isDemoDay(entry?.day) && visitTimes.includes(entry?.time) ? { ...visit, day: entry.day, time: entry.time as string } : visit;
    });
    return new Set(restored.map(({ day, time }) => day + time)).size === restored.length ? sortSchedule(restored) : initialSchedule;
  } catch {
    return initialSchedule;
  }
}
