import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useAcademicStore } from '@/store/useAcademicStore';
import { radius, spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import type {
  EventType,
  RecurrenceEditScope,
  RecurrenceFrequency,
} from '@/types/events';
import { toISODate } from '@/utils/date';

const FREQ_OPTIONS: { label: string; value: RecurrenceFrequency }[] = [
  { label: 'No Repeat', value: 'NONE' },
  { label: 'Weekly', value: 'WEEKLY' },
  { label: 'Monthly', value: 'MONTHLY' },
  { label: 'Custom (Days)', value: 'CUSTOM' },
];

export default function EventFormScreen() {
  const { id, date: paramDate, type: paramType } = useLocalSearchParams<{
    id?: string;
    date?: string;
    type?: EventType;
  }>();
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const { subjects, events, addEvent, editEvent } = useAcademicStore();

  const existing = id ? events.find((e) => e.id === id) : undefined;

  const [eventType, setEventType] = useState<EventType>(
    existing?.eventType ?? paramType ?? 'EXAM'
  );
  const [subjectId, setSubjectId] = useState(
    existing?.subjectId ?? subjects[0]?.id ?? ''
  );
  const [title, setTitle] = useState(existing?.title ?? '');
  const [date, setDate] = useState(
    existing?.date ?? paramDate ?? toISODate(new Date())
  );
  const [startTime, setStartTime] = useState(existing?.startTime ?? '10:00');
  const [duration, setDuration] = useState(
    String(existing?.durationMinutes ?? 60)
  );
  const [location, setLocation] = useState(existing?.location ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');

  const [frequency, setFrequency] = useState<RecurrenceFrequency>('NONE');
  const [intervalValue, setIntervalValue] = useState('1');
  const [maxOccurrences, setMaxOccurrences] = useState('10');
  const [editScope, setEditScope] = useState<RecurrenceEditScope>('SINGLE');

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      color: colors.text,
    },
  ];

  const handleSave = async () => {
    if (!subjectId) {
      Alert.alert('No Subject', 'Please add a subject in Courses first.');
      return;
    }
    if (!title.trim() || !date.trim() || !startTime.trim()) {
      Alert.alert('Missing Fields', 'Title, date, and start time are required.');
      return;
    }
    const dur = Math.max(5, Number(duration) || 60);

    if (existing) {
      await editEvent(
        db,
        existing,
        {
          subjectId,
          title,
          date,
          startTime,
          durationMinutes: dur,
          location,
          description,
        },
        editScope
      );
      router.back();
      return;
    }

    await addEvent(db, {
      subjectId,
      eventType,
      title,
      date,
      startTime,
      durationMinutes: dur,
      location,
      description,
      frequency: eventType === 'QUIZ' ? frequency : 'NONE',
      intervalValue: Math.max(1, Number(intervalValue) || 1),
      maxOccurrences: Math.max(1, Number(maxOccurrences) || 10),
    });
    router.back();
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[typography.h2, { color: colors.text }]}>
          {existing ? 'Edit Event' : 'New Event'}
        </Text>
      </View>

      {!existing ? (
        <View style={styles.modeRow}>
          {(['EXAM', 'QUIZ'] as EventType[]).map((t) => (
            <Button
              key={t}
              title={t === 'EXAM' ? 'Examination' : 'Quiz'}
              variant={eventType === t ? 'primary' : 'outline'}
              onPress={() => setEventType(t)}
              style={{ flex: 1 }}
            />
          ))}
        </View>
      ) : null}

      <Card style={{ gap: spacing.md }}>
        <Text style={[typography.label, { color: colors.textSecondary }]}>
          Subject
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {subjects.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => setSubjectId(s.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor:
                      subjectId === s.id
                        ? colors.primaryLight
                        : colors.surfaceElevated,
                    borderColor:
                      subjectId === s.id ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: subjectId === s.id ? colors.primary : colors.text,
                    fontSize: 13,
                    fontWeight: '600',
                  }}
                >
                  {s.code} · {s.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <TextInput
          placeholder="Title (e.g. Midterm Exam / Quiz 1)"
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={setTitle}
          style={inputStyle}
        />
        <TextInput
          placeholder="Date (YYYY-MM-DD)"
          placeholderTextColor={colors.textMuted}
          value={date}
          onChangeText={setDate}
          style={inputStyle}
        />
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <TextInput
            placeholder="Start Time (HH:MM)"
            placeholderTextColor={colors.textMuted}
            value={startTime}
            onChangeText={setStartTime}
            style={[inputStyle, { flex: 1 }]}
          />
          <TextInput
            placeholder="Duration (min)"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
            value={duration}
            onChangeText={setDuration}
            style={[inputStyle, { flex: 1 }]}
          />
        </View>
        <TextInput
          placeholder="Location (optional)"
          placeholderTextColor={colors.textMuted}
          value={location}
          onChangeText={setLocation}
          style={inputStyle}
        />
        <TextInput
          placeholder="Description (optional)"
          placeholderTextColor={colors.textMuted}
          value={description}
          onChangeText={setDescription}
          multiline
          style={[inputStyle, { minHeight: 72, textAlignVertical: 'top' }]}
        />
      </Card>

      {!existing && eventType === 'QUIZ' ? (
        <Card style={{ gap: spacing.md }}>
          <Text style={[typography.h3, { color: colors.text }]}>
            Recurrence
          </Text>
          <View style={styles.freqRow}>
            {FREQ_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                onPress={() => setFrequency(opt.value)}
                style={[
                  styles.chip,
                  {
                    backgroundColor:
                      frequency === opt.value
                        ? colors.primaryLight
                        : colors.surfaceElevated,
                    borderColor:
                      frequency === opt.value ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color:
                      frequency === opt.value ? colors.primary : colors.text,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>
          {frequency !== 'NONE' ? (
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <TextInput
                placeholder="Interval (e.g. 1)"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={intervalValue}
                onChangeText={setIntervalValue}
                style={[inputStyle, { flex: 1 }]}
              />
              <TextInput
                placeholder="Occurrences (e.g. 10)"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={maxOccurrences}
                onChangeText={setMaxOccurrences}
                style={[inputStyle, { flex: 1 }]}
              />
            </View>
          ) : null}
        </Card>
      ) : null}

      {existing?.recurringRuleId ? (
        <Card style={{ gap: spacing.sm }}>
          <Text style={[typography.h3, { color: colors.text }]}>
            Apply Changes To
          </Text>
          <View style={styles.modeRow}>
            {(
              [
                { label: 'This Only', value: 'SINGLE' },
                { label: 'This & Future', value: 'FUTURE' },
                { label: 'All Series', value: 'ALL' },
              ] as { label: string; value: RecurrenceEditScope }[]
            ).map((opt) => (
              <Button
                key={opt.value}
                title={opt.label}
                variant={editScope === opt.value ? 'primary' : 'outline'}
                onPress={() => setEditScope(opt.value)}
                style={{ flex: 1 }}
              />
            ))}
          </View>
        </Card>
      ) : null}

      <Button title={existing ? 'Save Changes' : 'Create Event'} onPress={() => void handleSave()} />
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
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  freqRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
  },
});
