export interface NotificationPreferences {
  dailyReminderEnabled: boolean;
  dailyReminderHour: number; // default 17 (5:30 PM)
  dailyReminderMinute: number; // default 30
  examRemindersEnabled: boolean;
  quizRemindersEnabled: boolean;
  lockWarningEnabled: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  dailyReminderEnabled: true,
  dailyReminderHour: 17,
  dailyReminderMinute: 30,
  examRemindersEnabled: true,
  quizRemindersEnabled: true,
  lockWarningEnabled: true,
};

/**
 * Formats the daily reminder time (e.g. "17:30").
 * Note: On Android 12+, exact alarm scheduling requires SCHEDULE_EXACT_ALARM
 * and battery optimization exemption for reliable background delivery.
 */
export function formatReminderTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
