import type { SQLiteDatabase } from 'expo-sqlite';
import type { CourseSet } from '@/types/academic';
import { generateId } from '@/utils/date';

interface CourseSetRow {
  id: string;
  name: string;
  academic_year: string;
  start_date: string;
  end_date: string;
  is_active: number;
  created_at: string;
  updated_at: string;
}

function mapRow(row: CourseSetRow): CourseSet {
  return {
    id: row.id,
    name: row.name,
    academicYear: row.academic_year,
    startDate: row.start_date,
    endDate: row.end_date,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getAllCourseSets(db: SQLiteDatabase): Promise<CourseSet[]> {
  const rows = await db.getAllAsync<CourseSetRow>(
    'SELECT * FROM CourseSets ORDER BY is_active DESC, start_date DESC'
  );
  return rows.map(mapRow);
}

export async function createCourseSet(
  db: SQLiteDatabase,
  input: {
    name: string;
    academicYear: string;
    startDate: string;
    endDate: string;
    setActive?: boolean;
  }
): Promise<CourseSet> {
  const now = new Date().toISOString();
  const id = generateId('cs');
  const isActive = input.setActive ? 1 : 0;

  await db.withTransactionAsync(async () => {
    if (isActive === 1) {
      await db.runAsync('UPDATE CourseSets SET is_active = 0');
    }
    await db.runAsync(
      `INSERT INTO CourseSets (id, name, academic_year, start_date, end_date, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.name.trim(),
      input.academicYear.trim(),
      input.startDate,
      input.endDate,
      isActive,
      now,
      now
    );
  });

  return {
    id,
    name: input.name.trim(),
    academicYear: input.academicYear.trim(),
    startDate: input.startDate,
    endDate: input.endDate,
    isActive: isActive === 1,
    createdAt: now,
    updatedAt: now,
  };
}

export async function setActiveCourseSet(
  db: SQLiteDatabase,
  courseSetId: string
): Promise<void> {
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE CourseSets SET is_active = 0');
    await db.runAsync(
      'UPDATE CourseSets SET is_active = 1, updated_at = ? WHERE id = ?',
      now,
      courseSetId
    );
  });
}

export async function updateCourseSetDuration(
  db: SQLiteDatabase,
  courseSetId: string,
  startDate: string,
  endDate: string
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    'UPDATE CourseSets SET start_date = ?, end_date = ?, updated_at = ? WHERE id = ?',
    startDate,
    endDate,
    now,
    courseSetId
  );
}
