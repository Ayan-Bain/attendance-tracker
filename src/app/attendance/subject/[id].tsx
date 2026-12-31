import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ProgressBar } from '@/components/ProgressBar';
import { ScreenContainer } from '@/components/ScreenContainer';
import { calculateSubjectStats } from '@/services/attendanceEngine';
import { useAcademicStore } from '@/store/useAcademicStore';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

export default function SubjectAttendanceDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const {
    activeCourseSet,
    subjects,
    sessions,
    attendanceRecords,
    timetableRules,
    academicDays,
  } = useAcademicStore();

  const subject = subjects.find((s) => s.id === id);
  if (!subject) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="book-outline"
          title="Subject Not Found"
          actionLabel="Go Back"
          onAction={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  const stats = calculateSubjectStats(
    subject,
    activeCourseSet,
    sessions,
    attendanceRecords,
    timetableRules,
    academicDays
  );

  const subjSessions = sessions.filter((s) => s.subjectId === subject.id);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.h2, { color: colors.text }]}>
            {subject.name}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {subject.code} · Min {subject.requiredAttendancePct}%
          </Text>
        </View>
        <Badge
          label={
            stats.currentPct === null
              ? 'No Data'
              : stats.isBelowRequirement
              ? 'Below Min'
              : 'On Track'
          }
          variant={
            stats.currentPct === null
              ? 'neutral'
              : stats.isBelowRequirement
              ? 'danger'
              : 'success'
          }
        />
      </View>

      <Card style={{ gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.h3, { color: colors.text }]}>
            Current Attendance
          </Text>
          <Text style={[typography.h2, { color: colors.primary }]}>
            {stats.currentPct !== null ? `${stats.currentPct.toFixed(1)}%` : '--'}
          </Text>
        </View>
        <ProgressBar
          progress={stats.currentPct ?? 0}
          color={stats.isBelowRequirement ? colors.danger : colors.success}
        />
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          Projected Semester:{' '}
          {stats.projectedPct !== null
            ? `${stats.projectedPct.toFixed(1)}%`
            : '--'}{' '}
          ({stats.remainingScheduled} remaining classes)
        </Text>
        <Text style={[typography.bodyMedium, { color: colors.text }]}>
          Can miss {stats.canMissMore} more{' '}
          {stats.canMissMore === 1 ? 'class' : 'classes'} without falling below{' '}
          {subject.requiredAttendancePct}%.
        </Text>
      </Card>

      <Card style={{ gap: spacing.xs }}>
        <Text style={[typography.h3, { color: colors.text }]}>Breakdown</Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Eligible Classes Held: {stats.eligibleHeld}
        </Text>
        <Text style={[typography.body, { color: colors.success }]}>
          Present: {stats.present}
        </Text>
        <Text style={[typography.body, { color: colors.danger }]}>
          Absent: {stats.absent}
        </Text>
        <Text style={[typography.body, { color: colors.warning }]}>
          Leave (excluded): {stats.leave}
        </Text>
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Cancelled (excluded): {stats.cancelled}
        </Text>
      </Card>

      <Text style={[typography.h3, { color: colors.text }]}>
        Session History ({subjSessions.length})
      </Text>
      {subjSessions.length === 0 ? (
        <Card>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            No sessions recorded for this subject yet.
          </Text>
        </Card>
      ) : (
        subjSessions.map((sess) => {
          const status = attendanceRecords[sess.id]?.status ?? 'UNMARKED';
          return (
            <Card key={sess.id}>
              <View style={styles.rowBetween}>
                <Text style={[typography.bodyMedium, { color: colors.text }]}>
                  {sess.date} · {sess.startTime}
                </Text>
                <Badge
                  label={status}
                  variant={
                    status === 'PRESENT'
                      ? 'success'
                      : status === 'ABSENT'
                      ? 'danger'
                      : status === 'LEAVE'
                      ? 'warning'
                      : 'neutral'
                  }
                />
              </View>
            </Card>
          );
        })
      )}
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
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
