import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import React, { type PropsWithChildren } from 'react';
import { LATEST_SCHEMA_VERSION, MIGRATION_V1 } from './schema';

export function DatabaseProvider({ children }: PropsWithChildren) {
  return (
    <SQLiteProvider
      databaseName="attendance_tracker.db"
      onInit={initializeDatabase}
    >
      {children}
    </SQLiteProvider>
  );
}

async function initializeDatabase(db: SQLiteDatabase) {
  await db.execAsync(
    'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;'
  );

  const versionRow = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );

  if (versionRow === null) {
    throw new Error('Could not read the database schema version');
  }

  const currentVersion = versionRow.user_version;

  if (currentVersion > LATEST_SCHEMA_VERSION) {
    throw new Error(
      `Database schema version (${currentVersion}) is newer than supported (${LATEST_SCHEMA_VERSION})`
    );
  }

  if (currentVersion === LATEST_SCHEMA_VERSION) {
    return;
  }

  await db.withTransactionAsync(async () => {
    // Create the initial database schema.
    if (currentVersion < 1) {
      await db.execAsync(MIGRATION_V1);
    }

    // Add end_date only if it does not already exist.
    // MIGRATION_V1 may already create this column, so checking first
    // prevents a duplicate-column error on a fresh database.
    if (currentVersion < 2) {
      const subjectColumns = await db.getAllAsync<{ name: string }>(
        'PRAGMA table_info(Subjects)'
      );

      const hasEndDate = subjectColumns.some(
        (column) => column.name === 'end_date'
      );

      if (!hasEndDate) {
        await db.execAsync(
          'ALTER TABLE Subjects ADD COLUMN end_date TEXT'
        );
      }
    }

    // Update the schema version only after all migrations succeed.
    await db.execAsync(
      `PRAGMA user_version = ${LATEST_SCHEMA_VERSION}`
    );
  });
}