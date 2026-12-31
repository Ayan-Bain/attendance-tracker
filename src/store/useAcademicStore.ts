import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';
import * as academicDayRepo from '@/db/repositories/academicDayRepo';
import * as courseSetRepo from '@/db/repositories/courseSetRepo';
import * as subjectRepo from '@/db/repositories/subjectRepo';
import * as timetableRepo from '@/db/repositories/timetableRepo';
import type {
  AcademicDay,
  CourseSet,
  DayStatus,
  Subject,
  TimetableRule,
} from '@/types/academic';

interface AcademicState {
  courseSets: CourseSet[];
  activeCourseSet: CourseSet | null;
  subjects: Subject[];
  timetableRules: TimetableRule[];
  academicDays: Record<string, AcademicDay>; // keyed by YYYY-MM-DD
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
}

export const useAcademicStore = create<AcademicState>((set, get) => ({
  courseSets: [],
  activeCourseSet: null,
  subjects: [],
  timetableRules: [],
  academicDays: {},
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

      const [subjects, timetableRules, daysList] = await Promise.all([
        subjectRepo.getSubjectsByCourseSet(db, activeCourseSet.id),
        timetableRepo.getTimetableByCourseSet(db, activeCourseSet.id),
        academicDayRepo.getAcademicDaysByCourseSet(db, activeCourseSet.id),
      ]);

      const academicDays: Record<string, AcademicDay> = {};
      for (const day of daysList) {
        academicDays[day.date] = day;
      }

      set({
        courseSets,
        activeCourseSet,
        subjects,
        timetableRules,
        academicDays,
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
    await subjectRepo.createSubject(db, {
      courseSetId: active.id,
      ...input,
    });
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
}));
