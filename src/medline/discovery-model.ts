type Availability = 'today' | 'tomorrow';

type ListingDetails = {
  rating: number;
  reviews: number;
  availability: Availability;
  online: boolean;
};

const listings: Record<string, ListingDetails> = {
  aidana: { rating: 4.9, reviews: 1240, availability: 'today', online: true },
  erlan: { rating: 4.9, reviews: 876, availability: 'today', online: true },
  dinara: { rating: 4.8, reviews: 684, availability: 'tomorrow', online: true },
  nurlan: { rating: 4.7, reviews: 743, availability: 'tomorrow', online: false },
  bekzat: { rating: 4.9, reviews: 986, availability: 'today', online: true },
  aliya: { rating: 4.8, reviews: 1100, availability: 'tomorrow', online: false },
  madi: { rating: 4.8, reviews: 531, availability: 'today', online: false },
  aigerim: { rating: 4.7, reviews: 620, availability: 'tomorrow', online: true },
  ruslan: { rating: 4.6, reviews: 412, availability: 'today', online: true },
};

const defaultDetails: ListingDetails = { rating: 0, reviews: 0, availability: 'tomorrow', online: false };

const demoKeywords: Record<string, string> = {
  therapy: 'простуда кашель слабость қызба жөтел әлсіздік cold cough fatigue',
  cardiology: 'давление сердцебиение қысым жүрек соғуы blood pressure palpitations',
  dentistry: 'зубная боль боль в зубах тіс ауруы toothache dental pain',
  pediatrics: 'педиатрия здоровье ребёнка температура у ребёнка бала денсаулығы children child fever',
  neurology: 'головная боль мигрень бас ауруы headache migraine',
  endocrinology: 'щитовидная железа обмен веществ қалқанша без зат алмасу thyroid metabolism',
  ophthalmology: 'зрение зрение размыто сухость глаз көру қабілеті көздің құрғауы blurred vision dry eyes',
};

export function matchesDoctorSearch(query: string, specialty: string, names: readonly string[]) {
  const text = [...names, demoKeywords[specialty] ?? ''].join(' ').toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).filter(Boolean).every((term) => text.includes(term));
}

export function getListingDetails(id: string): ListingDetails {
  return Object.hasOwn(listings, id) ? listings[id] : defaultDetails;
}

export type ListingFilters = {
  availability: Availability | 'any';
  minimumRating: number;
  onlineOnly: boolean;
  favoritesOnly: boolean;
  sort: 'recommended' | 'rating' | 'priceAsc' | 'priceDesc';
};

export const defaultListingFilters: ListingFilters = {
  availability: 'any',
  minimumRating: 0,
  onlineOnly: false,
  favoritesOnly: false,
  sort: 'recommended',
};

export function filterDoctorListings<T extends { id: string; price: number }>(
  doctors: readonly T[],
  filters: ListingFilters,
  favorites: ReadonlySet<string>,
) {
  const filtered = doctors.filter((doctor) => {
    const details = getListingDetails(doctor.id);
    return (filters.availability === 'any' || details.availability === filters.availability) &&
      details.rating >= filters.minimumRating &&
      (!filters.onlineOnly || details.online) &&
      (!filters.favoritesOnly || favorites.has(doctor.id));
  });

  switch (filters.sort) {
    case 'rating': return filtered.sort((a, b) => getListingDetails(b.id).rating - getListingDetails(a.id).rating);
    case 'priceAsc': return filtered.sort((a, b) => a.price - b.price);
    case 'priceDesc': return filtered.sort((a, b) => b.price - a.price);
    default: return filtered;
  }
}
