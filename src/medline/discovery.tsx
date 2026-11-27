import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { doctors, findDoctors, getDoctor, priceLabel, specialties, visits } from './catalog';
import { Avatar, colors, common, Empty, Icon, Page } from './ui';

function openDoctor(id: string) {
  router.push({ pathname: '/doctor/[id]', params: { id } });
}

function openCatalog(specialty = 'all', q = '') {
  router.navigate({ pathname: '/doctors', params: { specialty, q } });
}

function Search({ value, onChange, onSubmit }: { value: string; onChange: (value: string) => void; onSubmit?: () => void }) {
  return (
    <View style={[common.row, styles.search]}>
      <Icon name="magnify" color={colors.secondary} size={21} />
      <TextInput
        accessibilityLabel="Поиск врача по имени"
        placeholder="Поиск врача по имени"
        placeholderTextColor={colors.secondary}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.input}
      />
      {value.length > 0 && (
        <Pressable accessibilityRole="button" accessibilityLabel="Очистить поиск" onPress={() => onChange('')} style={styles.clear}>
          <Icon name="close" size={20} color={colors.secondary} />
        </Pressable>
      )}
    </View>
  );
}

export function HomeScreen() {
  const [query, setQuery] = useState('');
  const narrow = useWindowDimensions().width < 375;
  const tileStyle = [common.card, styles.tile, narrow && styles.wideTile];
  const [visit] = visits;
  const nextDoctor = getDoctor(visit.doctorId)!;
  return (
    <Page>
      <Search value={query} onChange={setQuery} onSubmit={() => openCatalog('all', query.trim())} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'Ближайшая запись, ' + nextDoctor.name + ', 12 декабря в ' + visit.time}
        onPress={() => router.navigate({ pathname: '/appointments', params: { day: visit.day } })}
        style={styles.banner}
      >
        <View style={common.row}>
          <Text style={[common.section, common.fill]}>Ближайшая запись</Text>
          <Icon name="chevron-right" />
        </View>
        <View style={common.row}>
          <Avatar id={nextDoctor.id} size={66} />
          <View style={common.fill}>
            <Text style={common.name}>{nextDoctor.name}</Text>
            <Text style={common.muted}>{nextDoctor.specialty}</Text>
          </View>
        </View>
        <View style={[common.row, styles.bannerDate]}>
          <Icon name="calendar-blank-outline" size={18} />
          <Text style={common.name}>12 декабря · {visit.time}</Text>
        </View>
      </Pressable>
      <View style={styles.section}>
        <View style={common.row}>
          <Text accessibilityRole="header" style={[common.section, common.fill]}>Специальности</Text>
          <Pressable accessibilityRole="button" onPress={() => openCatalog()} hitSlop={10}>
            <Text style={common.link}>Все</Text>
          </Pressable>
        </View>
        <View style={styles.grid}>
          {specialties.map((item) => (
            <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.label} onPress={() => openCatalog(item.id)} style={tileStyle}>
              <Icon name={item.icon} size={22} />
              <Text style={styles.tileText}>{item.label}</Text>
            </Pressable>
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel="Все специальности" onPress={() => openCatalog()} style={tileStyle}>
            <Icon name="view-grid-outline" size={22} />
            <Text style={styles.tileText}>Все врачи</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.section}>
        <View style={common.row}>
          <Text accessibilityRole="header" style={[common.section, common.fill]}>Врачи</Text>
          <Pressable accessibilityRole="button" onPress={() => openCatalog()} hitSlop={10}>
            <Text style={common.link}>Все врачи</Text>
          </Pressable>
        </View>
        <View style={common.row}>
          {doctors.slice(1, 3).map((doctor) => (
            <Pressable key={doctor.id} accessibilityRole="button" onPress={() => openDoctor(doctor.id)} style={[common.card, common.fill, styles.featured]}>
              <Avatar id={doctor.id} />
              <View style={common.fill}>
                <Text style={common.name}>{doctor.name}</Text>
                <Text style={common.muted}>{doctor.specialty}</Text>
                <Text style={common.link}>{priceLabel(doctor.price)}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </Page>
  );
}

export function DoctorsScreen() {
  const { specialty = 'all', q } = useLocalSearchParams<{ specialty?: string; q?: string }>();
  const category = specialties.some((item) => item.id === specialty) ? specialty : 'all';
  const [query, setQuery] = useState(q ?? '');
  useEffect(() => setQuery(q ?? ''), [q]);
  const results = findDoctors(category, query);

  return (
    <Page>
      <Text accessibilityRole="header" style={common.title}>Врачи</Text>
      <Search value={query} onChange={setQuery} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} style={styles.filterRow}>
        {[{ id: 'all', label: 'Все' }, ...specialties].map((item) => (
          <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: category === item.id }}
            onPress={() => router.setParams({ specialty: item.id })}
            style={[styles.filter, category === item.id && styles.activeFilter]}>
            <Text style={[styles.filterText, category === item.id && styles.activeFilterText]}>{item.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {results.length === 0 ? <Empty title="Врачи не найдены" detail="Попробуйте изменить запрос или специальность." /> :
        <View style={styles.results}>
          {results.map((doctor) => (
            <Pressable key={doctor.id} accessibilityRole="button"
              accessibilityLabel={doctor.name + ', ' + doctor.specialty + ', ' + priceLabel(doctor.price)}
              onPress={() => openDoctor(doctor.id)} style={[common.card, common.row]}>
              <Avatar id={doctor.id} />
              <View style={common.fill}>
                <Text style={common.name}>{doctor.name}</Text>
                <Text style={common.muted}>{doctor.specialty}</Text>
                <Text style={common.muted}>Стаж {doctor.experience} лет</Text>
              </View>
              <View style={styles.price}>
                <Text style={common.name}>{priceLabel(doctor.price)}</Text>
                <Text style={common.muted}>за чат</Text>
              </View>
            </Pressable>
          ))}
        </View>
      }
    </Page>
  );
}

const styles = StyleSheet.create({
  search: { minHeight: 48, paddingHorizontal: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 25 },
  input: { flex: 1, minWidth: 0, minHeight: 44, color: colors.text, fontSize: 16 },
  clear: { minWidth: 38, minHeight: 42, justifyContent: 'center', alignItems: 'center' },
  banner: { padding: 16, borderRadius: 21, gap: 12, backgroundColor: colors.blue },
  bannerDate: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 11 },
  section: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '23%', flexGrow: 1, minHeight: 72, padding: 4, justifyContent: 'center', alignItems: 'center', gap: 5, borderRadius: 13 },
  wideTile: { width: '46%' },
  tileText: { fontSize: 10, maxWidth: '100%', textAlign: 'center', color: colors.text, fontWeight: '600' },
  featured: { gap: 8, padding: 11, minHeight: 134, alignItems: 'flex-start' },
  filterRow: { flexGrow: 0 },
  filters: { gap: 8 },
  filter: { minHeight: 44, justifyContent: 'center', borderColor: colors.border, borderWidth: 1, backgroundColor: colors.white, borderRadius: 22, paddingHorizontal: 13 },
  filterText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  activeFilter: { backgroundColor: colors.primary, borderColor: colors.primary },
  activeFilterText: { color: colors.white },
  results: { gap: 9 },
  price: { alignItems: 'flex-end', flexShrink: 0 },
});
