import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ProgressBar } from '@/components/ProgressBar';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  calculateOverallStats,
  calculateSubjectStats,
} from '@/services/attendanceEngine';
import { useAcademicStore } from '@/store/useAcademicStore';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

export default function AttendanceScreen() {
  const { colors } = useTheme();
  const {
    activeCourseSet,
    subjects,
    sessions,
    attendanceRecords,
    timetableRules,
    academicDays,
  } = useAcademicStore();

  const subjectStats = subjects.map((subj) => ({
    subject: subj,
    stats: calculateSubjectStats(
      subj,
      activeCourseSet,
      sessions,
      attendanceRecords,
      timetableRules,
      academicDays
    ),
  }));

  const overall = calculateOverallStats(subjectStats.map((s) => s.stats));

  return (
    <ScreenContainer>
      <Text style={[typography.h1, { color: colors.text }]}>Attendance</Text>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button
          title="Mark Today"
          onPress={() => router.push('/attendance/mark')}
          style={{ flex: 1 }}
        />
        <Button
          title="Audit Log"
          variant="secondary"
          onPress={() => router.push('/attendance/history')}
          style={{ flex: 1 }}
        />
      </View>

      <Card style={{ gap: spacing.sm }}>
        <View style={styles.rowBetween}>
          <Text style={[typography.h3, { color: colors.text }]}>
            Overall Attendance
          </Text>
          <Text style={[typography.h2, { color: colors.primary }]}>
            {overall.currentPct !== null
              ? `${overall.currentPct.toFixed(1)}%`
              : '--'}
          </Text>
        </View>
        <ProgressBar progress={overall.currentPct ?? 0} />
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          Held: {overall.eligibleHeld} · Present: {overall.present} · Missed:{' '}
          {overall.absent}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          Projected Semester:{' '}
          {overall.projectedPct !== null
            ? `${overall.projectedPct.toFixed(1)}%`
            : '--'}
        </Text>
      </Card>

      <Text style={[typography.h3, { color: colors.text }]}>
        Subject-wise Attendance
      </Text>

      {subjectStats.length === 0 ? (
        <EmptyState
          icon="book-outline"
          title="No Subjects"
          description="Add subjects in the Courses tab to track attendance."
        />
      ) : (
        subjectStats.map(({ subject, stats }) => (
          <Card
            key={subject.id}
            onPress={() => router.push(`/attendance/subject/${subject.id}`)}
            style={{ gap: spacing.xs }}
          >
            <View style={styles.rowBetween}>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {subject.name} ({subject.code})
              </Text>
              <Badge
                label={
                  stats.currentPct !== null
                    ? `${stats.currentPct.toFixed(1)}%`
                    : '--'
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
            <ProgressBar
              progress={stats.currentPct ?? 0}
              color={stats.isBelowRequirement ? colors.danger : colors.success}
              height={6}
            />
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Min {subject.requiredAttendancePct}% · Can miss {stats.canMissMore}{' '}
              more
            </Text>
          </Card>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
