import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';
import { TIMETABLE_SLOTS, type SlotSession } from '@/constants/timetableSlots';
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
import { getScheduledRulesForDate } from '@/utils/schedule';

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
  slotDefinitions: Record<string, SlotSession[]>;
  dayWeekdayOverrides: Record<string, number>; // keyed by YYYY-MM-DD -> 0..6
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
  updateCourseSetDuration: (
    db: SQLiteDatabase,
    courseSetId: string,
    startDate: string,
    endDate: string
  ) => Promise<void>;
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
  updateSubject: (
    db: SQLiteDatabase,
    subjectId: string,
    input: {
      name: string;
      code: string;
      requiredAttendancePct: number;
      endDate?: string | null;
      slotName?: string;
    }
  ) => Promise<void>;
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
  updateSlotSessions: (
    db: SQLiteDatabase,
    slotName: string,
    sessions: SlotSession[]
  ) => Promise<void>;
  resetSlotsToDefault: (db: SQLiteDatabase) => Promise<void>;
  setDayStatus: (
    db: SQLiteDatabase,
    date: string,
    dayStatus: DayStatus,
    notes?: string | null
  ) => Promise<void>;
  setDayWeekdayOverride: (
    db: SQLiteDatabase,
    date: string,
    weekday: number | null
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
  slotDefinitions: TIMETABLE_SLOTS,
  dayWeekdayOverrides: {},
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

      const [subjects, timetableRules, daysList, events, sessions, records, auditLogs, customSlotsRow, dayOverridesRow] =
        await Promise.all([
          subjectRepo.getSubjectsByCourseSet(db, activeCourseSet.id),
          timetableRepo.getTimetableByCourseSet(db, activeCourseSet.id),
          academicDayRepo.getAcademicDaysByCourseSet(db, activeCourseSet.id),
          eventRepo.getEventsByCourseSet(db, activeCourseSet.id),
          attendanceRepo.getSessionsByCourseSet(db, activeCourseSet.id),
          attendanceRepo.getAttendanceRecordsByCourseSet(db, activeCourseSet.id),
          attendanceRepo.getAuditLogsByCourseSet(db, activeCourseSet.id),
          db.getFirstAsync<{ value: string }>(
            'SELECT value FROM UserSettings WHERE key = ?',
            'custom_timetable_slots'
          ),
          db.getFirstAsync<{ value: string }>(
            'SELECT value FROM UserSettings WHERE key = ?',
            'day_weekday_overrides'
          ),
        ]);

      let slotDefinitions = TIMETABLE_SLOTS;
      if (customSlotsRow?.value) {
        try {
          slotDefinitions = { ...TIMETABLE_SLOTS, ...JSON.parse(customSlotsRow.value) };
        } catch {
          slotDefinitions = TIMETABLE_SLOTS;
        }
      }

      let dayWeekdayOverrides: Record<string, number> = {};
      if (dayOverridesRow?.value) {
        try {
          dayWeekdayOverrides = JSON.parse(dayOverridesRow.value);
        } catch {
          dayWeekdayOverrides = {};
        }
      }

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
        slotDefinitions,
        dayWeekdayOverrides,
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

  updateCourseSetDuration: async (db, courseSetId, startDate, endDate) => {
    await courseSetRepo.updateCourseSetDuration(db, courseSetId, startDate, endDate);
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
    const slots = get().slotDefinitions;
    if (input.slotName && slots[input.slotName]) {
      for (const session of slots[input.slotName]) {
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

  updateSubject: async (db, subjectId, input) => {
    const active = get().activeCourseSet;
    await subjectRepo.updateSubject(db, subjectId, {
      name: input.name,
      code: input.code,
      requiredAttendancePct: input.requiredAttendancePct,
      endDate: input.endDate,
    });
    if (active && input.slotName !== undefined) {
      const existingRules = get().timetableRules.filter(
        (r) => r.subjectId === subjectId
      );
      for (const r of existingRules) {
        await timetableRepo.deleteTimetableRule(db, r.id);
      }
      const slots = get().slotDefinitions;
      if (input.slotName && slots[input.slotName]) {
        for (const session of slots[input.slotName]) {
          await timetableRepo.createTimetableRule(db, {
            courseSetId: active.id,
            subjectId,
            weekday: session.weekday,
            startTime: session.startTime,
            endTime: session.endTime,
          });
        }
      }
    }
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

  updateSlotSessions: async (db, slotName, sessions) => {
    const oldSessions = get().slotDefinitions[slotName] ?? [];
    const updated = {
      ...get().slotDefinitions,
      [slotName]: sessions,
    };
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO UserSettings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      'custom_timetable_slots',
      JSON.stringify(updated),
      now
    );

    const active = get().activeCourseSet;
    if (active && oldSessions.length > 0) {
      const currentRules = get().timetableRules;
      const matchingRules = currentRules.filter((r) =>
        oldSessions.some(
          (s) =>
            s.weekday === r.weekday &&
            s.startTime === r.startTime &&
            s.endTime === r.endTime
        )
      );
      if (matchingRules.length > 0) {
        const subjectLocations = new Map<string, string | null>();
        for (const r of matchingRules) {
          if (!subjectLocations.has(r.subjectId)) {
            subjectLocations.set(r.subjectId, r.location);
          }
          await timetableRepo.deleteTimetableRule(db, r.id);
        }
        for (const [subjectId, location] of subjectLocations.entries()) {
          for (const s of sessions) {
            await timetableRepo.createTimetableRule(db, {
              courseSetId: active.id,
              subjectId,
              weekday: s.weekday,
              startTime: s.startTime,
              endTime: s.endTime,
              location: location ?? undefined,
            });
          }
        }
        await get().loadAll(db);
        return;
      }
    }

    set({ slotDefinitions: updated });
  },

  resetSlotsToDefault: async (db) => {
    const currentSlots = get().slotDefinitions;
    await db.runAsync('DELETE FROM UserSettings WHERE key = ?', 'custom_timetable_slots');

    const active = get().activeCourseSet;
    if (active) {
      const currentRules = get().timetableRules;
      let changed = false;
      for (const [slotName, oldSessions] of Object.entries(currentSlots)) {
        const defaultSessions = TIMETABLE_SLOTS[slotName] ?? [];
        const matchingRules = currentRules.filter((r) =>
          oldSessions.some(
            (s) =>
              s.weekday === r.weekday &&
              s.startTime === r.startTime &&
              s.endTime === r.endTime
          )
        );
        if (matchingRules.length > 0) {
          changed = true;
          const subjectLocations = new Map<string, string | null>();
          for (const r of matchingRules) {
            if (!subjectLocations.has(r.subjectId)) {
              subjectLocations.set(r.subjectId, r.location);
            }
            await timetableRepo.deleteTimetableRule(db, r.id);
          }
          for (const [subjectId, location] of subjectLocations.entries()) {
            for (const s of defaultSessions) {
              await timetableRepo.createTimetableRule(db, {
                courseSetId: active.id,
                subjectId,
                weekday: s.weekday,
                startTime: s.startTime,
                endTime: s.endTime,
                location: location ?? undefined,
              });
            }
          }
        }
      }
      if (changed) {
        await get().loadAll(db);
        return;
      }
    }

    set({ slotDefinitions: TIMETABLE_SLOTS });
  },

  setDayWeekdayOverride: async (db, date, weekday) => {
    const updated = { ...get().dayWeekdayOverrides };
    if (weekday === null) {
      delete updated[date];
    } else {
      updated[date] = weekday;
    }
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO UserSettings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      'day_weekday_overrides',
      JSON.stringify(updated),
      now
    );
    set({ dayWeekdayOverrides: updated });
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
    const {
      activeCourseSet,
      timetableRules,
      academicDays,
      dayWeekdayOverrides,
      subjects,
    } = get();
    if (!activeCourseSet) return;
    const rules = getScheduledRulesForDate({
      date,
      activeCourseSet,
      academicDays,
      dayWeekdayOverrides,
      timetableRules,
      subjects,
    });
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
