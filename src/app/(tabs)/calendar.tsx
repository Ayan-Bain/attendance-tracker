import React from 'react';
import { Text } from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/ScreenContainer';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

export default function CalendarScreen() {
  const { colors } = useTheme();

  return (
    <ScreenContainer>
      <Text style={[typography.h1, { color: colors.text }]}>
        Academic Calendar
      </Text>
      <EmptyState
        icon="calendar-outline"
        title="Calendar Ready"
        description="Full-year monthly calendar with Class Days, Holidays, Buffer Days, Exams, and Quizzes will be built in Phase 2."
      />
    </ScreenContainer>
  );
}
