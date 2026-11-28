export const specialties = [
  { id: 'therapy', label: 'Терапевты', icon: 'stethoscope' },
  { id: 'cardiology', label: 'Кардиологи', icon: 'heart-pulse' },
  { id: 'dentistry', label: 'Стоматологи', icon: 'tooth-outline' },
  { id: 'pediatrics', label: 'Педиатры', icon: 'baby-face-outline' },
  { id: 'neurology', label: 'Неврологи', icon: 'brain' },
  { id: 'endocrinology', label: 'Эндокринологи', icon: 'water-outline' },
  { id: 'ophthalmology', label: 'Офтальмологи', icon: 'eye-outline' },
] as const;

type SpecialtyId = typeof specialties[number]['id'];

type Doctor = {
  id: string;
  name: string;
  specialtyId: SpecialtyId;
  specialty: string;
  price: number;
  experience: number;
  description: string;
};

export const doctors: Doctor[] = [
  { id: 'aidana', name: 'Айдана Садыкова', specialtyId: 'therapy', specialty: 'Терапевт', price: 7000, experience: 9, description: 'Проводит первичные консультации и помогает определить, к какому специалисту обратиться.' },
  { id: 'erlan', name: 'Ерлан Жумабаев', specialtyId: 'cardiology', specialty: 'Кардиолог', price: 8500, experience: 12, description: 'Консультирует по вопросам здоровья сердца и разбирает результаты обследований.' },
  { id: 'dinara', name: 'Динара Нуртаева', specialtyId: 'endocrinology', specialty: 'Эндокринолог', price: 8000, experience: 8, description: 'Консультирует по вопросам обмена веществ и работы эндокринной системы.' },
  { id: 'nurlan', name: 'Нурлан Айдаров', specialtyId: 'neurology', specialty: 'Невролог', price: 7500, experience: 11, description: 'Проводит консультации по вопросам здоровья нервной системы.' },
  { id: 'bekzat', name: 'Бекзат Омаров', specialtyId: 'therapy', specialty: 'Терапевт', price: 6500, experience: 7, description: 'Проводит первичный разбор обращений и консультирует по общим вопросам здоровья.' },
  { id: 'aliya', name: 'Алия Касымова', specialtyId: 'therapy', specialty: 'Терапевт', price: 7000, experience: 10, description: 'Консультирует взрослых и помогает подготовиться к очному приёму.' },
  { id: 'madi', name: 'Мади Сарсенов', specialtyId: 'dentistry', specialty: 'Стоматолог', price: 7500, experience: 8, description: 'Обсуждает вопросы ухода за зубами и подготовки к визиту в стоматологию.' },
  { id: 'aigerim', name: 'Айгерим Оспанова', specialtyId: 'pediatrics', specialty: 'Педиатр', price: 7000, experience: 11, description: 'Консультирует родителей по общим вопросам здоровья и развития детей.' },
  { id: 'ruslan', name: 'Руслан Тулеев', specialtyId: 'ophthalmology', specialty: 'Офтальмолог', price: 8000, experience: 9, description: 'Консультирует по вопросам зрения и помогает подготовиться к очной проверке.' },
];

export const clinic = 'Клиника «Медлайн»';
export const getDoctor = (id: string) => doctors.find((doctor) => doctor.id === id);
export const priceLabel = (price: number) => price.toLocaleString('ru-KZ').replace(/\s+/g, '\u00a0') + '\u00a0₸';

export function findDoctors(specialty: string, query: string) {
  const name = query.trim().toLocaleLowerCase('ru');
  return doctors.filter((doctor) =>
    (specialty === 'all' || specialty === doctor.specialtyId) &&
    doctor.name.toLocaleLowerCase('ru').includes(name),
  );
}

export const visits = [
  { doctorId: 'aidana', day: '2026-12-12', time: '10:30' },
  { doctorId: 'erlan', day: '2026-12-12', time: '14:00' },
  { doctorId: 'dinara', day: '2026-12-12', time: '16:30' },
  { doctorId: 'nurlan', day: '2026-12-15', time: '11:00' },
];

export const visitsForDay = (day: string) => visits.filter((visit) => visit.day === day);
