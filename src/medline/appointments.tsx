import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { getDoctor } from './catalog';
import { useLocale } from './locale';
import { doctorName, doctorSpecialty, formatVisitDate, formatVisitMonth, weekDayLabels } from './localized-catalog';
import { MotionPressable, MotionReveal } from './motion';
import { dateId, isDemoDay, slotIsFree, type Visit, visitTimes } from './schedule';
import { useDemo } from './store';
import { Avatar, colors, common, DemoDialog, Empty, Icon, IconButton, Page, PrimaryButton } from './ui';

const daysInMonth = 31;
const firstDayOffset = (new Date(dateId(1)).getUTCDay() + 6) % 7;
const weeks = Array.from({ length: Math.ceil((firstDayOffset + daysInMonth) / 7) }, (_, week) =>
  Array.from({ length: 7 }, (_, weekday) => week * 7 + weekday - firstDayOffset + 1),
);

function DateGrid({ rows, selected, bookedDays, onSelect, editing = false }: {
  rows: number[][];
  selected: string;
  bookedDays?: Set<string>;
  onSelect: (day: string) => void;
  editing?: boolean;
}) {
  const { language, t } = useLocale();
  return (
    <>
      <View style={styles.week}>
        {weekDayLabels(language).map((label) => <Text key={label} style={styles.weekday}>{label}</Text>)}
      </View>
      {rows.map((week) => (
        <View key={week[0]} style={styles.week}>
          {week.map((date) => {
            if (date < 1 || date > daysInMonth) return <View key={date} style={styles.dateTarget} />;
            const id = dateId(date);
            const active = selected === id;
            const booked = bookedDays?.has(id);
            const label = formatVisitDate(id, language);
            const suffix = booked ? t(', есть записи', ', жазылулар бар', ', has appointments') : '';
            return (
              <Pressable key={date} accessibilityRole="button" accessibilityState={{ selected: active }}
                {...(Platform.OS === 'web' ? { 'aria-pressed': active } : {})}
                accessibilityLabel={(editing ? t('Новая дата: ', 'Жаңа күн: ', 'New date: ') : '') + label + suffix}
                onPress={() => onSelect(id)} style={styles.dateTarget}>
                <View style={[styles.date, active && styles.selected]}>
                  <Text style={[styles.number, active && styles.activeNumber]}>{date}</Text>
                  {booked && <View style={[styles.dot, active && styles.activeDot]} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </>
  );
}

export function AppointmentsScreen() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  const { language, t } = useLocale();
  const { schedule, reschedule } = useDemo();
  const [showMonth, setShowMonth] = useState(false);
  const [editing, setEditing] = useState(false);
  const selected = isDemoDay(day) ? day : dateId(12);
  const selectedWeek = Math.floor((Number(selected.slice(-2)) + firstDayOffset - 1) / 7);
  const firstWeek = selectedWeek < 2 ? selectedWeek : selectedWeek - 1;
  const bookedDays = new Set(schedule.map((visit) => visit.day));
  const previousDay = useRef(selected);
  const changedDay = previousDay.current !== selected;
  useEffect(() => { previousDay.current = selected; }, [selected]);
  const items = schedule.filter((visit) => visit.day === selected);

  return (
    <>
      <Page>
        <Text accessibilityRole="header" style={common.title}>{t('Записи', 'Жазылулар', 'Appointments')}</Text>
        <View style={styles.calendar}>
          <View style={common.row}>
            <Text style={[common.section, common.fill]}>{formatVisitMonth(selected, language)}</Text>
            <IconButton compact name="calendar-month-outline"
              label={showMonth ? t('Свернуть календарь', 'Күнтізбені жинау', 'Collapse calendar') : t('Показать весь месяц', 'Толық айды көрсету', 'Show full month')}
              onPress={() => setShowMonth(!showMonth)} />
          </View>
          <DateGrid rows={showMonth ? weeks : weeks.slice(firstWeek, firstWeek + 2)} selected={selected}
            bookedDays={bookedDays} onSelect={(next) => router.setParams({ day: next })} />
          <View style={styles.legend}>
            <View style={styles.legendDot} />
            <Text style={common.muted}>{t('Есть записи', 'Жазылулар бар', 'Appointments available')}</Text>
          </View>
        </View>
        <MotionReveal key={selected} animate={changedDay} kind="content" style={styles.agenda}>
          <View style={common.row}>
            <Text accessibilityRole="header" style={[common.section, common.fill]}>{formatVisitDate(selected, language)}</Text>
            {items.length > 0 && <IconButton compact name="square-edit-outline"
              label={t('Перенести запись', 'Жазылуды ауыстыру', 'Reschedule appointment')} onPress={() => setEditing(true)} />}
          </View>
          {items.length === 0 && <Empty title={t('На этот день записей нет', 'Бұл күнге жазылулар жоқ', 'No appointments for this date')} />}
          {items.map((visit, index) => {
            const doctor = getDoctor(visit.doctorId)!;
            return (
              <View key={visit.id} style={[common.row, styles.visitRow, index > 0 && styles.separator]}>
                <Text style={styles.time}>{visit.time}</Text>
                <MotionPressable accessibilityRole="button" onPress={() => router.push({ pathname: '/doctor/[id]', params: { id: doctor.id } })}
                  style={[common.row, common.fill, styles.visit, index % 2 === 1 && styles.visitAlternate]}>
                  <Avatar id={doctor.id} round size={38} />
                  <View style={common.fill}>
                    <Text style={common.name}>{doctorName(doctor, language)}</Text>
                    <Text style={common.muted}>{doctorSpecialty(doctor, language)}</Text>
                  </View>
                </MotionPressable>
              </View>
            );
          })}
        </MotionReveal>
      </Page>
      {editing && items.length > 0 && (
        <AppointmentEditor items={items} schedule={schedule} onClose={() => setEditing(false)}
          onSave={(id, nextDay, time) => {
            reschedule(id, nextDay, time);
            setEditing(false);
            router.setParams({ day: nextDay });
          }} />
      )}
    </>
  );
}

function AppointmentEditor({ items, schedule, onClose, onSave }: {
  items: Visit[];
  schedule: Visit[];
  onClose: () => void;
  onSave: (visitId: string, day: string, time: string) => void;
}) {
  const { language, t } = useLocale();
  const [visit, setVisit] = useState(items.length === 1 ? items[0] : null);
  const [day, setDay] = useState(items[0].day);
  const [time, setTime] = useState(items[0].time);
  const availableTimes = visit ? visitTimes.filter((slot) => slotIsFree(schedule, visit.id, day, slot)) : [];
  const selectedTime = availableTimes.includes(time) ? time : availableTimes[0];
  const title = t('Перенести запись', 'Жазылуды ауыстыру', 'Reschedule appointment');

  return (
    <DemoDialog title={title} onClose={onClose}>
      {visit ? (
        <>
          <Text style={common.name}>{doctorName(getDoctor(visit.doctorId)!, language)}</Text>
          <View style={styles.editorCalendar}>
            <Text style={common.name}>{formatVisitMonth(day, language)}</Text>
            <DateGrid rows={weeks} selected={day} onSelect={setDay} editing />
          </View>
          <Text style={common.name}>{t('Свободное время', 'Бос уақыт', 'Available times')}</Text>
          <View style={styles.slots}>
            {availableTimes.map((slot) => (
              <MotionPressable key={slot} accessibilityRole="button" accessibilityState={{ selected: slot === selectedTime }}
                {...(Platform.OS === 'web' ? { 'aria-pressed': slot === selectedTime } : {})}
                style={[styles.slot, slot === selectedTime && styles.selected]} onPress={() => setTime(slot)}>
                <Text style={[styles.number, slot === selectedTime && styles.activeNumber]}>{slot}</Text>
              </MotionPressable>
            ))}
          </View>
          {selectedTime
            ? <PrimaryButton title={t('Сохранить', 'Сақтау', 'Save')} onPress={() => onSave(visit.id, day, selectedTime)} />
            : <Text style={common.muted}>{t('Свободного времени нет', 'Бос уақыт жоқ', 'No times available')}</Text>}
        </>
      ) : (
        <>
          <Text style={common.muted}>{t('Выберите запись, которую хотите перенести.', 'Ауыстырғыңыз келетін жазылуды таңдаңыз.', 'Choose the appointment you want to reschedule.')}</Text>
          {items.map((item) => {
            const doctor = getDoctor(item.doctorId)!;
            return (
              <MotionPressable key={item.id} accessibilityRole="button" style={[common.card, common.row]} onPress={() => {
                setVisit(item);
                setDay(item.day);
                setTime(item.time);
              }}>
                <Text style={styles.time}>{item.time}</Text>
                <Text style={[common.name, common.fill]}>{doctorName(doctor, language)}</Text>
                <Icon name="chevron-right" size={18} />
              </MotionPressable>
            );
          })}
        </>
      )}
    </DemoDialog>
  );
}

const styles = StyleSheet.create({
  calendar: { backgroundColor: colors.mint, borderRadius: 20, padding: 12, gap: 5 },
  week: { flexDirection: 'row', alignItems: 'center' },
  weekday: { color: colors.secondary, flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '700' },
  dateTarget: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 45 },
  date: { backgroundColor: colors.white, width: '90%', maxWidth: 42, aspectRatio: 1, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.primary },
  number: { color: colors.text, fontSize: 15, fontWeight: '700' },
  activeNumber: { color: colors.white },
  dot: { position: 'absolute', bottom: 3, backgroundColor: colors.primary, width: 5, height: 5, borderRadius: 3 },
  activeDot: { backgroundColor: colors.white },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  legendDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary },
  agenda: { gap: 4 },
  visitRow: { paddingVertical: 5 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  time: { color: colors.secondary, minWidth: 48, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  visit: { padding: 6, paddingEnd: 12, backgroundColor: colors.blue, borderRadius: 28 },
  visitAlternate: { backgroundColor: '#EDF1F5' },
  editorCalendar: { backgroundColor: colors.mint, borderRadius: 16, padding: 8, gap: 2 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: { minHeight: 44, borderRadius: 22, minWidth: 58, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.blue },
});
