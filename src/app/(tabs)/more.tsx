import React from 'react';
import { Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ScreenContainer } from '@/components/ScreenContainer';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { type ThemeMode, useTheme } from '@/theme/useTheme';

const THEME_OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: 'System', value: 'system' },
  { label: 'Dark', value: 'dark' },
  { label: 'Light', value: 'light' },
];

export default function MoreScreen() {
  const { colors, mode, setMode } = useTheme();

  return (
    <ScreenContainer>
      <Text style={[typography.h1, { color: colors.text }]}>More</Text>

      <Card>
        <Text
          style={[
            typography.h3,
            { color: colors.text, marginBottom: spacing.sm },
          ]}
        >
          Appearance
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {THEME_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              title={opt.label}
              variant={mode === opt.value ? 'primary' : 'outline'}
              onPress={() => setMode(opt.value)}
              style={{ flex: 1 }}
            />
          ))}
        </View>
      </Card>
    </ScreenContainer>
  );
}
