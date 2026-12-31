import type { SQLiteDatabase } from 'expo-sqlite';
import type { TimetableRule } from '@/types/academic';
import type {
  AttendanceAuditLog,
  AttendanceRecord,
  AttendanceStatus,
  ClassSession,
} from '@/types/attendance';
import { generateId } from '@/utils/date';

interface SessionRow {
  id: string;
  course_set_id: string;
  subject_id: string;
  timetable_rule_id: string | null;
  date: string;
  start_time: string;
  end_time: string;
  location: string | null;
  is_cancelled: number;
  is_extra: number;
  created_at: string;
}

interface RecordRow {
  id: string;
  session_id: string;
  status: AttendanceStatus;
  marked_at: string;
  updated_at: string;
}

interface AuditRow {
  id: string;
  attendance_record_id: string;
  session_id: string;
  previous_status: AttendanceStatus | null;
  new_status: AttendanceStatus;
  is_manual_override: number;
  reason: string | null;
  modified_at: string;
}

function mapSession(row: SessionRow): ClassSession {
  return {
    id: row.id,
    courseSetId: row.course_set_id,
    subjectId: row.subject_id,
    timetableRuleId: row.timetable_rule_id,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    location: row.location,
    isCancelled: row.is_cancelled === 1,
    isExtra: row.is_extra === 1,
    createdAt: row.created_at,
  };
}

function mapRecord(row: RecordRow): AttendanceRecord {
  return {
    id: row.id,
    sessionId: row.session_id,
    status: row.status,
    markedAt: row.marked_at,
    updatedAt: row.updated_at,
  };
}

function mapAudit(row: AuditRow): AttendanceAuditLog {
  return {
    id: row.id,
    attendanceRecordId: row.attendance_record_id,
    sessionId: row.session_id,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    isManualOverride: row.is_manual_override === 1,
    reason: row.reason,
    modifiedAt: row.modified_at,
  };
}

export async function getSessionsByCourseSet(
  db: SQLiteDatabase,
  courseSetId: string
): Promise<ClassSession[]> {
  const rows = await db.getAllAsync<SessionRow>(
    'SELECT * FROM ClassSessions WHERE course_set_id = ? ORDER BY date DESC, start_time ASC',
    courseSetId
  );
  return rows.map(mapSession);
}

export async function getAttendanceRecordsByCourseSet(
  db: SQLiteDatabase,
  courseSetId: string
): Promise<AttendanceRecord[]> {
  const rows = await db.getAllAsync<RecordRow>(
    `SELECT ar.* FROM AttendanceRecords ar
     INNER JOIN ClassSessions cs ON cs.id = ar.session_id
     WHERE cs.course_set_id = ?`,
    courseSetId
  );
  return rows.map(mapRecord);
}

export async function getAuditLogsByCourseSet(
  db: SQLiteDatabase,
  courseSetId: string
): Promise<AttendanceAuditLog[]> {
  const rows = await db.getAllAsync<AuditRow>(
    `SELECT al.* FROM AttendanceAuditLogs al
     INNER JOIN ClassSessions cs ON cs.id = al.session_id
     WHERE cs.course_set_id = ?
     ORDER BY al.modified_at DESC`,
    courseSetId
  );
  return rows.map(mapAudit);
}

export async function ensureSessionsForDate(
  db: SQLiteDatabase,
  courseSetId: string,
  date: string,
  rulesForWeekday: TimetableRule[]
): Promise<void> {
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const rule of rulesForWeekday) {
      const id = generateId('sess');
      await db.runAsync(
        `INSERT OR IGNORE INTO ClassSessions (
          id, course_set_id, subject_id, timetable_rule_id, date,
          start_time, end_time, location, is_cancelled, is_extra, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)`,
        id,
        courseSetId,
        rule.subjectId,
        rule.id,
        date,
        rule.startTime,
        rule.endTime,
        rule.location,
        now
      );
    }
  });
}

export async function markAttendance(
  db: SQLiteDatabase,
  input: {
    sessionId: string;
    status: AttendanceStatus;
    isManualOverride: boolean;
    reason?: string | null;
  }
): Promise<void> {
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    const existing = await db.getFirstAsync<RecordRow>(
      'SELECT * FROM AttendanceRecords WHERE session_id = ?',
      input.sessionId
    );

    let recordId = existing?.id;
    const previousStatus = existing?.status ?? null;

    if (existing) {
      await db.runAsync(
        'UPDATE AttendanceRecords SET status = ?, updated_at = ? WHERE id = ?',
        input.status,
        now,
        existing.id
      );
    } else {
      recordId = generateId('att');
      await db.runAsync(
        `INSERT INTO AttendanceRecords (id, session_id, status, marked_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
        recordId,
        input.sessionId,
        input.status,
        now,
        now
      );
    }

    await db.runAsync(
      'UPDATE ClassSessions SET is_cancelled = ? WHERE id = ?',
      input.status === 'CANCELLED' ? 1 : 0,
      input.sessionId
    );

    const auditId = generateId('aud');
    await db.runAsync(
      `INSERT INTO AttendanceAuditLogs (
        id, attendance_record_id, session_id, previous_status, new_status,
        is_manual_override, reason, modified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      auditId,
      recordId!,
      input.sessionId,
      previousStatus,
      input.status,
      input.isManualOverride ? 1 : 0,
      input.reason ?? null,
      now
    );
  });
}
