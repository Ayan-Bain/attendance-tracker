export type EventType = 'EXAM' | 'QUIZ';

export type RecurrenceFrequency = 'NONE' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';

export type RecurrenceEditScope = 'SINGLE' | 'FUTURE' | 'ALL';

export interface RecurringEventRule {
  id: string;
  courseSetId: string;
  subjectId: string;
  title: string;
  eventType: 'QUIZ';
  frequency: RecurrenceFrequency;
  intervalValue: number; // e.g. every N weeks/months/days
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationMinutes: number;
  location: string | null;
  description: string | null;
  endDate: string | null;
  maxOccurrences: number | null;
  createdAt: string;
}

export interface AcademicEvent {
  id: string;
  courseSetId: string;
  subjectId: string;
  recurringRuleId: string | null;
  eventType: EventType;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationMinutes: number;
  location: string | null;
  description: string | null;
  isException: boolean;
  createdAt: string;
  updatedAt: string;
}
