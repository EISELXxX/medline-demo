import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getDoctor, visits, visitsForDay } from './catalog';
import { Avatar, colors, common, Empty, Icon, Page } from './ui';

const dateId = (day: number) => '2026-12-' + String(day).padStart(2, '0');
const bookedDays = new Set(visits.map((visit) => visit.day));
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const weeks = [
  [7, 8, 9, 10, 11, 12, 13],
  [14, 15, 16, 17, 18, 19, 20],
];

export function AppointmentsScreen() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  const selected = day && weeks.flat().some((date) => dateId(date) === day) ? day : visits[0].day;
  const items = visitsForDay(selected);
  return (
    <Page>
      <Text accessibilityRole="header" style={common.title}>Записи</Text>
      <View style={styles.calendar}>
        <View style={common.row}>
          <Text style={[common.section, common.fill]}>Декабрь 2026</Text>
          <Icon name="calendar-month-outline" />
        </View>
        <View style={styles.week}>
          {weekdays.map((label) => <Text key={label} style={styles.weekday}>{label}</Text>)}
        </View>
        {weeks.map((week) => (
          <View key={week[0]} style={styles.week}>
            {week.map((date) => {
              const id = dateId(date);
              const active = selected === id;
              const booked = bookedDays.has(id);
              return (
                <Pressable key={date} accessibilityRole="button" accessibilityState={{ selected: active }}
                  accessibilityLabel={date + ' декабря' + (booked ? ', есть записи' : '')}
                  onPress={() => router.setParams({ day: id })} style={styles.dateTarget}>
                  <View style={[styles.date, active && styles.selected]}>
                    <Text style={[styles.number, active && styles.activeNumber]}>{date}</Text>
                    {booked && <View style={[styles.dot, active && styles.activeDot]} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Text accessibilityRole="header" style={common.section}>{Number(selected.slice(-2))} декабря</Text>
      {items.length === 0 && <Empty title="На этот день записей нет" />}
      {items.map((visit) => {
        const doctor = getDoctor(visit.doctorId)!;
        return (
          <View key={visit.time} style={common.row}>
            <Text style={styles.time}>{visit.time}</Text>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/doctor/[id]', params: { id: doctor.id } })}
              style={[common.row, common.fill, styles.visit]}>
              <Avatar id={doctor.id} round size={42} />
              <View style={common.fill}>
                <Text style={common.name}>{doctor.name}</Text>
                <Text style={common.muted}>{doctor.specialty}</Text>
              </View>
              <Icon name="chevron-right" size={19} />
            </Pressable>
          </View>
        );
      })}
    </Page>
  );
}

const styles = StyleSheet.create({
  calendar: { backgroundColor: colors.mint, borderRadius: 21, padding: 13, gap: 7 },
  week: { flexDirection: 'row', alignItems: 'center' },
  weekday: { color: colors.secondary, flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '700' },
  dateTarget: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 45 },
  date: { backgroundColor: colors.white, width: '90%', maxWidth: 42, aspectRatio: 1, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.primary },
  number: { color: colors.text, fontSize: 15, fontWeight: '700' },
  activeNumber: { color: colors.white },
  dot: { position: 'absolute', bottom: 5, backgroundColor: colors.primary, width: 4, height: 4, borderRadius: 2 },
  activeDot: { backgroundColor: colors.white },
  time: { color: colors.secondary, width: 48, fontSize: 15, fontWeight: '600' },
  visit: { padding: 9, backgroundColor: colors.blue, borderRadius: 30 },
});
