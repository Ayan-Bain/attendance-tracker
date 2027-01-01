import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Alert, ScrollView, Switch, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DatePickerField } from '@/components/DatePickerField';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useAcademicStore } from '@/store/useAcademicStore';
import type { DayStatus } from '@/types/academic';
import { toISODate, WEEKDAY_SHORT } from '@/utils/date';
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
  const {
    activeCourseSet,
    academicDays,
    dayWeekdayOverrides,
    setDayStatus,
    setDayWeekdayOverride,
  } = useAcademicStore();
  const [prefs, setPrefs] = useState(DEFAULT_NOTIFICATION_PREFS);
  const [overrideDate, setOverrideDate] = useState(toISODate(new Date()));
  const [draftDayStatus, setDraftDayStatus] = useState<DayStatus>(
    academicDays[overrideDate]?.dayStatus ?? 'CLASS_DAY'
  );
  const [draftWeekday, setDraftWeekday] = useState<number | null>(
    dayWeekdayOverrides[overrideDate] ?? null
  );

  const handleOverrideDateChange = (newDate: string) => {
    setOverrideDate(newDate);
    setDraftDayStatus(academicDays[newDate]?.dayStatus ?? 'CLASS_DAY');
    setDraftWeekday(dayWeekdayOverrides[newDate] ?? null);
  };

  const handleSaveDayOverride = async () => {
    await setDayStatus(db, overrideDate, draftDayStatus);
    await setDayWeekdayOverride(db, overrideDate, draftWeekday);
    Alert.alert('Saved', `Updated schedule settings for ${overrideDate}.`);
  };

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
          Day Status &amp; Schedule Override
        </Text>
        {!activeCourseSet ? (
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Create or activate a semester first to manage day overrides.
          </Text>
        ) : (
          <>
            <DatePickerField
              label="Select Date"
              value={overrideDate}
              onChange={(d) => handleOverrideDateChange(d ?? toISODate(new Date()))}
            />
            <Text style={[typography.label, { color: colors.textSecondary }]}>
              Day Status
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.xs }}>
              {(
                [
                  { label: 'Class Day', value: 'CLASS_DAY' },
                  { label: 'Holiday', value: 'HOLIDAY' },
                  { label: 'Buffer', value: 'BUFFER_DAY' },
                ] as { label: string; value: DayStatus }[]
              ).map((opt) => (
                <Button
                  key={opt.value}
                  title={opt.label}
                  variant={draftDayStatus === opt.value ? 'primary' : 'outline'}
                  onPress={() => setDraftDayStatus(opt.value)}
                  style={{ flex: 1 }}
                />
              ))}
            </View>
            <Text style={[typography.label, { color: colors.textSecondary }]}>
              Follow Weekday Timetable
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.xs }}
            >
              <Button
                title="Normal"
                variant={draftWeekday === null ? 'primary' : 'outline'}
                onPress={() => setDraftWeekday(null)}
              />
              {[1, 2, 3, 4, 5, 6].map((wd) => (
                <Button
                  key={wd}
                  title={`Working ${WEEKDAY_SHORT[wd]}`}
                  variant={draftWeekday === wd ? 'primary' : 'outline'}
                  onPress={() => setDraftWeekday(wd)}
                />
              ))}
            </ScrollView>
            <Button
              title="Save"
              onPress={() => void handleSaveDayOverride()}
            />
          </>
        )}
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
