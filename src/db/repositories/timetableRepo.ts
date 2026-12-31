import type { SQLiteDatabase } from 'expo-sqlite';
import type { TimetableRule } from '@/types/academic';
import { generateId } from '@/utils/date';

interface TimetableRow {
  id: string;
  course_set_id: string;
  subject_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  location: string | null;
  is_active: number;
  created_at: string;
}

function mapRow(row: TimetableRow): TimetableRule {
  return {
    id: row.id,
    courseSetId: row.course_set_id,
    subjectId: row.subject_id,
    weekday: row.weekday,
    startTime: row.start_time,
    endTime: row.end_time,
    location: row.location,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
  };
}

export async function getTimetableByCourseSet(
  db: SQLiteDatabase,
  courseSetId: string
): Promise<TimetableRule[]> {
  const rows = await db.getAllAsync<TimetableRow>(
    'SELECT * FROM TimetableRules WHERE course_set_id = ? AND is_active = 1 ORDER BY weekday ASC, start_time ASC',
    courseSetId
  );
  return rows.map(mapRow);
}

export async function createTimetableRule(
  db: SQLiteDatabase,
  input: {
    courseSetId: string;
    subjectId: string;
    weekday: number;
    startTime: string;
    endTime: string;
    location?: string;
  }
): Promise<TimetableRule> {
  const now = new Date().toISOString();
  const id = generateId('tt');

  await db.runAsync(
    `INSERT INTO TimetableRules (id, course_set_id, subject_id, weekday, start_time, end_time, location, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    id,
    input.courseSetId,
    input.subjectId,
    input.weekday,
    input.startTime.trim(),
    input.endTime.trim(),
    input.location?.trim() || null,
    now
  );

  return {
    id,
    courseSetId: input.courseSetId,
    subjectId: input.subjectId,
    weekday: input.weekday,
    startTime: input.startTime.trim(),
    endTime: input.endTime.trim(),
    location: input.location?.trim() || null,
    isActive: true,
    createdAt: now,
  };
}

export async function deleteTimetableRule(
  db: SQLiteDatabase,
  ruleId: string
): Promise<void> {
  await db.runAsync('DELETE FROM TimetableRules WHERE id = ?', ruleId);
}
