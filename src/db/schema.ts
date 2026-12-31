export const LATEST_SCHEMA_VERSION = 2;

export const MIGRATION_V1 = `
CREATE TABLE IF NOT EXISTS CourseSets (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Subjects (
  id TEXT PRIMARY KEY NOT NULL,
  course_set_id TEXT NOT NULL,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  required_attendance_pct REAL NOT NULL DEFAULT 75.0,
  color TEXT,
  end_date TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (course_set_id) REFERENCES CourseSets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS TimetableRules (
  id TEXT PRIMARY KEY NOT NULL,
  course_set_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  weekday INTEGER NOT NULL CHECK (weekday >= 0 AND weekday <= 6),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  location TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  FOREIGN KEY (course_set_id) REFERENCES CourseSets(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES Subjects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS AcademicDays (
  id TEXT PRIMARY KEY NOT NULL,
  course_set_id TEXT NOT NULL,
  date TEXT NOT NULL,
  day_status TEXT NOT NULL CHECK (day_status IN ('CLASS_DAY', 'HOLIDAY', 'BUFFER_DAY')),
  notes TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE (course_set_id, date),
  FOREIGN KEY (course_set_id) REFERENCES CourseSets(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ClassSessions (
  id TEXT PRIMARY KEY NOT NULL,
  course_set_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  timetable_rule_id TEXT,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  location TEXT,
  is_cancelled INTEGER NOT NULL DEFAULT 0,
  is_extra INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE (course_set_id, subject_id, date, start_time),
  FOREIGN KEY (course_set_id) REFERENCES CourseSets(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES Subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (timetable_rule_id) REFERENCES TimetableRules(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS AttendanceRecords (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('PRESENT', 'ABSENT', 'LEAVE', 'CANCELLED')),
  marked_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (session_id) REFERENCES ClassSessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS AttendanceAuditLogs (
  id TEXT PRIMARY KEY NOT NULL,
  attendance_record_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  is_manual_override INTEGER NOT NULL DEFAULT 0,
  reason TEXT,
  modified_at TEXT NOT NULL,
  FOREIGN KEY (attendance_record_id) REFERENCES AttendanceRecords(id) ON DELETE CASCADE,
  FOREIGN KEY (session_id) REFERENCES ClassSessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS RecurringEventRules (
  id TEXT PRIMARY KEY NOT NULL,
  course_set_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  title TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('QUIZ')),
  frequency TEXT NOT NULL CHECK (frequency IN ('NONE', 'WEEKLY', 'MONTHLY', 'CUSTOM')),
  interval_value INTEGER NOT NULL DEFAULT 1,
  start_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  location TEXT,
  description TEXT,
  end_date TEXT,
  max_occurrences INTEGER,
  created_at TEXT NOT NULL,
  FOREIGN KEY (course_set_id) REFERENCES CourseSets(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES Subjects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS AcademicEvents (
  id TEXT PRIMARY KEY NOT NULL,
  course_set_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  recurring_rule_id TEXT,
  event_type TEXT NOT NULL CHECK (event_type IN ('EXAM', 'QUIZ')),
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  location TEXT,
  description TEXT,
  is_exception INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (course_set_id) REFERENCES CourseSets(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES Subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (recurring_rule_id) REFERENCES RecurringEventRules(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS Notifications (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  reference_id TEXT,
  scheduled_at TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_sent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS UserSettings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS BackupMetadata (
  id TEXT PRIMARY KEY NOT NULL,
  backup_type TEXT NOT NULL CHECK (backup_type IN ('LOCAL', 'CLOUD')),
  schema_version INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  location TEXT
);

CREATE INDEX IF NOT EXISTS idx_subjects_course_set ON Subjects(course_set_id);
CREATE INDEX IF NOT EXISTS idx_timetable_course_set ON TimetableRules(course_set_id, weekday);
CREATE INDEX IF NOT EXISTS idx_academic_days_date ON AcademicDays(course_set_id, date);
CREATE INDEX IF NOT EXISTS idx_sessions_date ON ClassSessions(course_set_id, date);
CREATE INDEX IF NOT EXISTS idx_sessions_subject ON ClassSessions(subject_id, date);
CREATE INDEX IF NOT EXISTS idx_events_date ON AcademicEvents(course_set_id, date);
CREATE INDEX IF NOT EXISTS idx_audit_session ON AttendanceAuditLogs(session_id, modified_at);
`;
