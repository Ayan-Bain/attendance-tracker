import type { SQLiteDatabase } from 'expo-sqlite';
import { LATEST_SCHEMA_VERSION } from '@/db/schema';
import { generateId } from '@/utils/date';

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  courseSets: unknown[];
  subjects: unknown[];
  timetableRules: unknown[];
  academicDays: unknown[];
  classSessions: unknown[];
  attendanceRecords: unknown[];
  attendanceAuditLogs: unknown[];
  recurringEventRules: unknown[];
  academicEvents: unknown[];
}

export async function exportLocalBackup(db: SQLiteDatabase): Promise<BackupPayload> {
  const [
    courseSets,
    subjects,
    timetableRules,
    academicDays,
    classSessions,
    attendanceRecords,
    attendanceAuditLogs,
    recurringEventRules,
    academicEvents,
  ] = await Promise.all([
    db.getAllAsync('SELECT * FROM CourseSets'),
    db.getAllAsync('SELECT * FROM Subjects'),
    db.getAllAsync('SELECT * FROM TimetableRules'),
    db.getAllAsync('SELECT * FROM AcademicDays'),
    db.getAllAsync('SELECT * FROM ClassSessions'),
    db.getAllAsync('SELECT * FROM AttendanceRecords'),
    db.getAllAsync('SELECT * FROM AttendanceAuditLogs'),
    db.getAllAsync('SELECT * FROM RecurringEventRules'),
    db.getAllAsync('SELECT * FROM AcademicEvents'),
  ]);

  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO BackupMetadata (id, backup_type, schema_version, created_at, location)
     VALUES (?, 'LOCAL', ?, ?, ?)`,
    generateId('bkp'),
    LATEST_SCHEMA_VERSION,
    now,
    'local-json'
  );

  return {
    schemaVersion: LATEST_SCHEMA_VERSION,
    exportedAt: now,
    courseSets,
    subjects,
    timetableRules,
    academicDays,
    classSessions,
    attendanceRecords,
    attendanceAuditLogs,
    recurringEventRules,
    academicEvents,
  };
}

/**
 * Cloud backup adapter interface.
 * Local functionality remains 100% independent of internet connectivity.
 */
export async function uploadCloudBackup(
  _payload: BackupPayload
): Promise<{ ok: boolean; message: string }> {
  return {
    ok: true,
    message: 'Cloud backup adapter ready (configure endpoint/auth to sync).',
  };
}
