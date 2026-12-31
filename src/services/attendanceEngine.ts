import type {
  AcademicDay,
  CourseSet,
  Subject,
  TimetableRule,
} from '@/types/academic';
import type { AttendanceRecord, ClassSession } from '@/types/attendance';
import { parseISODate, toISODate } from '@/utils/date';

export interface SubjectAttendanceStats {
  subjectId: string;
  present: number;
  absent: number;
  leave: number;
  cancelled: number;
  eligibleHeld: number;
  currentPct: number | null;
  remainingScheduled: number;
  totalExpectedEligible: number;
  projectedPct: number | null;
  canMissMore: number;
  isBelowRequirement: boolean;
}

export interface OverallAttendanceStats {
  present: number;
  absent: number;
  leave: number;
  cancelled: number;
  eligibleHeld: number;
  currentPct: number | null;
  projectedPct: number | null;
}

function countRemainingScheduledForSubject(
  subject: Subject,
  courseSet: CourseSet,
  timetableRules: TimetableRule[],
  academicDays: Record<string, AcademicDay>,
  todayIso: string
): number {
  const subjectRules = timetableRules.filter(
    (r) => r.subjectId === subject.id && r.isActive
  );
  if (subjectRules.length === 0) return 0;

  const start = parseISODate(
    todayIso > courseSet.startDate ? todayIso : courseSet.startDate
  );
  const effectiveEndIso =
    subject.endDate && subject.endDate < courseSet.endDate
      ? subject.endDate
      : courseSet.endDate;
  const end = parseISODate(effectiveEndIso);
  if (start > end) return 0;

  let count = 0;
  const cursor = new Date(start.getTime());
  // Walk day-by-day from tomorrow (or today if not yet held) to endDate
  cursor.setDate(cursor.getDate() + 1);
  while (cursor <= end) {
    const iso = toISODate(cursor);
    const dayStatus = academicDays[iso]?.dayStatus ?? 'CLASS_DAY';
    if (dayStatus === 'CLASS_DAY') {
      const wd = cursor.getDay();
      count += subjectRules.filter((r) => r.weekday === wd).length;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

export function calculateSubjectStats(
  subject: Subject,
  courseSet: CourseSet | null,
  sessions: ClassSession[],
  attendanceRecords: Record<string, AttendanceRecord>,
  timetableRules: TimetableRule[],
  academicDays: Record<string, AcademicDay>,
  todayIso: string = toISODate(new Date())
): SubjectAttendanceStats {
  const subjSessions = sessions.filter((s) => s.subjectId === subject.id);

  let present = 0;
  let absent = 0;
  let leave = 0;
  let cancelled = 0;

  for (const sess of subjSessions) {
    const status = attendanceRecords[sess.id]?.status;
    if (status === 'PRESENT') present++;
    else if (status === 'ABSENT') absent++;
    else if (status === 'LEAVE') leave++;
    else if (status === 'CANCELLED' || sess.isCancelled) cancelled++;
  }

  const eligibleHeld = present + absent;
  const currentPct =
    eligibleHeld > 0 ? (present / eligibleHeld) * 100 : null;

  const remainingScheduled = courseSet
    ? countRemainingScheduledForSubject(
        subject,
        courseSet,
        timetableRules,
        academicDays,
        todayIso
      )
    : 0;

  const totalExpectedEligible = eligibleHeld + remainingScheduled;
  const projectedPct =
    totalExpectedEligible > 0
      ? ((present + remainingScheduled) / totalExpectedEligible) * 100
      : null;

  // Max additional classes that can be missed without falling below requiredAttendancePct:
  // (present) / (eligibleHeld + x) >= req / 100  =>  x <= (100 * present / req) - eligibleHeld
  const req = subject.requiredAttendancePct;
  let canMissMore = 0;
  if (req > 0 && eligibleHeld > 0) {
    const maxTotal = Math.floor((100 * present) / req);
    canMissMore = Math.max(0, maxTotal - eligibleHeld);
  }

  const isBelowRequirement =
    currentPct !== null && currentPct < subject.requiredAttendancePct;

  return {
    subjectId: subject.id,
    present,
    absent,
    leave,
    cancelled,
    eligibleHeld,
    currentPct,
    remainingScheduled,
    totalExpectedEligible,
    projectedPct,
    canMissMore,
    isBelowRequirement,
  };
}

export function calculateOverallStats(
  subjectStats: SubjectAttendanceStats[]
): OverallAttendanceStats {
  let present = 0;
  let absent = 0;
  let leave = 0;
  let cancelled = 0;
  let remaining = 0;

  for (const st of subjectStats) {
    present += st.present;
    absent += st.absent;
    leave += st.leave;
    cancelled += st.cancelled;
    remaining += st.remainingScheduled;
  }

  const eligibleHeld = present + absent;
  const currentPct =
    eligibleHeld > 0 ? (present / eligibleHeld) * 100 : null;
  const totalExpected = eligibleHeld + remaining;
  const projectedPct =
    totalExpected > 0
      ? ((present + remaining) / totalExpected) * 100
      : null;

  return {
    present,
    absent,
    leave,
    cancelled,
    eligibleHeld,
    currentPct,
    projectedPct,
  };
}
