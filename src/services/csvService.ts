import type { DayStatus, Subject } from '@/types/academic';

export interface CsvImportResult {
  validRows: { date: string; dayStatus: DayStatus; notes?: string }[];
  errors: string[];
}

/**
 * Parses a CSV string with columns: date,status,notes
 * Validates YYYY-MM-DD format and DayStatus values, reporting row-level errors.
 */
export function parseAcademicDaysCsv(csvText: string): CsvImportResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const validRows: CsvImportResult['validRows'] = [];
  const errors: string[] = [];
  const seenDates = new Set<string>();

  lines.forEach((line, idx) => {
    if (idx === 0 && line.toLowerCase().startsWith('date,')) return;
    const [rawDate, rawStatus, ...rest] = line.split(',').map((s) => s.trim());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate ?? '')) {
      errors.push(`Row ${idx + 1}: Invalid date "${rawDate ?? ''}"`);
      return;
    }
    const upper = (rawStatus ?? '').toUpperCase();
    if (upper !== 'CLASS_DAY' && upper !== 'HOLIDAY' && upper !== 'BUFFER_DAY') {
      errors.push(`Row ${idx + 1}: Invalid status "${rawStatus ?? ''}"`);
      return;
    }
    if (seenDates.has(rawDate)) {
      errors.push(`Row ${idx + 1}: Duplicate date "${rawDate}"`);
      return;
    }
    seenDates.add(rawDate);
    validRows.push({
      date: rawDate,
      dayStatus: upper as DayStatus,
      notes: rest.join(',').trim() || undefined,
    });
  });

  return { validRows, errors };
}

export function exportSubjectsToCsv(subjects: Subject[]): string {
  const header = 'code,name,required_attendance_pct';
  const rows = subjects.map(
    (s) => `${s.code},"${s.name.replace(/"/g, '""')}",${s.requiredAttendancePct}`
  );
  return [header, ...rows].join('\n');
}
