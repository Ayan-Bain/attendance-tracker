import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useAcademicStore } from '@/store/useAcademicStore';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

export default function AttendanceHistoryScreen() {
  const { colors } = useTheme();
  const { auditLogs, sessions, subjects } = useAcademicStore();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[typography.h2, { color: colors.text }]}>
          Attendance Audit Log
        </Text>
      </View>

      {auditLogs.length === 0 ? (
        <EmptyState
          icon="document-text-outline"
          title="No History Yet"
          description="Every attendance marking and manual override will be logged here."
        />
      ) : (
        auditLogs.map((log) => {
          const sess = sessions.find((s) => s.id === log.sessionId);
          const subj = sess
            ? subjects.find((s) => s.id === sess.subjectId)
            : undefined;

          return (
            <Card key={log.id} style={{ gap: spacing.xs }}>
              <View style={styles.rowBetween}>
                <Text style={[typography.bodyMedium, { color: colors.text }]}>
                  {subj?.name ?? 'Unknown'} ({subj?.code ?? ''})
                </Text>
                {log.isManualOverride ? (
                  <Badge label="Manual Override" variant="warning" />
                ) : null}
              </View>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {sess?.date ?? ''} · {log.previousStatus ?? 'UNMARKED'} →{' '}
                {log.newStatus}
              </Text>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                {new Date(log.modifiedAt).toLocaleString()}
              </Text>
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
