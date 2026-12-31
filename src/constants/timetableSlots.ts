export interface SlotSession {
  weekday: number; // 1 = Monday .. 5 = Friday
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
}

export const TIMETABLE_SLOTS: Record<string, SlotSession[]> = {
  A: [
    { weekday: 1, startTime: '08:00', endTime: '08:55' },
    { weekday: 2, startTime: '09:00', endTime: '09:55' },
    { weekday: 3, startTime: '10:00', endTime: '10:55' },
    { weekday: 4, startTime: '11:00', endTime: '11:55' },
  ],
  B: [
    { weekday: 1, startTime: '09:00', endTime: '09:55' },
    { weekday: 2, startTime: '10:00', endTime: '10:55' },
    { weekday: 3, startTime: '11:00', endTime: '11:55' },
    { weekday: 5, startTime: '08:00', endTime: '08:55' },
  ],
  C: [
    { weekday: 1, startTime: '10:00', endTime: '10:55' },
    { weekday: 2, startTime: '11:00', endTime: '11:55' },
    { weekday: 4, startTime: '08:00', endTime: '08:55' },
    { weekday: 5, startTime: '09:00', endTime: '09:55' },
  ],
  D: [
    { weekday: 1, startTime: '11:00', endTime: '11:55' },
    { weekday: 3, startTime: '08:00', endTime: '08:55' },
    { weekday: 4, startTime: '09:00', endTime: '09:55' },
    { weekday: 5, startTime: '10:00', endTime: '10:55' },
  ],
  E: [
    { weekday: 2, startTime: '08:00', endTime: '08:55' },
    { weekday: 3, startTime: '09:00', endTime: '09:55' },
    { weekday: 4, startTime: '10:00', endTime: '10:55' },
  ],
  F: [
    { weekday: 1, startTime: '12:00', endTime: '12:55' },
    { weekday: 2, startTime: '12:00', endTime: '12:55' },
    { weekday: 5, startTime: '11:00', endTime: '11:55' },
  ],
  G: [
    { weekday: 3, startTime: '12:00', endTime: '12:55' },
    { weekday: 4, startTime: '12:00', endTime: '12:55' },
    { weekday: 5, startTime: '12:00', endTime: '12:55' },
  ],
  A1: [
    { weekday: 1, startTime: '17:00', endTime: '17:55' },
    { weekday: 2, startTime: '16:00', endTime: '16:55' },
    { weekday: 3, startTime: '15:00', endTime: '15:55' },
    { weekday: 4, startTime: '14:00', endTime: '14:55' },
  ],
  B1: [
    { weekday: 1, startTime: '16:00', endTime: '16:55' },
    { weekday: 2, startTime: '15:00', endTime: '15:55' },
    { weekday: 3, startTime: '14:00', endTime: '14:55' },
    { weekday: 5, startTime: '17:00', endTime: '17:55' },
  ],
  C1: [
    { weekday: 1, startTime: '15:00', endTime: '15:55' },
    { weekday: 2, startTime: '14:00', endTime: '14:55' },
    { weekday: 4, startTime: '17:00', endTime: '17:55' },
    { weekday: 5, startTime: '16:00', endTime: '16:55' },
  ],
  D1: [
    { weekday: 1, startTime: '14:00', endTime: '14:55' },
    { weekday: 3, startTime: '17:00', endTime: '17:55' },
    { weekday: 4, startTime: '16:00', endTime: '16:55' },
    { weekday: 5, startTime: '15:00', endTime: '15:55' },
  ],
  E1: [
    { weekday: 2, startTime: '17:00', endTime: '17:55' },
    { weekday: 3, startTime: '16:00', endTime: '16:55' },
    { weekday: 4, startTime: '15:00', endTime: '15:55' },
  ],
  F1: [
    { weekday: 1, startTime: '13:00', endTime: '13:55' },
    { weekday: 2, startTime: '13:00', endTime: '13:55' },
    { weekday: 5, startTime: '14:00', endTime: '14:55' },
  ],
  G1: [
    { weekday: 3, startTime: '13:00', endTime: '13:55' },
    { weekday: 4, startTime: '13:00', endTime: '13:55' },
    { weekday: 5, startTime: '13:00', endTime: '13:55' },
  ],
  ML1: [{ weekday: 1, startTime: '09:00', endTime: '11:55' }],
  ML2: [{ weekday: 2, startTime: '09:00', endTime: '11:55' }],
  ML3: [{ weekday: 3, startTime: '09:00', endTime: '11:55' }],
  ML4: [{ weekday: 4, startTime: '09:00', endTime: '11:55' }],
  ML5: [{ weekday: 5, startTime: '09:00', endTime: '11:55' }],
  AL1: [{ weekday: 1, startTime: '14:00', endTime: '16:55' }],
  AL2: [{ weekday: 2, startTime: '14:00', endTime: '16:55' }],
  AL3: [{ weekday: 3, startTime: '14:00', endTime: '16:55' }],
  AL4: [{ weekday: 4, startTime: '14:00', endTime: '16:55' }],
  AL5: [{ weekday: 5, startTime: '14:00', endTime: '16:55' }],
};

export const SLOT_NAMES = Object.keys(TIMETABLE_SLOTS);
