import type { RecurrenceFrequency } from '@/types/events';
import { parseISODate, toISODate } from '@/utils/date';

export interface RecurrenceConfig {
  frequency: RecurrenceFrequency;
  intervalValue: number;
  startDate: string; // YYYY-MM-DD
  endDate?: string | null;
  maxOccurrences?: number | null;
}

/**
 * Generates occurrence dates (YYYY-MM-DD) for a recurring quiz.
 * Keeps occurrences on their original dates even if they fall on a holiday or buffer day.
 * Deduplicates dates and caps at 100 occurrences if no endDate/maxOccurrences is set.
 */
export function generateRecurrenceDates(config: RecurrenceConfig): string[] {
  const { frequency, intervalValue, startDate, endDate, maxOccurrences } = config;
  if (frequency === 'NONE') {
    return [startDate];
  }

  const safeInterval = Math.max(1, intervalValue || 1);
  const limit = maxOccurrences && maxOccurrences > 0 ? maxOccurrences : 100;
  const results: string[] = [];
  const seen = new Set<string>();

  let current = parseISODate(startDate);
  const end = endDate ? parseISODate(endDate) : null;

  for (let i = 0; i < limit; i++) {
    if (end && current > end) break;

    const iso = toISODate(current);
    if (!seen.has(iso)) {
      seen.add(iso);
      results.push(iso);
    }

    const next = new Date(current.getTime());
    if (frequency === 'WEEKLY') {
      next.setDate(next.getDate() + 7 * safeInterval);
    } else if (frequency === 'MONTHLY') {
      next.setMonth(next.getMonth() + safeInterval);
    } else {
      // CUSTOM: intervalValue in days
      next.setDate(next.getDate() + safeInterval);
    }
    current = next;
  }

  return results;
}
