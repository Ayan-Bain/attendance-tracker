import type { SQLiteDatabase } from 'expo-sqlite';
import type { AcademicDay, DayStatus } from '@/types/academic';
import { generateId } from '@/utils/date';

interface AcademicDayRow {
  id: string;
  course_set_id: string;
  date: string;
  day_status: DayStatus;
  notes: string | null;
  updated_at: string;
}

function mapRow(row: AcademicDayRow): AcademicDay {
  return {
    id: row.id,
    courseSetId: row.course_set_id,
    date: row.date,
    dayStatus: row.day_status,
    notes: row.notes,
    updatedAt: row.updated_at,
  };
}

export async function getAcademicDaysByCourseSet(
  db: SQLiteDatabase,
  courseSetId: string
): Promise<AcademicDay[]> {
  const rows = await db.getAllAsync<AcademicDayRow>(
    'SELECT * FROM AcademicDays WHERE course_set_id = ? ORDER BY date ASC',
    courseSetId
  );
  return rows.map(mapRow);
}

export async function upsertAcademicDay(
  db: SQLiteDatabase,
  input: {
    courseSetId: string;
    date: string;
    dayStatus: DayStatus;
    notes?: string | null;
  }
): Promise<AcademicDay> {
  const now = new Date().toISOString();
  const existing = await db.getFirstAsync<AcademicDayRow>(
    'SELECT * FROM AcademicDays WHERE course_set_id = ? AND date = ?',
    input.courseSetId,
    input.date
  );

  if (existing) {
    const nextNotes =
      input.notes !== undefined ? input.notes : existing.notes;
    await db.runAsync(
      'UPDATE AcademicDays SET day_status = ?, notes = ?, updated_at = ? WHERE id = ?',
      input.dayStatus,
      nextNotes,
      now,
      existing.id
    );
    return {
      id: existing.id,
      courseSetId: input.courseSetId,
      date: input.date,
      dayStatus: input.dayStatus,
      notes: nextNotes,
      updatedAt: now,
    };
  }

  const id = generateId('day');
  await db.runAsync(
    `INSERT INTO AcademicDays (id, course_set_id, date, day_status, notes, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    id,
    input.courseSetId,
    input.date,
    input.dayStatus,
    input.notes ?? null,
    now
  );

  return {
    id,
    courseSetId: input.courseSetId,
    date: input.date,
    dayStatus: input.dayStatus,
    notes: input.notes ?? null,
    updatedAt: now,
  };
}
