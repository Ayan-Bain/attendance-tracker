import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CustomAlertModal } from '@/components/CustomAlertModal';
import { DatePickerField } from '@/components/DatePickerField';
import { LoadingModal } from '@/components/LoadingModal';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useAcademicStore } from '@/store/useAcademicStore';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import type { DayStatus } from '@/types/academic';
import { toISODate, WEEKDAY_SHORT } from '@/utils/date';

export default function DayOverrideScreen() {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const {
    activeCourseSet,
    academicDays,
    dayWeekdayOverrides,
    setDayStatus,
    setDayWeekdayOverride,
  } = useAcademicStore();

  const [overrideDate, setOverrideDate] = useState(toISODate(new Date()));
  const [draftDayStatus, setDraftDayStatus] = useState<DayStatus>(
    academicDays[overrideDate]?.dayStatus ?? 'CLASS_DAY'
  );
  const [draftWeekday, setDraftWeekday] = useState<number | null>(
    dayWeekdayOverrides[overrideDate] ?? null
  );
  const [isSaving, setIsSaving] = useState(false);
  const [alertVisible, setAlertVisible] = useState(false);

  const handleOverrideDateChange = (newDate: string) => {
    setOverrideDate(newDate);
    setDraftDayStatus(academicDays[newDate]?.dayStatus ?? 'CLASS_DAY');
    setDraftWeekday(dayWeekdayOverrides[newDate] ?? null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await setDayStatus(db, overrideDate, draftDayStatus);
      await setDayWeekdayOverride(db, overrideDate, draftWeekday);
      setAlertVisible(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[typography.h2, { color: colors.text, flex: 1 }]}>
          Day Status &amp; Override
        </Text>
      </View>

      <Card style={{ gap: spacing.sm }}>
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
            <Button title="Save" onPress={() => void handleSave()} />
          </>
        )}
      </Card>
      <LoadingModal visible={isSaving} message="Saving override..." />
      <CustomAlertModal
        visible={alertVisible}
        title="Saved"
        message={`Updated schedule settings for ${overrideDate}.`}
        onDismiss={() => setAlertVisible(false)}
      />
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
});
