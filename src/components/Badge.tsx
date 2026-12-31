import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { radius, spacing } from '@/theme/spacing';
import { useTheme } from '@/theme/useTheme';

export type BadgeVariant = 'primary' | 'success' | 'danger' | 'warning' | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
}

export function Badge({ label, variant = 'neutral', style }: BadgeProps) {
  const { colors } = useTheme();

  const palette: Record<BadgeVariant, { bg: string; text: string }> = {
    primary: { bg: colors.primaryLight, text: colors.primary },
    success: { bg: colors.successBg, text: colors.success },
    danger: { bg: colors.dangerBg, text: colors.danger },
    warning: { bg: colors.warningBg, text: colors.warning },
    neutral: { bg: colors.surfaceElevated, text: colors.textSecondary },
  };

  const { bg, text } = palette[variant];

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.text, { color: text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
