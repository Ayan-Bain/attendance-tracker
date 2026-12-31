import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';
import { TIMETABLE_SLOTS } from '@/constants/timetableSlots';
import * as academicDayRepo from '@/db/repositories/academicDayRepo';
import * as attendanceRepo from '@/db/repositories/attendanceRepo';
import * as courseSetRepo from '@/db/repositories/courseSetRepo';
import * as eventRepo from '@/db/repositories/eventRepo';
import * as subjectRepo from '@/db/repositories/subjectRepo';
import * as timetableRepo from '@/db/repositories/timetableRepo';
import type {
  AcademicDay,
  CourseSet,
  DayStatus,
  Subject,
  TimetableRule,
} from '@/types/academic';
import type {
  AttendanceAuditLog,
  AttendanceRecord,
  AttendanceStatus,
  ClassSession,
} from '@/types/attendance';
import type { AcademicEvent, RecurrenceEditScope } from '@/types/events';
import { parseISODate } from '@/utils/date';

interface AcademicState {
  courseSets: CourseSet[];
  activeCourseSet: CourseSet | null;
  subjects: Subject[];
  timetableRules: TimetableRule[];
  academicDays: Record<string, AcademicDay>; // keyed by YYYY-MM-DD
  events: AcademicEvent[];
  sessions: ClassSession[];
  attendanceRecords: Record<string, AttendanceRecord>; // keyed by sessionId
  auditLogs: AttendanceAuditLog[];
  isLoading: boolean;
  loadAll: (db: SQLiteDatabase) => Promise<void>;
  addCourseSet: (
    db: SQLiteDatabase,
    input: {
      name: string;
      academicYear: string;
      startDate: string;
      endDate: string;
      setActive?: boolean;
    }
  ) => Promise<void>;
  switchCourseSet: (db: SQLiteDatabase, courseSetId: string) => Promise<void>;
  addSubject: (
    db: SQLiteDatabase,
    input: {
      name: string;
      code: string;
      requiredAttendancePct: number;
      color?: string;
      endDate?: string | null;
      slotName?: string;
      location?: string;
    }
  ) => Promise<void>;
  removeSubject: (db: SQLiteDatabase, subjectId: string) => Promise<void>;
  addTimetableRule: (
    db: SQLiteDatabase,
    input: {
      subjectId: string;
      weekday: number;
      startTime: string;
      endTime: string;
      location?: string;
    }
  ) => Promise<void>;
  removeTimetableRule: (db: SQLiteDatabase, ruleId: string) => Promise<void>;
  setDayStatus: (
    db: SQLiteDatabase,
    date: string,
    dayStatus: DayStatus,
    notes?: string | null
  ) => Promise<void>;
  addEvent: (
    db: SQLiteDatabase,
    input: Omit<eventRepo.CreateEventInput, 'courseSetId'>
  ) => Promise<void>;
  editEvent: (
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
    scope?: RecurrenceEditScope
  ) => Promise<void>;
  removeEvent: (
    db: SQLiteDatabase,
    event: AcademicEvent,
    scope?: RecurrenceEditScope
  ) => Promise<void>;
  ensureSessionsForDate: (db: SQLiteDatabase, date: string) => Promise<void>;
  markSessionAttendance: (
    db: SQLiteDatabase,
    sessionId: string,
    status: AttendanceStatus,
    isManualOverride: boolean,
    reason?: string | null
  ) => Promise<void>;
}

export const useAcademicStore = create<AcademicState>((set, get) => ({
  courseSets: [],
  activeCourseSet: null,
  subjects: [],
  timetableRules: [],
  academicDays: {},
  events: [],
  sessions: [],
  attendanceRecords: {},
  auditLogs: [],
  isLoading: false,

  loadAll: async (db) => {
    set({ isLoading: true });
    try {
      const courseSets = await courseSetRepo.getAllCourseSets(db);
      const activeCourseSet =
        courseSets.find((cs) => cs.isActive) ?? courseSets[0] ?? null;

      if (!activeCourseSet) {
        set({
          courseSets: [],
          activeCourseSet: null,
          subjects: [],
          timetableRules: [],
          academicDays: {},
          isLoading: false,
        });
        return;
      }

      const [subjects, timetableRules, daysList, events, sessions, records, auditLogs] =
        await Promise.all([
          subjectRepo.getSubjectsByCourseSet(db, activeCourseSet.id),
          timetableRepo.getTimetableByCourseSet(db, activeCourseSet.id),
          academicDayRepo.getAcademicDaysByCourseSet(db, activeCourseSet.id),
          eventRepo.getEventsByCourseSet(db, activeCourseSet.id),
          attendanceRepo.getSessionsByCourseSet(db, activeCourseSet.id),
          attendanceRepo.getAttendanceRecordsByCourseSet(db, activeCourseSet.id),
          attendanceRepo.getAuditLogsByCourseSet(db, activeCourseSet.id),
        ]);

      const academicDays: Record<string, AcademicDay> = {};
      for (const day of daysList) {
        academicDays[day.date] = day;
      }

      const attendanceRecords: Record<string, AttendanceRecord> = {};
      for (const rec of records) {
        attendanceRecords[rec.sessionId] = rec;
      }

      set({
        courseSets,
        activeCourseSet,
        subjects,
        timetableRules,
        academicDays,
        events,
        sessions,
        attendanceRecords,
        auditLogs,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  addCourseSet: async (db, input) => {
    await courseSetRepo.createCourseSet(db, {
      ...input,
      setActive: input.setActive ?? true,
    });
    await get().loadAll(db);
  },

  switchCourseSet: async (db, courseSetId) => {
    await courseSetRepo.setActiveCourseSet(db, courseSetId);
    await get().loadAll(db);
  },

  addSubject: async (db, input) => {
    const active = get().activeCourseSet;
    if (!active) return;
    const subject = await subjectRepo.createSubject(db, {
      courseSetId: active.id,
      name: input.name,
      code: input.code,
      requiredAttendancePct: input.requiredAttendancePct,
      color: input.color,
      endDate: input.endDate,
    });
    if (input.slotName && TIMETABLE_SLOTS[input.slotName]) {
      for (const session of TIMETABLE_SLOTS[input.slotName]) {
        await timetableRepo.createTimetableRule(db, {
          courseSetId: active.id,
          subjectId: subject.id,
          weekday: session.weekday,
          startTime: session.startTime,
          endTime: session.endTime,
          location: input.location,
        });
      }
    }
    await get().loadAll(db);
  },

  removeSubject: async (db, subjectId) => {
    await subjectRepo.deleteSubject(db, subjectId);
    await get().loadAll(db);
  },

  addTimetableRule: async (db, input) => {
    const active = get().activeCourseSet;
    if (!active) return;
    await timetableRepo.createTimetableRule(db, {
      courseSetId: active.id,
      ...input,
    });
    await get().loadAll(db);
  },

  removeTimetableRule: async (db, ruleId) => {
    await timetableRepo.deleteTimetableRule(db, ruleId);
    await get().loadAll(db);
  },

  setDayStatus: async (db, date, dayStatus, notes) => {
    const active = get().activeCourseSet;
    if (!active) return;
    const updated = await academicDayRepo.upsertAcademicDay(db, {
      courseSetId: active.id,
      date,
      dayStatus,
      notes,
    });
    set((state) => ({
      academicDays: {
        ...state.academicDays,
        [date]: updated,
      },
    }));
  },

  addEvent: async (db, input) => {
    const active = get().activeCourseSet;
    if (!active) return;
    await eventRepo.createEvent(db, {
      courseSetId: active.id,
      ...input,
    });
    await get().loadAll(db);
  },

  editEvent: async (db, event, updates, scope = 'SINGLE') => {
    await eventRepo.updateEvent(db, event, updates, scope);
    await get().loadAll(db);
  },

  removeEvent: async (db, event, scope = 'SINGLE') => {
    await eventRepo.deleteEvent(db, event, scope);
    await get().loadAll(db);
  },

  ensureSessionsForDate: async (db, date) => {
    const { activeCourseSet, timetableRules, academicDays } = get();
    if (!activeCourseSet) return;
    const dayStatus = academicDays[date]?.dayStatus ?? 'CLASS_DAY';
    if (dayStatus !== 'CLASS_DAY') return;
    const weekday = parseISODate(date).getDay();
    const rules = timetableRules.filter((r) => r.weekday === weekday);
    if (rules.length === 0) return;
    await attendanceRepo.ensureSessionsForDate(db, activeCourseSet.id, date, rules);
    await get().loadAll(db);
  },

  markSessionAttendance: async (
    db,
    sessionId,
    status,
    isManualOverride,
    reason
  ) => {
    await attendanceRepo.markAttendance(db, {
      sessionId,
      status,
      isManualOverride,
      reason,
    });
    await get().loadAll(db);
  },
}));
