import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ScreenContainer } from '@/components/ScreenContainer';
import {
  exportLocalBackup,
  uploadCloudBackup,
} from '@/services/backupService';
import {
  DEFAULT_NOTIFICATION_PREFS,
  formatReminderTime,
} from '@/services/notificationService';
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
  const db = useSQLiteContext();
  const [prefs, setPrefs] = useState(DEFAULT_NOTIFICATION_PREFS);

  const handleLocalBackup = async () => {
    const payload = await exportLocalBackup(db);
    Alert.alert(
      'Local Backup Created',
      `Schema v${payload.schemaVersion} · ${payload.courseSets.length} course sets, ${payload.classSessions.length} sessions exported.`
    );
  };

  const handleCloudBackup = async () => {
    const payload = await exportLocalBackup(db);
    const res = await uploadCloudBackup(payload);
    Alert.alert('Cloud Backup', res.message);
  };

  return (
    <ScreenContainer>
      <Text style={[typography.h1, { color: colors.text }]}>More</Text>

      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.h3, { color: colors.text }]}>Appearance</Text>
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

      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.h3, { color: colors.text }]}>
          Notifications
        </Text>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={[typography.bodyMedium, { color: colors.text }]}>
              Daily Attendance Reminder
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Scheduled at{' '}
              {formatReminderTime(
                prefs.dailyReminderHour,
                prefs.dailyReminderMinute
              )}
            </Text>
          </View>
          <Switch
            value={prefs.dailyReminderEnabled}
            onValueChange={(v) =>
              setPrefs((p) => ({ ...p, dailyReminderEnabled: v }))
            }
          />
        </View>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text style={[typography.bodyMedium, { color: colors.text }]}>
            Exam &amp; Quiz Reminders
          </Text>
          <Switch
            value={prefs.examRemindersEnabled}
            onValueChange={(v) =>
              setPrefs((p) => ({
                ...p,
                examRemindersEnabled: v,
                quizRemindersEnabled: v,
              }))
            }
          />
        </View>
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.h3, { color: colors.text }]}>
          Schedule Overrides
        </Text>
        <Button
          title="Day Status & Schedule Override"
          variant="outline"
          onPress={() => router.push('/day-override')}
        />
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <Text style={[typography.h3, { color: colors.text }]}>
          Data Management
        </Text>
        <Button
          title="Export Local Backup"
          variant="secondary"
          onPress={() => void handleLocalBackup()}
        />
        <Button
          title="Cloud Backup"
          variant="outline"
          onPress={() => void handleCloudBackup()}
        />
        <Button
          title="View Attendance Audit Log"
          variant="outline"
          onPress={() => router.push('/attendance/history')}
        />
      </Card>
    </ScreenContainer>
  );
}
