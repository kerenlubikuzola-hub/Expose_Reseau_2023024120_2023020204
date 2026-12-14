import type { SQLiteDatabase } from 'expo-sqlite';

export async function initDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS equipements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      type TEXT NOT NULL,
      localisation TEXT,
      adresse_ip TEXT,
      date_installation TEXT,
      latitude REAL,
      longitude REAL
    );

    CREATE TABLE IF NOT EXISTS techniciens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      specialite TEXT,
      telephone TEXT
    );

    CREATE TABLE IF NOT EXISTS interventions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipement_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      description TEXT,
      technicien_id INTEGER,
      photo_avant TEXT,
      photo_apres TEXT,
      note_vocale TEXT,
      FOREIGN KEY (equipement_id) REFERENCES equipements(id) ON DELETE CASCADE,
      FOREIGN KEY (technicien_id) REFERENCES techniciens(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS maintenance_planifiee (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipement_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      commentaire TEXT,
      FOREIGN KEY (equipement_id) REFERENCES equipements(id) ON DELETE CASCADE
    );
  `);
}