import type { SQLiteDatabase } from 'expo-sqlite';
import type { Subject } from '@/types/academic';
import { generateId } from '@/utils/date';

interface SubjectRow {
  id: string;
  course_set_id: string;
  name: string;
  code: string;
  required_attendance_pct: number;
  color: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

function mapRow(row: SubjectRow): Subject {
  return {
    id: row.id,
    courseSetId: row.course_set_id,
    name: row.name,
    code: row.code,
    requiredAttendancePct: row.required_attendance_pct,
    color: row.color,
    endDate: row.end_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getSubjectsByCourseSet(
  db: SQLiteDatabase,
  courseSetId: string
): Promise<Subject[]> {
  const rows = await db.getAllAsync<SubjectRow>(
    'SELECT * FROM Subjects WHERE course_set_id = ? ORDER BY name ASC',
    courseSetId
  );
  return rows.map(mapRow);
}

export async function createSubject(
  db: SQLiteDatabase,
  input: {
    courseSetId: string;
    name: string;
    code: string;
    requiredAttendancePct: number;
    color?: string;
    endDate?: string | null;
  }
): Promise<Subject> {
  const now = new Date().toISOString();
  const id = generateId('subj');

  await db.runAsync(
    `INSERT INTO Subjects (id, course_set_id, name, code, required_attendance_pct, color, end_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.courseSetId,
    input.name.trim(),
    input.code.trim().toUpperCase(),
    input.requiredAttendancePct,
    input.color ?? '#8B5CF6',
    input.endDate ?? null,
    now,
    now
  );

  return {
    id,
    courseSetId: input.courseSetId,
    name: input.name.trim(),
    code: input.code.trim().toUpperCase(),
    requiredAttendancePct: input.requiredAttendancePct,
    color: input.color ?? '#8B5CF6',
    endDate: input.endDate ?? null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateSubject(
  db: SQLiteDatabase,
  subjectId: string,
  input: {
    name: string;
    code: string;
    requiredAttendancePct: number;
    endDate?: string | null;
  }
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE Subjects
     SET name = ?, code = ?, required_attendance_pct = ?, end_date = ?, updated_at = ?
     WHERE id = ?`,
    input.name.trim(),
    input.code.trim().toUpperCase(),
    input.requiredAttendancePct,
    input.endDate ?? null,
    now,
    subjectId
  );
}

export async function deleteSubject(
  db: SQLiteDatabase,
  subjectId: string
): Promise<void> {
  await db.runAsync('DELETE FROM Subjects WHERE id = ?', subjectId);
}
