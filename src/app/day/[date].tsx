import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useAcademicStore } from '@/store/useAcademicStore';
import { radius, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import type { DayStatus } from '@/types/academic';
import { formatReadableDate, parseISODate } from '@/utils/date';

const STATUS_OPTIONS: {
  label: string;
  value: DayStatus;
  variant: 'success' | 'danger' | 'warning';
}[] = [
  { label: 'Class Day', value: 'CLASS_DAY', variant: 'success' },
  { label: 'Holiday', value: 'HOLIDAY', variant: 'danger' },
  { label: 'Buffer Day', value: 'BUFFER_DAY', variant: 'warning' },
];

export default function DayDetailsScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const { academicDays, timetableRules, subjects, events, setDayStatus } =
    useAcademicStore();

  const isoDate = date ?? '';
  const dayRecord = academicDays[isoDate];
  const currentStatus: DayStatus = dayRecord?.dayStatus ?? 'CLASS_DAY';
  const [notes, setNotes] = useState(dayRecord?.notes ?? '');

  useEffect(() => {
    setNotes(dayRecord?.notes ?? '');
  }, [dayRecord?.notes]);

  const weekday = isoDate ? parseISODate(isoDate).getDay() : 0;
  const scheduledClasses = timetableRules.filter((r) => r.weekday === weekday);
  const dayEvents = events.filter((e) => e.date === isoDate);

  const handleStatusChange = async (status: DayStatus) => {
    if (!isoDate) return;
    await setDayStatus(db, isoDate, status, notes);
  };

  const handleSaveNotes = async () => {
    if (!isoDate) return;
    await setDayStatus(db, isoDate, currentStatus, notes);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.h2, { color: colors.text }]}>
            Day Details
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {isoDate ? formatReadableDate(isoDate) : ''}
          </Text>
        </View>
        <Badge
          label={
            STATUS_OPTIONS.find((s) => s.value === currentStatus)?.label ??
            'Class Day'
          }
          variant={
            STATUS_OPTIONS.find((s) => s.value === currentStatus)?.variant ??
            'success'
          }
        />
      </View>

      <Card>
        <Text
          style={[
            typography.h3,
            { color: colors.text, marginBottom: spacing.sm },
          ]}
        >
          Day Status
        </Text>
        <View style={styles.statusRow}>
          {STATUS_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              title={opt.label}
              variant={currentStatus === opt.value ? 'primary' : 'outline'}
              onPress={() => void handleStatusChange(opt.value)}
              style={{ flex: 1 }}
            />
          ))}
        </View>
      </Card>

      <Card>
        <Text
          style={[
            typography.h3,
            { color: colors.text, marginBottom: spacing.sm },
          ]}
        >
          Scheduled Classes ({scheduledClasses.length})
        </Text>
        {scheduledClasses.length === 0 ? (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            No classes scheduled on this weekday.
          </Text>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {scheduledClasses.map((rule) => {
              const subj = subjects.find((s) => s.id === rule.subjectId);
              return (
                <View
                  key={rule.id}
                  style={[
                    styles.classItem,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[typography.bodyMedium, { color: colors.text }]}>
                    {subj?.name ?? 'Unknown'} ({subj?.code ?? ''})
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textSecondary }]}
                  >
                    {rule.startTime} - {rule.endTime}
                    {rule.location ? ` · ${rule.location}` : ''}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      <Card>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: spacing.sm,
          }}
        >
          <Text style={[typography.h3, { color: colors.text }]}>
            Exams &amp; Quizzes ({dayEvents.length})
          </Text>
          <Button
            title="+ Add Event"
            variant="secondary"
            onPress={() => router.push(`/event/form?date=${isoDate}`)}
            style={{ minHeight: 34, paddingVertical: 4, paddingHorizontal: 10 }}
          />
        </View>
        {dayEvents.length === 0 ? (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            No exams or quizzes on this date.
          </Text>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {dayEvents.map((evt) => {
              const subj = subjects.find((s) => s.id === evt.subjectId);
              return (
                <Pressable
                  key={evt.id}
                  onPress={() => router.push(`/event/${evt.id}`)}
                  style={[
                    styles.classItem,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[typography.bodyMedium, { color: colors.text }]}>
                    {evt.title} ({evt.eventType})
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textSecondary }]}
                  >
                    {subj?.code ?? ''} · {evt.startTime} ({evt.durationMinutes}m)
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </Card>

      <Card>
        <Text
          style={[
            typography.h3,
            { color: colors.text, marginBottom: spacing.sm },
          ]}
        >
          Notes
        </Text>
        <TextInput
          multiline
          numberOfLines={3}
          placeholder="Add notes for this day..."
          placeholderTextColor={colors.textMuted}
          value={notes}
          onChangeText={setNotes}
          style={[
            styles.notesInput,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
        />
        <Button
          title="Save Notes"
          variant="secondary"
          onPress={() => void handleSaveNotes()}
          style={{ marginTop: spacing.sm }}
        />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backBtn: {
    padding: spacing.xs,
  },
  statusRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  classItem: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 15,
    textAlignVertical: 'top',
    minHeight: 80,
  },
});
