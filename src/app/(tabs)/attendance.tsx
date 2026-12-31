import React from 'react';
import { Text } from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { ScreenContainer } from '@/components/ScreenContainer';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

export default function AttendanceScreen() {
  const { colors } = useTheme();

  return (
    <ScreenContainer>
      <Text style={[typography.h1, { color: colors.text }]}>Attendance</Text>
      <EmptyState
        icon="checkmark-circle-outline"
        title="Attendance Overview"
        description="Subject-wise attendance, projections, and daily marking will be built in Phases 4 & 5."
      />
    </ScreenContainer>
  );
}
