import React from 'react';
import { Text } from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/ScreenContainer';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

export default function CoursesScreen() {
  const { colors } = useTheme();

  return (
    <ScreenContainer>
      <Text style={[typography.h1, { color: colors.text }]}>Courses</Text>
      <EmptyState
        icon="book-outline"
        title="Course Sets & Semesters"
        description="Manage semesters, subjects, weekly timetables, and attendance requirements in Phase 2."
      />
    </ScreenContainer>
  );
}
