// SQLite maʼlumotlar bazasi va migratsiyalar. Sogʻliq maʼlumotlari (*_enc ustunlari) shifrlangan holda saqlanadi.
const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");

const MIGRATIONS = [
  `CREATE TABLE users (
     id TEXT PRIMARY KEY,
     phone TEXT UNIQUE,
     password_hash TEXT,
     display_name TEXT NOT NULL,
     role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','nurse','admin')),
     oneid_index TEXT UNIQUE,
     verified_via TEXT NOT NULL DEFAULT 'sms',
     failed_logins INTEGER NOT NULL DEFAULT 0,
     locked_until TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     last_login_at TEXT
   );
   CREATE TABLE sessions (
     id_hash TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
     expires_at TEXT NOT NULL,
     user_agent TEXT
   );
   CREATE INDEX idx_sessions_user ON sessions(user_id);
   CREATE TABLE otp (
     id TEXT PRIMARY KEY,
     phone TEXT NOT NULL,
     purpose TEXT NOT NULL CHECK (purpose IN ('register','reset')),
     code_hash TEXT NOT NULL,
     payload_enc TEXT,
     attempts INTEGER NOT NULL DEFAULT 0,
     expires_at TEXT NOT NULL,
     consumed_at TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE INDEX idx_otp_phone ON otp(phone, created_at);
   CREATE TABLE consents (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     kind TEXT NOT NULL CHECK (kind IN ('terms','health_data','statistics')),
     version TEXT NOT NULL,
     granted INTEGER NOT NULL,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE TABLE profiles (
     id TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     relation TEXT NOT NULL,
     name TEXT NOT NULL,
     birth_date TEXT,
     sex TEXT CHECK (sex IN ('f','m')),
     region TEXT,
     district TEXT,
     health_enc TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     updated_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE INDEX idx_profiles_user ON profiles(user_id);
   CREATE TABLE assessments (
     id TEXT PRIMARY KEY,
     user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
     profile_id TEXT REFERENCES profiles(id) ON DELETE CASCADE,
     complaint TEXT,
     level INTEGER NOT NULL,
     data_enc TEXT NOT NULL,
     followup_due TEXT,
     followup_outcome TEXT,
     followup_at TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE INDEX idx_assess_user ON assessments(user_id, created_at);
   CREATE TABLE meds (
     id TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     profile_id TEXT REFERENCES profiles(id) ON DELETE CASCADE,
     data_enc TEXT NOT NULL,
     times TEXT NOT NULL,
     active INTEGER NOT NULL DEFAULT 1,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE TABLE events (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     complaint TEXT, level INTEGER NOT NULL, age TEXT, region TEXT, district TEXT, channel TEXT
   );
   CREATE INDEX idx_events_created ON events(created_at);
   CREATE TABLE feedback (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     level INTEGER, helpful INTEGER, comment TEXT
   );
   CREATE TABLE audit (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id TEXT,
     action TEXT NOT NULL,
     meta TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );`,
  // 2: bemor murojaatlari (shikoyat, taklif, savol). Shaxsiy maʼlumotlar shifrlangan.
  `CREATE TABLE appeals (
     id TEXT PRIMARY KEY,
     user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
     kind TEXT NOT NULL CHECK (kind IN ('shikoyat','taklif','savol','xato')),
     region TEXT,
     status TEXT NOT NULL DEFAULT 'yangi' CHECK (status IN ('yangi','korib_chiqilmoqda','javob_berildi','yopildi')),
     data_enc TEXT NOT NULL,
     answer_enc TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     updated_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE INDEX idx_appeals_status ON appeals(status, created_at);`
];

function openDb(file) {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec("CREATE TABLE IF NOT EXISTS schema_version (v INTEGER NOT NULL)");
  const cur = db.prepare("SELECT v FROM schema_version").get()?.v || 0;
  const run = db.transaction(() => {
    for (let i = cur; i < MIGRATIONS.length; i++) db.exec(MIGRATIONS[i]);
    db.prepare("DELETE FROM schema_version").run();
    db.prepare("INSERT INTO schema_version (v) VALUES (?)").run(MIGRATIONS.length);
  });
  run();
  return db;
}

module.exports = { openDb };
