import { calculateSubjectStats } from '@/services/attendanceEngine';
import { generateRecurrenceDates } from '@/services/recurrenceEngine';
import type { Subject } from '@/types/academic';
import { isAttendanceLocked } from '@/types/attendance';

export function runEngineSanityChecks(): { passed: number; failed: number } {
  let passed = 0;
  let failed = 0;

  const assert = (cond: boolean, name: string) => {
    if (cond) passed++;
    else {
      failed++;
      console.error(`Test failed: ${name}`);
    }
  };

  // 1. Recurrence engine: weekly 3 occurrences
  const dates = generateRecurrenceDates({
    frequency: 'WEEKLY',
    intervalValue: 1,
    startDate: '2027-01-04',
    maxOccurrences: 3,
  });
  assert(
    dates.length === 3 &&
      dates[0] === '2027-01-04' &&
      dates[1] === '2027-01-11' &&
      dates[2] === '2027-01-18',
    'Weekly recurrence generates 3 dates'
  );

  // 2. Attendance locking: > 2 days old is locked
  assert(
    isAttendanceLocked('2027-01-01', '2027-01-04') === true,
    '3 days old attendance is locked'
  );
  assert(
    isAttendanceLocked('2027-01-02', '2027-01-04') === false,
    '2 days old attendance is editable'
  );

  // 3. Attendance calculation: Leave & Cancelled excluded
  const subj: Subject = {
    id: 's1',
    courseSetId: 'cs1',
    name: 'Math',
    code: 'MA101',
    requiredAttendancePct: 75,
    color: null,
    endDate: null,
    createdAt: '',
    updatedAt: '',
  };
  const stats = calculateSubjectStats(
    subj,
    null,
    [
      {
        id: '1',
        courseSetId: 'cs1',
        subjectId: 's1',
        timetableRuleId: null,
        date: '2027-01-01',
        startTime: '09:00',
        endTime: '10:00',
        location: null,
        isCancelled: false,
        isExtra: false,
        createdAt: '',
      },
      {
        id: '2',
        courseSetId: 'cs1',
        subjectId: 's1',
        timetableRuleId: null,
        date: '2027-01-02',
        startTime: '09:00',
        endTime: '10:00',
        location: null,
        isCancelled: false,
        isExtra: false,
        createdAt: '',
      },
      {
        id: '3',
        courseSetId: 'cs1',
        subjectId: 's1',
        timetableRuleId: null,
        date: '2027-01-03',
        startTime: '09:00',
        endTime: '10:00',
        location: null,
        isCancelled: false,
        isExtra: false,
        createdAt: '',
      },
    ],
    {
      '1': { id: 'a1', sessionId: '1', status: 'PRESENT', markedAt: '', updatedAt: '' },
      '2': { id: 'a2', sessionId: '2', status: 'LEAVE', markedAt: '', updatedAt: '' },
      '3': { id: 'a3', sessionId: '3', status: 'CANCELLED', markedAt: '', updatedAt: '' },
    },
    [],
    {}
  );
  assert(stats.eligibleHeld === 1 && stats.currentPct === 100, 'Leave & Cancelled excluded');

  return { passed, failed };
}
