import React from 'react';
import { Text, View } from 'react-native';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ProgressBar } from '@/components/ProgressBar';
import { ScreenContainer } from '@/components/ScreenContainer';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

export default function DashboardScreen() {
  const { colors } = useTheme();

  return (
    <ScreenContainer>
      <View style={{ gap: spacing.xs }}>
        <Text style={[typography.label, { color: colors.primary }]}>
          Attendance Tracker
        </Text>
        <Text style={[typography.h1, { color: colors.text }]}>Dashboard</Text>
      </View>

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
            Overall Attendance
          </Text>
          <Badge label="No Data Yet" variant="neutral" />
        </View>
        <ProgressBar progress={0} />
        <Text
          style={[
            typography.caption,
            { color: colors.textSecondary, marginTop: spacing.sm },
          ]}
        >
          Set up your first course set in Phase 2 to start tracking attendance.
        </Text>
      </Card>

      <EmptyState
        icon="today-outline"
        title="No Classes Scheduled"
        description="Your today's schedule, upcoming quizzes, and exams will appear here."
      />
    </ScreenContainer>
  );
}
