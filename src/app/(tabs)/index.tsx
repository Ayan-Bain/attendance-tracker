import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { formatReadableDate, toISODate } from '@/utils/date';

export default function DashboardScreen() {
  const { colors } = useTheme();
  const {
    activeCourseSet,
    subjects,
    timetableRules,
    events,
    sessions,
    attendanceRecords,
    academicDays,
  } = useAcademicStore();

  const overall = calculateOverallStats(
    subjects.map((s) =>
      calculateSubjectStats(
        s,
        activeCourseSet,
        sessions,
        attendanceRecords,
        timetableRules,
        academicDays
      )
    )
  );

  const now = new Date();
  const todayIso = toISODate(now);
  const weekday = now.getDay();

  const in14Days = new Date(now.getTime());
  in14Days.setDate(in14Days.getDate() + 14);
  const in14Iso = toISODate(in14Days);

  const in21Days = new Date(now.getTime());
  in21Days.setDate(in21Days.getDate() + 21);
  const in21Iso = toISODate(in21Days);

  const todayClasses = timetableRules.filter((r) => r.weekday === weekday);
  const upcomingQuizzes = events.filter(
    (e) => e.eventType === 'QUIZ' && e.date >= todayIso && e.date <= in14Iso
  );
  const upcomingExams = events.filter(
    (e) => e.eventType === 'EXAM' && e.date >= todayIso && e.date <= in21Iso
  );

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.label, { color: colors.primary }]}>
            Attendance Tracker
          </Text>
          <Text style={[typography.h1, { color: colors.text }]}>Dashboard</Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {formatReadableDate(todayIso)}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/more')}
          style={{ padding: spacing.xs }}
          accessibilityLabel="Settings"
        >
          <Ionicons name="settings-outline" size={24} color={colors.text} />
        </Pressable>
      </View>

      <Card onPress={() => router.push('/(tabs)/attendance')}>
        <View style={styles.rowBetween}>
          <Text style={[typography.h3, { color: colors.text }]}>
            Overall Attendance
          </Text>
          <Badge
            label={
              overall.currentPct !== null
                ? `${overall.currentPct.toFixed(1)}%`
                : 'No Data'
            }
            variant={overall.currentPct !== null ? 'primary' : 'neutral'}
          />
        </View>
        <ProgressBar
          progress={overall.currentPct ?? 0}
          style={{ marginTop: spacing.sm }}
        />
        <Text
          style={[
            typography.caption,
            { color: colors.textSecondary, marginTop: spacing.sm },
          ]}
        >
          Tap to view subject-wise analytics &amp; semester projections.
        </Text>
      </Card>

      {activeCourseSet ? (
        <Button
          title="+ Event"
          variant="secondary"
          onPress={() => router.push('/event/form')}
        />
      ) : null}

      <View style={styles.rowBetween}>
        <Text style={[typography.h3, { color: colors.text }]}>
          Today&apos;s Schedule ({todayClasses.length})
        </Text>
        {activeCourseSet ? (
          <Button
            title="Mark Attendance"
            variant="secondary"
            onPress={() => router.push(`/attendance/mark?date=${todayIso}`)}
            style={styles.smallBtn}
          />
        ) : null}
      </View>
      {todayClasses.length === 0 ? (
        <EmptyState
          icon="today-outline"
          title="No Classes Today"
          description="No classes scheduled for this weekday."
        />
      ) : (
        todayClasses.map((rule) => {
          const subj = subjects.find((s) => s.id === rule.subjectId);
          return (
            <Card key={rule.id}>
              <Text style={[typography.bodyMedium, { color: colors.text }]}>
                {subj?.name ?? 'Unknown'} ({subj?.code ?? ''})
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {rule.startTime} - {rule.endTime}
                {rule.location ? ` · ${rule.location}` : ''}
              </Text>
            </Card>
          );
        })
      )}

      <Text style={[typography.h3, { color: colors.text }]}>
        Upcoming Quizzes (Next 14 Days)
      </Text>
      {upcomingQuizzes.length === 0 ? (
        <Card>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            No quizzes in the next 14 days.
          </Text>
        </Card>
      ) : (
        upcomingQuizzes.map((q) => {
          const subj = subjects.find((s) => s.id === q.subjectId);
          return (
            <Card key={q.id} onPress={() => router.push(`/event/${q.id}`)}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyMedium, { color: colors.text }]}>
                    {q.title}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textSecondary }]}
                  >
                    {subj?.code ?? ''} · {q.date} at {q.startTime}
                  </Text>
                </View>
                <Badge label="Quiz" variant="warning" />
              </View>
            </Card>
          );
        })
      )}

      <Text style={[typography.h3, { color: colors.text }]}>
        Upcoming Examinations (Next 21 Days)
      </Text>
      {upcomingExams.length === 0 ? (
        <Card>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            No examinations in the next 21 days.
          </Text>
        </Card>
      ) : (
        upcomingExams.map((ex) => {
          const subj = subjects.find((s) => s.id === ex.subjectId);
          return (
            <Card key={ex.id} onPress={() => router.push(`/event/${ex.id}`)}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodyMedium, { color: colors.text }]}>
                    {ex.title}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textSecondary }]}
                  >
                    {subj?.code ?? ''} · {ex.date} at {ex.startTime}
                    {ex.location ? ` · ${ex.location}` : ''}
                  </Text>
                </View>
                <Badge label="Exam" variant="primary" />
              </View>
            </Card>
          );
        })
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  smallBtn: {
    minHeight: 36,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
});
