# Attendance Tracker

A React Native (Expo) academic planner and attendance tracking application for university students.

## Features

- **Course Sets & Semesters**: Manage active and historical semesters without losing past records.
- **Slot-Based Timetable Auto-Fill**: Assign a standard class slot (`A`–`G1`, `ML1`–`ML5`, `AL1`–`AL5`) when adding a course to automatically populate its weekly timetable, with a manual wheel-picker route as backup.
- **Academic Calendar & Day Details**: Full-year monthly calendar with `Class Day`, `Holiday`, and `Buffer Day` statuses, independent of exams and quizzes.
- **Exams & Recurring Quizzes**: Single and recurring quizzes (`NONE`, `WEEKLY`, `MONTHLY`, `CUSTOM`).
- **Attendance & Locking**: Mark `Present`, `Absent`, `Leave`, or `Cancelled` per session, with 2-day locking, manual override confirmation, and an audit log.
- **Analytics**: Current attendance %, semester-wide projections, and permissible absences per subject.

## CSV Bulk Import Formats

### 1. Academic Days CSV (`date,status,notes`)
Used to bulk import holidays, buffer days, and class days.

- **Header**: `date,status,notes` (optional; skipped if present)
- **`date`**: `YYYY-MM-DD`
- **`status`**: `CLASS_DAY`, `HOLIDAY`, or `BUFFER_DAY`
- **`notes`**: Optional text

Example:
```csv
date,status,notes
2027-01-26,HOLIDAY,Republic Day
2027-02-14,BUFFER_DAY,Mid-sem buffer
2027-03-01,CLASS_DAY,Extra class day
```

### 2. Subjects CSV (`code,name,required_attendance_pct`)
Used for exporting/importing course lists.

- **Header**: `code,name,required_attendance_pct`
- **`code`**: Subject code (e.g. `CS201`)
- **`name`**: Subject name (quoted if it contains commas)
- **`required_attendance_pct`**: Number between `0` and `100`

Example:
```csv
code,name,required_attendance_pct
CS201,"Data Structures",75
MA101,"Linear Algebra",80
```

## Development

```bash
npm install
npx @expo/agent-cli typecheck
npx @expo/agent-cli dev --android
```
