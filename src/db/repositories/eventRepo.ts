import type { SQLiteDatabase } from 'expo-sqlite';
import { generateRecurrenceDates } from '@/services/recurrenceEngine';
import type {
  AcademicEvent,
  EventType,
  RecurrenceEditScope,
  RecurrenceFrequency,
} from '@/types/events';
import { generateId } from '@/utils/date';

interface EventRow {
  id: string;
  course_set_id: string;
  subject_id: string;
  recurring_rule_id: string | null;
  event_type: EventType;
  title: string;
  date: string;
  start_time: string;
  duration_minutes: number;
  location: string | null;
  description: string | null;
  is_exception: number;
  created_at: string;
  updated_at: string;
}

function mapRow(row: EventRow): AcademicEvent {
  return {
    id: row.id,
    courseSetId: row.course_set_id,
    subjectId: row.subject_id,
    recurringRuleId: row.recurring_rule_id,
    eventType: row.event_type,
    title: row.title,
    date: row.date,
    startTime: row.start_time,
    durationMinutes: row.duration_minutes,
    location: row.location,
    description: row.description,
    isException: row.is_exception === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getEventsByCourseSet(
  db: SQLiteDatabase,
  courseSetId: string
): Promise<AcademicEvent[]> {
  const rows = await db.getAllAsync<EventRow>(
    'SELECT * FROM AcademicEvents WHERE course_set_id = ? ORDER BY date ASC, start_time ASC',
    courseSetId
  );
  return rows.map(mapRow);
}

export interface CreateEventInput {
  courseSetId: string;
  subjectId: string;
  eventType: EventType;
  title: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  location?: string | null;
  description?: string | null;
  frequency?: RecurrenceFrequency;
  intervalValue?: number;
  endDate?: string | null;
  maxOccurrences?: number | null;
}

export async function createEvent(
  db: SQLiteDatabase,
  input: CreateEventInput
): Promise<void> {
  const now = new Date().toISOString();
  const freq = input.eventType === 'QUIZ' ? (input.frequency ?? 'NONE') : 'NONE';

  if (freq === 'NONE') {
    const id = generateId('evt');
    await db.runAsync(
      `INSERT INTO AcademicEvents (
        id, course_set_id, subject_id, recurring_rule_id, event_type,
        title, date, start_time, duration_minutes, location, description,
        is_exception, created_at, updated_at
      ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      id,
      input.courseSetId,
      input.subjectId,
      input.eventType,
      input.title.trim(),
      input.date,
      input.startTime.trim(),
      input.durationMinutes,
      input.location?.trim() || null,
      input.description?.trim() || null,
      now,
      now
    );
    return;
  }

  const ruleId = generateId('rrule');
  const dates = generateRecurrenceDates({
    frequency: freq,
    intervalValue: input.intervalValue ?? 1,
    startDate: input.date,
    endDate: input.endDate,
    maxOccurrences: input.maxOccurrences,
  });

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO RecurringEventRules (
        id, course_set_id, subject_id, title, event_type, frequency,
        interval_value, start_date, start_time, duration_minutes,
        location, description, end_date, max_occurrences, created_at
      ) VALUES (?, ?, ?, ?, 'QUIZ', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ruleId,
      input.courseSetId,
      input.subjectId,
      input.title.trim(),
      freq,
      input.intervalValue ?? 1,
      input.date,
      input.startTime.trim(),
      input.durationMinutes,
      input.location?.trim() || null,
      input.description?.trim() || null,
      input.endDate ?? null,
      input.maxOccurrences ?? null,
      now
    );

    for (const d of dates) {
      const evtId = generateId('evt');
      await db.runAsync(
        `INSERT INTO AcademicEvents (
          id, course_set_id, subject_id, recurring_rule_id, event_type,
          title, date, start_time, duration_minutes, location, description,
          is_exception, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'QUIZ', ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        evtId,
        input.courseSetId,
        input.subjectId,
        ruleId,
        input.title.trim(),
        d,
        input.startTime.trim(),
        input.durationMinutes,
        input.location?.trim() || null,
        input.description?.trim() || null,
        now,
        now
      );
    }
  });
}

export async function updateEvent(
  db: SQLiteDatabase,
  event: AcademicEvent,
  updates: {
    subjectId: string;
    title: string;
    date: string;
    startTime: string;
    durationMinutes: number;
    location?: string | null;
    description?: string | null;
  },
  scope: RecurrenceEditScope = 'SINGLE'
): Promise<void> {
  const now = new Date().toISOString();

  if (!event.recurringRuleId || scope === 'SINGLE') {
    await db.runAsync(
      `UPDATE AcademicEvents
       SET subject_id = ?, title = ?, date = ?, start_time = ?,
           duration_minutes = ?, location = ?, description = ?,
           is_exception = ?, updated_at = ?
       WHERE id = ?`,
      updates.subjectId,
      updates.title.trim(),
      updates.date,
      updates.startTime.trim(),
      updates.durationMinutes,
      updates.location?.trim() || null,
      updates.description?.trim() || null,
      event.recurringRuleId ? 1 : 0,
      now,
      event.id
    );
    return;
  }

  if (scope === 'FUTURE') {
    await db.runAsync(
      `UPDATE AcademicEvents
       SET subject_id = ?, title = ?, start_time = ?,
           duration_minutes = ?, location = ?, description = ?, updated_at = ?
       WHERE recurring_rule_id = ? AND date >= ?`,
      updates.subjectId,
      updates.title.trim(),
      updates.startTime.trim(),
      updates.durationMinutes,
      updates.location?.trim() || null,
      updates.description?.trim() || null,
      now,
      event.recurringRuleId,
      event.date
    );
    return;
  }

  await db.runAsync(
    `UPDATE AcademicEvents
     SET subject_id = ?, title = ?, start_time = ?,
         duration_minutes = ?, location = ?, description = ?, updated_at = ?
     WHERE recurring_rule_id = ?`,
    updates.subjectId,
    updates.title.trim(),
    updates.startTime.trim(),
    updates.durationMinutes,
    updates.location?.trim() || null,
    updates.description?.trim() || null,
    now,
    event.recurringRuleId
  );
}

export async function deleteEvent(
  db: SQLiteDatabase,
  event: AcademicEvent,
  scope: RecurrenceEditScope = 'SINGLE'
): Promise<void> {
  if (!event.recurringRuleId || scope === 'SINGLE') {
    await db.runAsync('DELETE FROM AcademicEvents WHERE id = ?', event.id);
    return;
  }
  if (scope === 'FUTURE') {
    await db.runAsync(
      'DELETE FROM AcademicEvents WHERE recurring_rule_id = ? AND date >= ?',
      event.recurringRuleId,
      event.date
    );
    return;
  }
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'DELETE FROM AcademicEvents WHERE recurring_rule_id = ?',
      event.recurringRuleId
    );
    await db.runAsync(
      'DELETE FROM RecurringEventRules WHERE id = ?',
      event.recurringRuleId
    );
  });
}
