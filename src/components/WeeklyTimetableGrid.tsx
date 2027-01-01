import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import type { Subject, TimetableRule } from '@/types/academic';

interface WeeklyTimetableGridProps {
  timetableRules: TimetableRule[];
  subjects: Subject[];
}

const WEEKDAY_FULL: Record<number, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

function formatSlotHeader(startTime: string, endTime: string): string {
  const clean = (t: string) => {
    const [h, m] = t.split(':');
    const hour = Number(h);
    return m === '00' ? String(hour) : `${hour}:${m}`;
  };
  return `${clean(startTime)}-${clean(endTime)}`;
}

export function WeeklyTimetableGrid({
  timetableRules,
  subjects,
}: WeeklyTimetableGridProps) {
  const { colors } = useTheme();

  const { timeColumns, weekdays } = useMemo(() => {
    const slotMap = new Map<string, { startTime: string; endTime: string }>();
    const wdSet = new Set<number>([1, 2, 3, 4, 5]);

    for (const rule of timetableRules) {
      const key = `${rule.startTime}-${rule.endTime}`;
      if (!slotMap.has(key)) {
        slotMap.set(key, { startTime: rule.startTime, endTime: rule.endTime });
      }
      wdSet.add(rule.weekday);
    }

    const cols = Array.from(slotMap.values()).sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
    const days = Array.from(wdSet).sort((a, b) => a - b);
    return { timeColumns: cols, weekdays: days };
  }, [timetableRules]);

  if (timetableRules.length === 0) {
    return null;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator
      style={[
        styles.container,
        { borderColor: colors.border, backgroundColor: colors.surface },
      ]}
    >
      <View>
        {/* Header Row */}
        <View style={[styles.row, { backgroundColor: colors.surfaceElevated }]}>
          <View
            style={[
              styles.dayCell,
              styles.cell,
              { borderColor: colors.border },
            ]}
          >
            <Text style={[typography.label, { color: colors.text }]}>
              Day|Slot
            </Text>
          </View>
          {timeColumns.map((col) => {
            const key = `${col.startTime}-${col.endTime}`;
            return (
              <View
                key={key}
                style={[
                  styles.slotCell,
                  styles.cell,
                  { borderColor: colors.border },
                ]}
              >
                <Text
                  style={[typography.label, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {formatSlotHeader(col.startTime, col.endTime)}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Weekday Rows */}
        {weekdays.map((wd) => (
          <View key={wd} style={styles.row}>
            <View
              style={[
                styles.dayCell,
                styles.cell,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceElevated,
                },
              ]}
            >
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {WEEKDAY_FULL[wd] ?? `Day ${wd}`}
              </Text>
            </View>
            {timeColumns.map((col) => {
              const key = `${col.startTime}-${col.endTime}`;
              const matching = timetableRules.filter(
                (r) =>
                  r.weekday === wd &&
                  r.startTime === col.startTime &&
                  r.endTime === col.endTime
              );
              const label = matching
                .map((r) => {
                  const s = subjects.find((sub) => sub.id === r.subjectId);
                  return s?.name ?? s?.code ?? '';
                })
                .filter(Boolean)
                .join(' / ');

              return (
                <View
                  key={key}
                  style={[
                    styles.slotCell,
                    styles.cell,
                    { borderColor: colors.border },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: label ? colors.text : colors.textMuted,
                        fontWeight: label ? '600' : '400',
                      },
                    ]}
                    numberOfLines={2}
                  >
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    borderRightWidth: 1,
    borderBottomWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    justifyContent: 'center',
  },
  dayCell: {
    width: 100,
  },
  slotCell: {
    width: 110,
  },
});
