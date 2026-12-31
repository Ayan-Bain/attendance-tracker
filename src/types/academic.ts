export type DayStatus = 'CLASS_DAY' | 'HOLIDAY' | 'BUFFER_DAY';

export interface CourseSet {
  id: string;
  name: string;
  academicYear: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  courseSetId: string;
  name: string;
  code: string;
  requiredAttendancePct: number;
  color: string | null;
  endDate: string | null; // Optional YYYY-MM-DD for half-semester courses
  createdAt: string;
  updatedAt: string;
}

export interface TimetableRule {
  id: string;
  courseSetId: string;
  subjectId: string;
  weekday: number; // 0 = Sunday .. 6 = Saturday
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  location: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AcademicDay {
  id: string;
  courseSetId: string;
  date: string; // YYYY-MM-DD
  dayStatus: DayStatus;
  notes: string | null;
  updatedAt: string;
}
