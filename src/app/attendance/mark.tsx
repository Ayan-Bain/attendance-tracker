import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect } from 'react';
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
import {
  type AttendanceStatus,
  isAttendanceLocked,
} from '@/types/attendance';
import { formatReadableDate, toISODate } from '@/utils/date';

const STATUS_BUTTONS: {
  label: string;
  value: AttendanceStatus;
  variant: 'success' | 'danger' | 'warning' | 'neutral';
}[] = [
  { label: 'Present', value: 'PRESENT', variant: 'success' },
  { label: 'Absent', value: 'ABSENT', variant: 'danger' },
  { label: 'Leave', value: 'LEAVE', variant: 'warning' },
  { label: 'Cancelled', value: 'CANCELLED', variant: 'neutral' },
];

export default function MarkAttendanceScreen() {
  const { date: paramDate } = useLocalSearchParams<{ date?: string }>();
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const {
    sessions,
    attendanceRecords,
    subjects,
    ensureSessionsForDate,
    markSessionAttendance,
  } = useAcademicStore();

  const isoDate = paramDate ?? toISODate(new Date());
  const locked = isAttendanceLocked(isoDate);

  useEffect(() => {
    void ensureSessionsForDate(db, isoDate);
  }, [db, isoDate, ensureSessionsForDate]);

  const daySessions = sessions.filter((s) => s.date === isoDate);

  const handleMark = (sessionId: string, status: AttendanceStatus) => {
    if (locked) {
      Alert.alert(
        'Attendance Locked',
        'This class is more than 2 days old. Do you want to perform a manual override? This will be recorded in the audit log.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Override',
            style: 'destructive',
            onPress: () =>
              void markSessionAttendance(
                db,
                sessionId,
                status,
                true,
                'Manual override after 2-day lock'
              ),
          },
        ]
      );
      return;
    }
    void markSessionAttendance(db, sessionId, status, false);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.h2, { color: colors.text }]}>
            Mark Attendance
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {formatReadableDate(isoDate)}
          </Text>
        </View>
        {locked ? <Badge label="Locked" variant="warning" /> : null}
      </View>

      {daySessions.length === 0 ? (
        <EmptyState
          icon="checkmark-circle-outline"
          title="No Sessions"
          description="No class sessions scheduled for this date (or it is marked as a Holiday / Buffer Day)."
        />
      ) : (
        daySessions.map((sess) => {
          const subj = subjects.find((s) => s.id === sess.subjectId);
          const current = attendanceRecords[sess.id]?.status;
          const badgeInfo = STATUS_BUTTONS.find((b) => b.value === current);

          return (
            <Card key={sess.id} style={{ gap: spacing.sm }}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.h3, { color: colors.text }]}>
                    {subj?.name ?? 'Unknown'} ({subj?.code ?? ''})
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textSecondary }]}
                  >
                    {sess.startTime} - {sess.endTime}
                    {sess.location ? ` · ${sess.location}` : ''}
                  </Text>
                </View>
                <Badge
                  label={badgeInfo?.label ?? 'Pending'}
                  variant={badgeInfo?.variant ?? 'neutral'}
                />
              </View>

              <View style={styles.btnGrid}>
                {STATUS_BUTTONS.map((btn) => (
                  <Button
                    key={btn.value}
                    title={btn.label}
                    variant={current === btn.value ? 'primary' : 'outline'}
                    onPress={() => handleMark(sess.id, btn.value)}
                    style={styles.statusBtn}
                  />
                ))}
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
  btnGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  statusBtn: {
    flex: 1,
    minWidth: '46%',
    minHeight: 38,
    paddingVertical: spacing.xs,
  },
});
