import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useAcademicStore } from '@/store/useAcademicStore';
import { radius, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import type { DayStatus } from '@/types/academic';
import {
  formatReadableDate,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  MONTH_NAMES,
  toISODate,
  WEEKDAY_SHORT,
} from '@/utils/date';
import { getScheduledRulesForDate } from '@/utils/schedule';

type FilterType = 'ALL' | DayStatus;

export default function CalendarScreen() {
  const { colors } = useTheme();
  const {
    activeCourseSet,
    academicDays,
    events,
    timetableRules,
    subjects,
    dayWeekdayOverrides,
  } = useAcademicStore();

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [filter, setFilter] = useState<FilterType>('ALL');

  const todayIso = toISODate(now);
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const cells = useMemo(() => {
    const firstDay = getFirstWeekdayOfMonth(year, month);
    const totalDays = getDaysInMonth(year, month);
    const result: ({ day: number; iso: string } | null)[] = [];

    for (let i = 0; i < firstDay; i++) {
      result.push(null);
    }
    for (let d = 1; d <= totalDays; d++) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      result.push({ day: d, iso: `${year}-${mStr}-${dStr}` });
    }
    return result;
  }, [year, month]);

  const goPrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const getStatusColor = (status: DayStatus) => {
    if (status === 'HOLIDAY') return colors.danger;
    if (status === 'BUFFER_DAY') return colors.warning;
    return colors.success;
  };

  return (
    <ScreenContainer>
      <Text style={[typography.h1, { color: colors.text }]}>
        Academic Calendar
      </Text>

      {!activeCourseSet ? (
        <EmptyState
          icon="calendar-outline"
          title="No Active Semester"
          description="Create a course set in the Courses tab to manage your academic calendar."
          actionLabel="Go to Courses"
          onAction={() => router.push('/(tabs)/courses')}
        />
      ) : (
        <>
          <View style={styles.filterRow}>
            {(
              [
                { label: 'All', value: 'ALL' },
                { label: 'Class Day', value: 'CLASS_DAY' },
                { label: 'Holiday', value: 'HOLIDAY' },
                { label: 'Buffer', value: 'BUFFER_DAY' },
              ] as { label: string; value: FilterType }[]
            ).map((item) => (
              <Pressable
                key={item.value}
                onPress={() => setFilter(item.value)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor:
                      filter === item.value
                        ? colors.primaryLight
                        : colors.surface,
                    borderColor:
                      filter === item.value ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color:
                      filter === item.value
                        ? colors.primary
                        : colors.textSecondary,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Card>
            <View style={styles.monthHeader}>
              <Pressable onPress={goPrevMonth} style={styles.navBtn}>
                <Ionicons name="chevron-back" size={20} color={colors.text} />
              </Pressable>
              <Text style={[typography.h3, { color: colors.text }]}>
                {MONTH_NAMES[month]} {year}
              </Text>
              <Pressable onPress={goNextMonth} style={styles.navBtn}>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.text}
                />
              </Pressable>
            </View>

            <View style={styles.weekHeader}>
              {WEEKDAY_SHORT.map((w) => (
                <Text
                  key={w}
                  style={[
                    styles.weekLabel,
                    { color: colors.textMuted },
                  ]}
                >
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((cell, idx) => {
                if (!cell) {
                  return <View key={`empty_${idx}`} style={styles.cell} />;
                }

                const dayRecord = academicDays[cell.iso];
                const status: DayStatus = dayRecord?.dayStatus ?? 'CLASS_DAY';
                const dayEvents = events.filter((e) => e.date === cell.iso);
                const hasExam = dayEvents.some((e) => e.eventType === 'EXAM');
                const hasQuiz = dayEvents.some((e) => e.eventType === 'QUIZ');
                const dimmed = filter !== 'ALL' && filter !== status;
                const isToday = cell.iso === todayIso;
                const isSelected = cell.iso === selectedDate;
                const dotColor = getStatusColor(status);

                return (
                  <Pressable
                    key={cell.iso}
                    onPress={() => setSelectedDate(cell.iso)}
                    style={[
                      styles.cell,
                      isToday && {
                        borderColor: colors.primary,
                        borderWidth: 1.5,
                      },
                      isSelected && {
                        backgroundColor: colors.primaryLight,
                        borderColor: colors.primary,
                        borderWidth: 1.5,
                      },
                      dimmed && { opacity: 0.25 },
                    ]}
                  >
                    <Text
                      style={{
                        color: isToday ? colors.primary : colors.text,
                        fontWeight: isToday ? '700' : '500',
                        fontSize: 13,
                        lineHeight: 15,
                        textAlign: 'center',
                        includeFontPadding: false,
                        marginTop: -2,
                      }}
                    >
                      {cell.day}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 2, justifyContent: 'center', alignItems: 'center' }}>
                      <View
                        style={[styles.dot, { backgroundColor: dotColor }]}
                      />
                      {hasExam ? (
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: colors.primary },
                          ]}
                        />
                      ) : null}
                      {hasQuiz ? (
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: colors.textSecondary },
                          ]}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <Card>
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors.success }]} />
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Class Day
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors.danger }]} />
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Holiday
                </Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors.warning }]} />
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  Buffer Day
                </Text>
              </View>
            </View>
          </Card>

          {(() => {
            const selectedDayStatus: DayStatus =
              academicDays[selectedDate]?.dayStatus ?? 'CLASS_DAY';
            const dayClasses = getScheduledRulesForDate({
              date: selectedDate,
              activeCourseSet,
              academicDays,
              dayWeekdayOverrides,
              timetableRules,
              subjects,
            });

            return (
              <Card style={{ gap: spacing.sm }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Text style={[typography.h3, { color: colors.text }]}>
                    {formatReadableDate(selectedDate)}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: getStatusColor(selectedDayStatus),
                        fontWeight: '600',
                      },
                    ]}
                  >
                    {selectedDayStatus === 'HOLIDAY'
                      ? 'Holiday'
                      : selectedDayStatus === 'BUFFER_DAY'
                        ? 'Buffer Day'
                        : 'Class Day'}
                  </Text>
                </View>

                {dayClasses.length === 0 ? (
                  <Text style={[typography.body, { color: colors.textSecondary }]}>
                    No classes scheduled on this day.
                  </Text>
                ) : (
                  <View style={{ gap: spacing.xs }}>
                    {dayClasses.map((rule) => {
                      const subj = subjects.find((s) => s.id === rule.subjectId);
                      return (
                        <View
                          key={rule.id}
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            paddingVertical: 4,
                          }}
                        >
                          <Text
                            style={[
                              typography.bodyMedium,
                              { color: colors.text, flex: 1 },
                            ]}
                          >
                            {subj?.name ?? 'Unknown Subject'}
                          </Text>
                          <Text
                            style={[
                              typography.caption,
                              { color: colors.textSecondary },
                            ]}
                          >
                            {rule.startTime} - {rule.endTime}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                <Button
                  title="Details"
                  variant="outline"
                  onPress={() => router.push(`/day/${selectedDate}`)}
                />
              </Card>
            );
          })()}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  navBtn: {
    padding: spacing.xs,
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: 'transparent',
    padding: 2,
    paddingBottom: 10,
    gap: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
});
