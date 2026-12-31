import { parseISODate, toISODate } from '@/utils/date';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LEAVE' | 'CANCELLED';

export interface ClassSession {
  id: string;
  courseSetId: string;
  subjectId: string;
  timetableRuleId: string | null;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  location: string | null;
  isCancelled: boolean;
  isExtra: boolean;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  status: AttendanceStatus;
  markedAt: string;
  updatedAt: string;
}

export interface AttendanceAuditLog {
  id: string;
  attendanceRecordId: string;
  sessionId: string;
  previousStatus: AttendanceStatus | null;
  newStatus: AttendanceStatus;
  isManualOverride: boolean;
  reason: string | null;
  modifiedAt: string;
}

/**
 * Attendance can be edited until 2 days after its class date.
 * After that, it becomes locked and requires a manual override.
 */
export function isAttendanceLocked(classDateIso: string, todayIso?: string): boolean {
  const today = todayIso ? parseISODate(todayIso) : parseISODate(toISODate(new Date()));
  const classDate = parseISODate(classDateIso);
  const diffMs = today.getTime() - classDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays > 2;
}
