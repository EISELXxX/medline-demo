import type { Language } from './locale';

type Translation = readonly [kk: string, en: string];

const specialtyTranslations: Record<string, { singular: Translation; label: Translation }> = {
  therapy: { singular: ['Терапевт', 'General practitioner'], label: ['Терапевтер', 'Primary care'] },
  cardiology: { singular: ['Кардиолог', 'Cardiologist'], label: ['Кардиологтар', 'Cardiology'] },
  dentistry: { singular: ['Тіс дәрігері', 'Dentist'], label: ['Стоматологтар', 'Dentistry'] },
  pediatrics: { singular: ['Педиатр', 'Pediatrician'], label: ['Педиатрлар', 'Pediatrics'] },
  neurology: { singular: ['Невролог', 'Neurologist'], label: ['Неврологтар', 'Neurology'] },
  endocrinology: { singular: ['Эндокринолог', 'Endocrinologist'], label: ['Эндокринологтар', 'Endocrinology'] },
  ophthalmology: { singular: ['Офтальмолог', 'Ophthalmologist'], label: ['Офтальмологтар', 'Eye care'] },
};

const doctorTranslations: Record<string, { name: Translation; description: Translation }> = {
  aidana: {
    name: ['Айдана Садықова', 'Aidana Sadykova'],
    description: [
      'Алғашқы кеңес береді және қай маманға жүгіну керегін анықтауға көмектеседі.',
      'Provides initial consultations and helps you find the right specialist.',
    ],
  },
  erlan: {
    name: ['Ерлан Жұмабаев', 'Erlan Zhumabayev'],
    description: [
      'Жүрек саулығы бойынша кеңес береді және тексеру нәтижелерін түсіндіреді.',
      'Answers questions about heart health and reviews examination results.',
    ],
  },
  dinara: {
    name: ['Динара Нұртаева', 'Dinara Nurtayeva'],
    description: [
      'Зат алмасу және эндокриндік жүйе бойынша кеңес береді.',
      'Provides consultations on metabolism and endocrine health.',
    ],
  },
  nurlan: {
    name: ['Нұрлан Айдаров', 'Nurlan Aidarov'],
    description: [
      'Жүйке жүйесінің саулығы бойынша кеңес береді.',
      'Provides consultations on nervous system health.',
    ],
  },
  bekzat: {
    name: ['Бекзат Омаров', 'Bekzat Omarov'],
    description: [
      'Алғашқы өтініштерді қарайды және денсаулыққа қатысты жалпы сұрақтар бойынша кеңес береді.',
      'Reviews initial concerns and answers general health questions.',
    ],
  },
  aliya: {
    name: ['Әлия Қасымова', 'Aliya Kassymova'],
    description: [
      'Ересектерге кеңес береді және дәрігердің қабылдауына дайындалуға көмектеседі.',
      'Consults adults and helps them prepare for an in-person visit.',
    ],
  },
  madi: {
    name: ['Мәди Сәрсенов', 'Madi Sarsenov'],
    description: [
      'Тіс күтімі және стоматологтың қабылдауына дайындық бойынша кеңес береді.',
      'Discusses dental care and how to prepare for a dental visit.',
    ],
  },
  aigerim: {
    name: ['Айгерім Оспанова', 'Aigerim Ospanova'],
    description: [
      'Ата-аналарға балалардың денсаулығы мен дамуы туралы жалпы сұрақтар бойынша кеңес береді.',
      'Answers parents’ general questions about children’s health and development.',
    ],
  },
  ruslan: {
    name: ['Руслан Тулеев', 'Ruslan Tuleyev'],
    description: [
      'Көру қабілеті туралы кеңес береді және көзді тексертуге дайындалуға көмектеседі.',
      'Answers questions about vision and helps you prepare for an eye exam.',
    ],
  },
};

const locales: Record<Language, string> = { ru: 'ru-KZ', kk: 'kk-KZ', en: 'en-US' };
const weekdays: Record<Language, readonly string[]> = {
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  kk: ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

function textFor(original: string, translation: Translation | undefined, language: Language) {
  if (language === 'ru' || !translation) return original;
  return translation[language === 'kk' ? 0 : 1];
}

export function doctorName(doctor: { id: string; name: string }, language: Language) {
  return textFor(doctor.name, doctorTranslations[doctor.id]?.name, language);
}

export function doctorSpecialty(doctor: { specialtyId: string; specialty: string }, language: Language) {
  return textFor(doctor.specialty, specialtyTranslations[doctor.specialtyId]?.singular, language);
}

export function doctorDescription(doctor: { id: string; description: string }, language: Language) {
  return textFor(doctor.description, doctorTranslations[doctor.id]?.description, language);
}

export function specialtyLabel(specialty: { id: string; label: string }, language: Language) {
  return textFor(specialty.label, specialtyTranslations[specialty.id]?.label, language);
}

export function formatVisitDate(iso: string, language: Language) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString(locales[language], {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

export function formatVisitMonth(iso: string, language: Language) {
  const month = new Date(iso + 'T00:00:00Z').toLocaleDateString(locales[language], { month: 'long', timeZone: 'UTC' });
  return month.charAt(0).toLocaleUpperCase(locales[language]) + month.slice(1);
}

export function weekDayLabels(language: Language) {
  return weekdays[language];
}
