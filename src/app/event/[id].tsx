import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useAcademicStore } from '@/store/useAcademicStore';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import { formatReadableDate } from '@/utils/date';

export default function EventDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const { events, subjects, removeEvent } = useAcademicStore();

  const event = events.find((e) => e.id === id);
  const subject = event
    ? subjects.find((s) => s.id === event.subjectId)
    : undefined;

  if (!event) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="alert-circle-outline"
          title="Event Not Found"
          description="This event may have been deleted."
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  const handleDelete = () => {
    if (!event.recurringRuleId) {
      Alert.alert('Delete Event', `Delete "${event.title}"?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await removeEvent(db, event, 'SINGLE');
            router.back();
          },
        },
      ]);
      return;
    }

    Alert.alert('Delete Recurring Quiz', 'Which occurrences should be deleted?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Only This',
        onPress: async () => {
          await removeEvent(db, event, 'SINGLE');
          router.back();
        },
      },
      {
        text: 'This & Future',
        onPress: async () => {
          await removeEvent(db, event, 'FUTURE');
          router.back();
        },
      },
      {
        text: 'Entire Series',
        style: 'destructive',
        onPress: async () => {
          await removeEvent(db, event, 'ALL');
          router.back();
        },
      },
    ]);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[typography.h2, { color: colors.text, flex: 1 }]}>
          Event Details
        </Text>
        <Badge
          label={event.eventType === 'EXAM' ? 'Examination' : 'Quiz'}
          variant={event.eventType === 'EXAM' ? 'primary' : 'warning'}
        />
      </View>

      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.h1, { color: colors.text }]}>
          {event.title}
        </Text>
        <Text style={[typography.bodyMedium, { color: colors.primary }]}>
          {subject ? `${subject.name} (${subject.code})` : 'Unknown Subject'}
        </Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Date: {formatReadableDate(event.date)}
        </Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Time: {event.startTime} ({event.durationMinutes} min)
        </Text>
        {event.location ? (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Location: {event.location}
          </Text>
        ) : null}
        {event.description ? (
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {event.description}
          </Text>
        ) : null}
        {event.recurringRuleId ? (
          <Badge label="Recurring Series" variant="neutral" />
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button
          title="Edit"
          variant="secondary"
          onPress={() => router.push(`/event/form?id=${event.id}`)}
          style={{ flex: 1 }}
        />
        <Button
          title="Delete"
          variant="danger"
          onPress={handleDelete}
          style={{ flex: 1 }}
        />
      </View>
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
});
