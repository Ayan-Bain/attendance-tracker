import type { SlotSession } from '@/constants/timetableSlots';
import type {
  AcademicDay,
  CourseSet,
  Subject,
  TimetableRule,
} from '@/types/academic';
import { parseISODate } from '@/utils/date';

export interface ScheduleLookupInput {
  date: string;
  activeCourseSet: CourseSet | null;
  academicDays: Record<string, AcademicDay>;
  dayWeekdayOverrides: Record<string, number>;
  timetableRules: TimetableRule[];
  subjects: Subject[];
}

/**
 * Single source of truth for which timetable rules are scheduled on a given date.
 * Returns [] if the date is outside the active semester or not a CLASS_DAY.
 */
export function getScheduledRulesForDate({
  date,
  activeCourseSet,
  academicDays,
  dayWeekdayOverrides,
  timetableRules,
  subjects,
}: ScheduleLookupInput): TimetableRule[] {
  if (!activeCourseSet || !date) return [];
  if (date < activeCourseSet.startDate || date > activeCourseSet.endDate) {
    return [];
  }

  const dayStatus = academicDays[date]?.dayStatus ?? 'CLASS_DAY';
  if (dayStatus !== 'CLASS_DAY') return [];

  const effectiveWeekday =
    dayWeekdayOverrides[date] ?? parseISODate(date).getDay();

  return timetableRules
    .filter((rule) => {
      if (rule.weekday !== effectiveWeekday) return false;
      const subj = subjects.find((s) => s.id === rule.subjectId);
      if (subj?.endDate && date > subj.endDate) return false;
      return true;
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/**
 * Returns the slot names (e.g. ['A']) that a subject's timetable rules match.
 */
export function getSubjectSlotNames(
  subjectId: string,
  timetableRules: TimetableRule[],
  slotDefinitions: Record<string, SlotSession[]>
): string[] {
  const subjRules = timetableRules.filter((r) => r.subjectId === subjectId);
  if (subjRules.length === 0) return [];

  const matched: string[] = [];
  for (const [slotName, sessions] of Object.entries(slotDefinitions)) {
    if (sessions.length === 0) continue;
    const allMatch = sessions.every((s) =>
      subjRules.some(
        (r) =>
          r.weekday === s.weekday &&
          r.startTime === s.startTime &&
          r.endTime === s.endTime
      )
    );
    if (allMatch) {
      matched.push(slotName);
    }
  }
  return matched;
}
