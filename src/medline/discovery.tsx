import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useAccess } from './access';
import { doctors, getDoctor, priceLabel, specialties } from './catalog';
import { defaultListingFilters, filterDoctorListings, getListingDetails, matchesDoctorSearch, type ListingFilters } from './discovery-model';
import { DoctorRating, useExperienceLabel } from './doctor-ui';
import { useLocale } from './locale';
import { doctorName, doctorSpecialty, formatVisitDate, specialtyLabel } from './localized-catalog';
import { MotionPressable, useReducedMotion } from './motion';
import { useDemo } from './store';
import { Avatar, colors, common, Empty, Icon, Page, pageGutter, pageWidth } from './ui';

const tileGap = 6;
const doctorCountRule = new Intl.PluralRules('ru');
const catalogPriority: Record<string, number> = { therapy: 0, cardiology: 1, pediatrics: 2 };
const catalogSpecialties = [...specialties].sort((a, b) => (catalogPriority[a.id] ?? 3) - (catalogPriority[b.id] ?? 3));
const emptyFavorites: ReadonlySet<string> = new Set();
const favoritesBySession = new Map<string, ReadonlySet<string>>();
const favoritesListeners = new Set<() => void>();

function readFavorites(key: string) {
  const cached = favoritesBySession.get(key);
  if (cached) return cached;
  let favorites = emptyFavorites;
  if (Platform.OS === 'web') {
    try {
      const value: unknown = JSON.parse(window.sessionStorage.getItem(key) ?? '[]');
      if (Array.isArray(value)) {
        favorites = new Set(value.filter((id): id is string => typeof id === 'string' && Boolean(getDoctor(id))));
      }
    } catch {
      // Demo features stay usable when browser storage is unavailable.
    }
  }
  favoritesBySession.set(key, favorites);
  return favorites;
}

function listenToFavorites(listener: () => void) {
  favoritesListeners.add(listener);
  return () => { favoritesListeners.delete(listener); };
}

function useFavorites() {
  const { session } = useAccess();
  const key = session?.kind === 'account' ? 'medline-favorites:' + session.phone : 'medline-favorites:guest';
  const favorites = useSyncExternalStore(listenToFavorites, () => readFavorites(key), () => emptyFavorites);

  function toggleFavorite(id: string) {
    const next = new Set(readFavorites(key));
    if (next.has(id)) next.delete(id);
    else next.add(id);
    favoritesBySession.set(key, next);
    if (Platform.OS === 'web') {
      try {
        window.sessionStorage.setItem(key, JSON.stringify([...next]));
      } catch {
        // The current demo can still use the in-memory favorites.
      }
    }
    favoritesListeners.forEach((listener) => listener());
  }

  return { favorites, toggleFavorite };
}

function openDoctor(id: string) {
  router.push({ pathname: '/doctor/[id]', params: { id } });
}

function openCatalog(specialty = 'all', q = '') {
  router.navigate({ pathname: '/doctors', params: { specialty, q } });
}

function Search({ value, onChange, onSubmit }: { value: string; onChange: (value: string) => void; onSubmit?: () => void }) {
  const { t } = useLocale();
  return (
    <View style={[common.row, styles.search]}>
      <Icon name="magnify" color={colors.secondary} size={21} />
      <TextInput
        accessibilityLabel={t('Поиск врача по имени', 'Дәрігерді аты бойынша іздеу', 'Search for a doctor by name')}
        placeholder={onSubmit
          ? t('Поиск по симптомам, услугам, врачам', 'Белгілерді, қызметтерді, дәрігерлерді іздеу', 'Search symptoms, services or doctors')
          : t('Поиск врача, специальности', 'Дәрігерді, мамандықты іздеу', 'Search doctors or specialties')}
        placeholderTextColor={colors.secondary}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.input}
      />
      {value.length > 0 && (
        <Pressable accessibilityRole="button" accessibilityLabel={t('Очистить поиск', 'Іздеуді тазалау', 'Clear search')} onPress={() => onChange('')} style={styles.clear}>
          <Icon name="close" size={20} color={colors.secondary} />
        </Pressable>
      )}
      {onSubmit && value.trim().length > 0 && (
        <MotionPressable accessibilityRole="button" accessibilityLabel={t('Найти врача', 'Дәрігерді табу', 'Find doctor')} onPress={onSubmit} style={styles.searchButton}>
          <Text style={styles.searchButtonText}>{t('Найти', 'Табу', 'Find')}</Text>
        </MotionPressable>
      )}
    </View>
  );
}

function Rating({ doctorId, compact = false }: { doctorId: string; compact?: boolean }) {
  const { language, t } = useLocale();
  const { rating, reviews } = getListingDetails(doctorId);
  const ratingLabel = rating.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const reviewLabel = reviews.toLocaleString(language);
  return (
    <View style={styles.rating}>
      <Icon name="star" size={15} color="#B47000" />
      <Text style={styles.ratingValue}>{ratingLabel}</Text>
      {!compact && <Text style={styles.smallMuted}>{t(`(${reviewLabel} отзывов)`, `(${reviewLabel} пікір)`, `(${reviewLabel} reviews)`)}</Text>}
    </View>
  );
}

function compactSpecialtyLabel(label: string) {
  return label.replace(/^(Эндокрино|Офтальмо|Endocrin|Ophthalmo)(.+)$/u, '$1\u00ad$2');
}

export function HomeScreen() {
  const { language, t } = useLocale();
  const { schedule } = useDemo();
  const { favorites, toggleFavorite } = useFavorites();
  const [query, setQuery] = useState('');
  const { width, fontScale } = useWindowDimensions();
  const contentWidth = Math.min(width, pageWidth) - pageGutter * 2;
  const tileMinimum = 74 * Math.max(1, fontScale);
  const columns = Math.max(1, Math.min(4, Math.floor((contentWidth + tileGap) / (tileMinimum + tileGap))));
  const tileWidth = Math.floor((contentWidth - (columns - 1) * tileGap) / columns);
  const tileStyle = [common.card, styles.tile, { width: tileWidth }];
  const wide = contentWidth / Math.max(1, fontScale) >= 305;
  const visit = schedule[0];
  const nextDoctor = visit ? getDoctor(visit.doctorId) : undefined;
  const upcoming = t('Ближайшая запись', 'Алдағы қабылдау', 'Upcoming appointment');

  function submitSearch() {
    Keyboard.dismiss();
    openCatalog('all', query.trim());
  }

  return (
    <Page compact>
      <Search value={query} onChange={setQuery} onSubmit={submitSearch} />
      {visit && nextDoctor ? (
        <MotionPressable
          accessibilityRole="button"
          accessibilityLabel={`${upcoming}, ${doctorName(nextDoctor, language)}, ${formatVisitDate(visit.day, language)}, ${visit.time}`}
          onPress={() => router.navigate({ pathname: '/appointments', params: { day: visit.day } })}
          style={styles.banner}
        >
          <View style={common.row}>
            <Text style={[common.section, common.fill, styles.sectionTitle]}>{upcoming}</Text>
            <View style={styles.bannerArrow}><Icon name="chevron-right" size={20} /></View>
          </View>
          <View style={common.row}>
            <Avatar id={nextDoctor.id} size={72} />
            <View style={common.fill}>
              <Text style={common.name}>{doctorName(nextDoctor, language)}</Text>
              <Text style={common.muted}>{doctorSpecialty(nextDoctor, language)}</Text>
              <View style={[common.row, styles.bannerDate]}>
                <Icon name="calendar-blank-outline" size={16} />
                <Text style={[styles.bannerTime, common.fill]}>{formatVisitDate(visit.day, language)} · {visit.time}</Text>
              </View>
            </View>
          </View>
        </MotionPressable>
      ) : (
        <Empty title={t('Записей пока нет', 'Әзірге жазылулар жоқ', 'You have no appointments yet')} />
      )}
      <View style={styles.section}>
        <View style={common.row}>
          <Text accessibilityRole="header" style={[common.section, common.fill, styles.sectionTitle]}>{t('Специальности', 'Мамандықтар', 'Specialties')}</Text>
          <Pressable accessibilityRole="button" onPress={() => openCatalog()} hitSlop={10}>
            <Text style={common.link}>{t('Все', 'Барлығы', 'All')}</Text>
          </Pressable>
        </View>
        <View style={styles.grid}>
          {specialties.map((item) => (
            <MotionPressable key={item.id} accessibilityRole="button" accessibilityLabel={specialtyLabel(item, language)} onPress={() => openCatalog(item.id)} style={tileStyle}>
              <Icon name={item.icon} size={22} />
              <Text style={styles.tileText}>{compactSpecialtyLabel(specialtyLabel(item, language))}</Text>
            </MotionPressable>
          ))}
          <MotionPressable accessibilityRole="button" accessibilityLabel={t('Все специальности', 'Барлық мамандықтар', 'All specialties')} onPress={() => openCatalog()} style={tileStyle}>
            <Icon name="view-grid-outline" size={22} />
            <Text style={styles.tileText}>{t('Другие', 'Басқа', 'Others')}</Text>
          </MotionPressable>
        </View>
      </View>
      <View style={styles.section}>
        <View style={common.row}>
          <Text accessibilityRole="header" style={[common.section, common.fill, styles.sectionTitle]}>{t('Врачи', 'Дәрігерлер', 'Doctors')}</Text>
          <Pressable accessibilityRole="button" onPress={() => openCatalog()} hitSlop={10}>
            <Text style={common.link}>{t('Все', 'Барлығы', 'All')}</Text>
          </Pressable>
        </View>
        <View style={[styles.featuredGroup, wide && styles.featuredSideBySide]}>
          {doctors.slice(1, 3).map((doctor) => {
            const name = doctorName(doctor, language);
            const specialty = doctorSpecialty(doctor, language);
            const favorite = favorites.has(doctor.id);
            return (
              <View key={doctor.id} style={[common.card, styles.featuredCard, wide && common.fill]}>
                <MotionPressable accessibilityRole="button" accessibilityLabel={`${name}, ${specialty}`}
                  onPress={() => openDoctor(doctor.id)} style={[common.row, styles.featuredLink]}>
                  <Avatar id={doctor.id} size={48} />
                  <View style={[common.fill, styles.featuredDetails]}>
                    <Rating doctorId={doctor.id} compact />
                    <Text style={styles.featuredName}>{name}</Text>
                    <Text style={styles.smallMuted}>{specialty}</Text>
                  </View>
                </MotionPressable>
                <MotionPressable accessibilityRole="button" accessibilityState={{ selected: favorite }}
                  accessibilityLabel={favorite
                    ? t(`Убрать из избранного: ${name}`, `Таңдаулыдан алып тастау: ${name}`, `Remove from favorites: ${name}`)
                    : t(`В избранное: ${name}`, `Таңдаулыға қосу: ${name}`, `Add to favorites: ${name}`)}
                  onPress={() => toggleFavorite(doctor.id)} style={styles.favorite}>
                  <Icon name={favorite ? 'heart' : 'heart-outline'} color={favorite ? colors.primary : colors.text} size={20} />
                </MotionPressable>
              </View>
            );
          })}
        </View>
      </View>
    </Page>
  );
}

type CatalogMenu = 'filters' | 'availability' | 'rating' | 'online' | 'sort';

type CatalogChoice = {
  label: string;
  selected: boolean;
  select: () => void;
};

function CatalogChoices({ choices }: { choices: CatalogChoice[] }) {
  return (
    <View style={styles.choiceList}>
      {choices.map(({ label, selected, select }) => (
        <MotionPressable key={label} accessibilityRole="button" aria-pressed={selected}
          onPress={select} style={[common.row, styles.choice, selected && styles.selectedChoice]}>
          <Text style={[common.fill, styles.filterText]}>{label}</Text>
          {selected && <Icon name="check" size={18} />}
        </MotionPressable>
      ))}
    </View>
  );
}

function CatalogFilterButton({ label, active, expanded, onPress }: { label: string; active: boolean; expanded: boolean; onPress: () => void }) {
  return (
    <MotionPressable accessibilityRole="button" aria-expanded={expanded} onPress={onPress}
      style={[styles.filter, styles.filterControl, (expanded || active) && styles.selectedChoice]}>
      <Text style={[styles.filterText, active && common.link]}>{label}</Text>
      <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.secondary} />
    </MotionPressable>
  );
}

function DoctorListing({ doctor }: { doctor: typeof doctors[number] }) {
  const { language, t } = useLocale();
  const { online, availability } = getListingDetails(doctor.id);
  const experience = useExperienceLabel(doctor.experience);
  const name = doctorName(doctor, language);
  const specialty = doctorSpecialty(doctor, language);
  const price = priceLabel(doctor.price);
  const time = availability === 'today' ? t('Сегодня', 'Бүгін', 'Today') : t('Завтра', 'Ертең', 'Tomorrow');

  return (
    <MotionPressable accessibilityRole="button" accessibilityLabel={`${name}, ${specialty}, ${price}`}
      accessibilityHint={experience} onPress={() => openDoctor(doctor.id)} style={[common.card, styles.listing]}>
      <View style={[common.row, styles.listingIdentity]}>
        <Avatar id={doctor.id} size={66} style={styles.listingAvatar} />
        <View style={[common.fill, styles.listingDetails]}>
          <Text style={common.name}>{name}</Text>
          <Text style={common.muted}>{specialty}</Text>
          <DoctorRating id={doctor.id} />
        </View>
        <Icon name="chevron-right" size={18} color={colors.secondary} />
      </View>
      <View style={[common.row, styles.listingFooter]}>
        <View style={[common.fill, styles.listingDetails]}>
          <Text style={styles.listingMeta}>{experience}</Text>
          <View style={[common.row, styles.availability, online && styles.online]}>
            <Icon name={online ? 'message-text-outline' : 'calendar-clock-outline'} size={14} color={online ? '#225941' : colors.primary} />
            <Text style={[styles.availabilityText, online && styles.onlineText]}>{online
              ? `${time} · ${t('Онлайн', 'Онлайн', 'Online')}` : time}</Text>
          </View>
        </View>
        <View style={styles.price}>
          <Text style={[common.name, styles.priceText]}>{price}</Text>
          <Text style={styles.smallMuted}>{t('за чат', 'чат үшін', 'per chat')}</Text>
        </View>
      </View>
    </MotionPressable>
  );
}

export function DoctorsScreen() {
  const { language, t } = useLocale();
  const { favorites } = useFavorites();
  const reduced = useReducedMotion();
  const { specialty = 'all', q = '' } = useLocalSearchParams<{ specialty?: string; q?: string }>();
  const category = specialties.some((item) => item.id === specialty) ? specialty : 'all';
  const query = typeof q === 'string' ? q : '';
  const filters = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef(new Map<string, { x: number; width: number }>());
  const scrollOffset = useRef(0);
  const scrollWidth = useRef(0);
  const scrollContentWidth = useRef(0);
  const [moreFilters, setMoreFilters] = useState(false);
  const [openMenu, setOpenMenu] = useState<CatalogMenu | null>(null);
  const [listingFilters, setListingFilters] = useState(defaultListingFilters);
  const filtered = doctors.filter((doctor) => {
    if (category !== 'all' && doctor.specialtyId !== category) return false;
    if (!query.trim()) return true;
    const specialty = specialties.find((item) => item.id === doctor.specialtyId);
    return matchesDoctorSearch(query, doctor.specialtyId, [
      doctor.name, doctorName(doctor, language), doctor.specialty, doctorSpecialty(doctor, language),
      specialty ? specialtyLabel(specialty, language) : '', t('консультация чат', 'кеңес чат', 'consultation chat'),
    ]);
  });
  const results = filterDoctorListings(filtered, listingFilters, favorites);
  const doctorNoun = doctorCountRule.select(results.length);
  const resultsCount = t(
    `${results.length} ${doctorNoun === 'one' ? 'врач найден' : doctorNoun === 'few' ? 'врача найдено' : 'врачей найдено'}`,
    `${results.length} дәрігер табылды`,
    `${results.length} ${results.length === 1 ? 'doctor' : 'doctors'} found`,
  );

  function toggleMenu(menu: CatalogMenu) {
    setOpenMenu((current) => current === menu ? null : menu);
  }

  function choices<K extends keyof ListingFilters>(key: K, entries: [ListingFilters[K], string][]): CatalogChoice[] {
    return entries.map(([value, label]) => ({
      label,
      selected: listingFilters[key] === value,
      select: () => {
        setListingFilters((current) => ({ ...current, [key]: value }));
        if (openMenu !== 'filters') setOpenMenu(null);
      },
    }));
  }

  const filterGroups = [
    {
      key: 'availability',
      title: t('Доступность', 'Қабылдау уақыты', 'Availability'),
      neutral: listingFilters.availability === 'any',
      options: choices('availability', [['any', t('Любой день', 'Кез келген күн', 'Any day')], ['today', t('Сегодня', 'Бүгін', 'Today')], ['tomorrow', t('Завтра', 'Ертең', 'Tomorrow')]]),
    },
    {
      key: 'rating',
      title: t('Рейтинг', 'Рейтинг', 'Rating'),
      neutral: listingFilters.minimumRating === 0,
      options: choices('minimumRating', [[0, t('Любой рейтинг', 'Кез келген рейтинг', 'Any rating')], [4.7, t('От 4,7', '4,7-ден жоғары', '4.7 and above')], [4.8, t('От 4,8', '4,8-ден жоғары', '4.8 and above')]]),
    },
    {
      key: 'online',
      title: t('Онлайн', 'Онлайн', 'Online'),
      neutral: !listingFilters.onlineOnly,
      options: choices('onlineOnly', [[false, t('Любой формат', 'Кез келген формат', 'Any format')], [true, t('Онлайн сейчас', 'Қазір онлайн', 'Online now')]]),
    },
  ] as const;
  const activeGroup = filterGroups.find(({ key }) => key === openMenu);
  const activeCount = filterGroups.filter(({ neutral }) => !neutral).length + Number(listingFilters.favoritesOnly);
  const sorting = choices('sort', [
    ['recommended', t('По умолчанию', 'Әдепкі', 'Default')],
    ['rating', t('По рейтингу', 'Рейтинг бойынша', 'By rating')],
    ['priceAsc', t('Сначала дешевле', 'Алдымен арзанырақ', 'Lowest price first')],
    ['priceDesc', t('Сначала дороже', 'Алдымен қымбатырақ', 'Highest price first')],
  ]);

  function updateMoreFilters() {
    setMoreFilters(scrollContentWidth.current > scrollOffset.current + scrollWidth.current + 4);
  }

  const revealActiveFilter = useCallback(() => {
    const position = positions.current.get(category);
    if (!position || !scrollWidth.current) return;
    const rightEdge = scrollOffset.current + scrollWidth.current;
    if (position.x < scrollOffset.current || position.x + position.width > rightEdge) {
      filters.current?.scrollTo({ x: Math.max(0, position.x - 8), animated: false });
    }
  }, [category]);
  useEffect(revealActiveFilter, [revealActiveFilter]);

  return (
    <Page compact>
      <Text accessibilityRole="header" style={common.title}>{t('Врачи', 'Дәрігерлер', 'Doctors')}</Text>
      <View style={[common.row, styles.searchRow]}>
        <View style={common.fill}><Search value={query} onChange={(value) => router.setParams({ q: value })} /></View>
        <MotionPressable accessibilityRole="button" accessibilityLabel={t('Фильтры', 'Сүзгілер', 'Filters')}
          aria-expanded={openMenu === 'filters'} onPress={() => toggleMenu('filters')}
          accessibilityHint={activeCount ? t(`Активных фильтров: ${activeCount}`, `Белсенді сүзгілер: ${activeCount}`, `Active filters: ${activeCount}`) : undefined}
          style={[styles.filterArrow, (openMenu === 'filters' || activeCount > 0) && styles.selectedChoice]}>
          <Icon name="tune-variant" size={22} />
          {activeCount > 0 && <Text style={styles.filterCount} aria-hidden>{activeCount}</Text>}
        </MotionPressable>
      </View>
      <View style={common.row}>
        <ScrollView ref={filters} horizontal showsHorizontalScrollIndicator={false}
          onLayout={({ nativeEvent }) => {
            scrollWidth.current = nativeEvent.layout.width;
            updateMoreFilters();
            revealActiveFilter();
          }}
          onContentSizeChange={(width) => {
            scrollContentWidth.current = width;
            updateMoreFilters();
            revealActiveFilter();
          }}
          onScroll={({ nativeEvent }) => { scrollOffset.current = nativeEvent.contentOffset.x; updateMoreFilters(); }}
          scrollEventThrottle={32} contentContainerStyle={styles.filters} style={common.fill}>
          {[{ id: 'all', label: t('Все', 'Барлығы', 'All') }, ...catalogSpecialties].map((item) => (
            <Pressable key={item.id} accessibilityRole="button" aria-pressed={category === item.id}
              onLayout={({ nativeEvent }) => {
                const { x, width } = nativeEvent.layout;
                positions.current.set(item.id, { x, width });
                if (item.id === category) revealActiveFilter();
              }}
              onPress={() => router.setParams({ specialty: item.id })}
              style={[styles.filter, category === item.id && styles.activeFilter]}>
              <Text style={[styles.filterText, category === item.id && styles.activeFilterText]}>{specialtyLabel(item, language)}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Pressable accessibilityRole="button" accessibilityLabel={moreFilters
          ? t('Следующие специальности', 'Келесі мамандықтар', 'More specialties')
          : t('К началу списка специальностей', 'Мамандықтар тізімінің басына', 'Back to the start of specialties')}
          onPress={() => filters.current?.scrollTo({ x: moreFilters ? scrollOffset.current + scrollWidth.current - 24 : 0, animated: !reduced })}
          style={styles.filterArrow}>
          <Icon name={moreFilters ? 'chevron-right' : 'chevron-left'} size={20} />
        </Pressable>
      </View>
      <View style={styles.filterControls}>
        {filterGroups.map(({ key, title, neutral, options }) => (
          <CatalogFilterButton key={key} active={!neutral} expanded={openMenu === key} label={neutral ? title : options.find(({ selected }) => selected)?.label ?? title} onPress={() => toggleMenu(key)} />
        ))}
      </View>
      {openMenu === 'filters' && (
        <View style={[common.card, styles.options]}>
          {filterGroups.map(({ key, title, options }) => (
            <View key={key} style={styles.group}>
              <Text style={styles.filterText}>{title}</Text>
              <CatalogChoices choices={options} />
            </View>
          ))}
          <CatalogChoices choices={choices('favoritesOnly', [
            [false, t('Все врачи', 'Барлық дәрігерлер', 'All doctors')],
            [true, t('Только избранные', 'Тек таңдаулылар', 'Favorites only')],
          ])} />
          <MotionPressable accessibilityRole="button" onPress={() => { setListingFilters(defaultListingFilters); setOpenMenu(null); }} style={styles.choice}>
            <Text style={common.link}>{t('Сбросить фильтры', 'Сүзгілерді қалпына келтіру', 'Reset filters')}</Text>
          </MotionPressable>
        </View>
      )}
      {activeGroup && <View style={common.card}><CatalogChoices choices={activeGroup.options} /></View>}
      <View style={common.row}>
        <Text style={[common.fill, styles.resultCount]} accessibilityLiveRegion="polite">{resultsCount}</Text>
        <MotionPressable accessibilityRole="button" aria-expanded={openMenu === 'sort'} onPress={() => toggleMenu('sort')}
          style={[common.row, styles.sort]}>
          <Text style={[styles.filterText, listingFilters.sort !== 'recommended' && common.link]}>{listingFilters.sort === 'recommended'
            ? t('Сортировка', 'Сұрыптау', 'Sort') : sorting.find(({ selected }) => selected)?.label}</Text>
          <Icon name={openMenu === 'sort' ? 'chevron-up' : 'chevron-down'} size={17} color={colors.text} />
        </MotionPressable>
      </View>
      {openMenu === 'sort' && <View style={common.card}><CatalogChoices choices={sorting} /></View>}
      {results.length === 0 ? <Empty title={t('Врачи не найдены', 'Дәрігерлер табылмады', 'No doctors found')}
        detail={t('Попробуйте изменить запрос или фильтры.', 'Сұрауды немесе сүзгілерді өзгертіп көріңіз.', 'Try changing your search or filters.')} /> :
        <View style={styles.results}>
          {results.map((doctor) => <DoctorListing key={doctor.id} doctor={doctor} />)}
        </View>
      }
    </Page>
  );
}

const styles = StyleSheet.create({
  searchRow: { gap: 8 },
  search: { minHeight: 44, paddingHorizontal: 12, gap: 8, backgroundColor: colors.white, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, borderRadius: 25 },
  input: { flex: 1, minWidth: 0, minHeight: 42, color: colors.text, fontSize: 15 },
  clear: { minWidth: 38, minHeight: 42, justifyContent: 'center', alignItems: 'center' },
  searchButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 22, backgroundColor: colors.blue },
  searchButtonText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  banner: { padding: 16, borderRadius: 21, gap: 8, backgroundColor: colors.blue },
  bannerArrow: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  bannerDate: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, marginTop: 5, paddingTop: 6, gap: 6 },
  bannerTime: { color: colors.text, fontSize: 14, fontWeight: '600' },
  section: { gap: 8 },
  sectionTitle: { fontSize: 18, lineHeight: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: tileGap },
  tile: { minHeight: 72, padding: 3, justifyContent: 'center', alignItems: 'center', gap: 4, borderRadius: 14 },
  tileText: { fontSize: 11, lineHeight: 14, width: '100%', textAlign: 'center', color: colors.text, fontWeight: '600' },
  featuredGroup: { gap: 8 },
  featuredSideBySide: { flexDirection: 'row' },
  featuredCard: { padding: 0 },
  featuredLink: { gap: 8, padding: 8, minHeight: 94 },
  featuredDetails: { gap: 2, paddingTop: 9 },
  featuredName: { color: colors.text, fontSize: 14, lineHeight: 17, fontWeight: '700' },
  smallMuted: { color: colors.secondary, fontSize: 12, lineHeight: 16, flexShrink: 1 },
  favorite: { alignItems: 'center', justifyContent: 'center', position: 'absolute', right: 0, top: 0, width: 44, height: 44 },
  rating: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 4 },
  ratingValue: { color: colors.text, fontSize: 13, fontWeight: '700' },
  filters: { gap: 5 },
  filterArrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.white, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth },
  filter: { minHeight: 44, justifyContent: 'center', borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth, backgroundColor: colors.white, borderRadius: 22, paddingHorizontal: 10 },
  filterText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  activeFilter: { backgroundColor: colors.primary, borderColor: colors.primary },
  activeFilterText: { color: colors.white },
  filterControls: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filterControl: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  options: { gap: 12 },
  group: { gap: 6 },
  choiceList: { gap: 4 },
  choice: { minHeight: 44, justifyContent: 'center', borderRadius: 12, paddingHorizontal: 10 },
  selectedChoice: { backgroundColor: colors.blue, borderColor: colors.border },
  sort: { minHeight: 40, gap: 4, alignSelf: 'flex-start' },
  resultCount: { color: colors.text, fontSize: 13, fontWeight: '700' },
  results: { gap: 8 },
  filterCount: { position: 'absolute', top: 0, right: -3, minWidth: 17, borderRadius: 9, backgroundColor: colors.primary, color: colors.white, fontSize: 11, lineHeight: 17, textAlign: 'center', fontWeight: '700' },
  listing: { padding: 12, gap: 10 },
  listingIdentity: { alignItems: 'center', gap: 11 },
  listingDetails: { gap: 2, alignItems: 'flex-start' },
  listingAvatar: { borderRadius: 15 },
  listingFooter: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingTop: 9, alignItems: 'flex-end' },
  listingMeta: { color: colors.secondary, fontSize: 13, lineHeight: 19 },
  availability: { backgroundColor: colors.blue, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 9, gap: 5, maxWidth: '100%' },
  availabilityText: { color: colors.primary, fontSize: 12, fontWeight: '700', flexShrink: 1 },
  online: { backgroundColor: colors.mint },
  onlineText: { color: '#225941' },
  price: { alignItems: 'flex-end', flexShrink: 0 },
  priceText: { fontVariant: ['tabular-nums'] },
});
