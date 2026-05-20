import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = process.env.DATABASE_PATH || "./data/astra.db";

// Make sure the data directory exists before opening the db
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

export const db = new Database(DB_PATH);

// Enable WAL mode — much faster for concurrent reads
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ────────────────────────────────────────────────────────────
// Schema — all tables in one place so it's easy to audit
// ────────────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id           TEXT PRIMARY KEY,
    username     TEXT NOT NULL,
    xp           INTEGER NOT NULL DEFAULT 0,
    level        INTEGER NOT NULL DEFAULT 0,
    streak       INTEGER NOT NULL DEFAULT 0,
    last_active  TEXT,
    joined_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS focus_sessions (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id          TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL,
    started_at       TEXT NOT NULL DEFAULT (datetime('now')),
    ended_at         TEXT,
    completed        INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS daily_questions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    subject    TEXT NOT NULL,
    question   TEXT NOT NULL,
    answer     TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'medium',
    posted_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS daily_answers (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id  INTEGER NOT NULL,
    user_id      TEXT NOT NULL,
    correct      INTEGER NOT NULL DEFAULT 0,
    answered_at  TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (question_id) REFERENCES daily_questions(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS exam_dates (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_code TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    paper        TEXT NOT NULL,
    exam_date    TEXT NOT NULL
  );
`);

// ────────────────────────────────────────────────────────────
// User helpers
// ────────────────────────────────────────────────────────────

export function getOrCreateUser(id: string, username: string) {
  const existing = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as any;
  if (existing) return existing;

  db.prepare(`
    INSERT INTO users (id, username) VALUES (?, ?)
  `).run(id, username);

  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as any;
}

export function addXp(userId: string, amount: number): { newXp: number; newLevel: number; leveledUp: boolean } {
  const user = db.prepare("SELECT xp, level FROM users WHERE id = ?").get(userId) as any;
  if (!user) return { newXp: 0, newLevel: 0, leveledUp: false };

  const newXp    = user.xp + amount;
  const newLevel = Math.floor(Math.sqrt(newXp / 100));
  const leveledUp = newLevel > user.level;

  db.prepare(`
    UPDATE users SET xp = ?, level = ?, last_active = datetime('now') WHERE id = ?
  `).run(newXp, newLevel, userId);

  return { newXp, newLevel, leveledUp };
}

export function updateStreak(userId: string): number {
  const user = db.prepare("SELECT streak, last_active FROM users WHERE id = ?").get(userId) as any;
  if (!user) return 0;

  const lastActive  = user.last_active ? new Date(user.last_active) : null;
  const now         = new Date();
  const msPerDay    = 86_400_000;
  const diffDays    = lastActive ? Math.floor((now.getTime() - lastActive.getTime()) / msPerDay) : 999;

  let newStreak: number;
  if (diffDays === 0) {
    // Same day — keep streak as-is
    newStreak = user.streak;
  } else if (diffDays === 1) {
    // Consecutive day — increment
    newStreak = user.streak + 1;
  } else {
    // Missed a day — reset
    newStreak = 1;
  }

  db.prepare(`
    UPDATE users SET streak = ?, last_active = datetime('now') WHERE id = ?
  `).run(newStreak, userId);

  return newStreak;
}

export function getLeaderboard(limit = 10): any[] {
  return db.prepare(`
    SELECT id as user_id, username, xp, level, streak
    FROM users
    ORDER BY xp DESC
    LIMIT ?
  `).all(limit) as any[];
}

// ────────────────────────────────────────────────────────────
// Focus session helpers
// ────────────────────────────────────────────────────────────

export function startFocusSession(userId: string, durationMinutes: number): number {
  const result = db.prepare(`
    INSERT INTO focus_sessions (user_id, duration_minutes)
    VALUES (?, ?)
  `).run(userId, durationMinutes);

  return result.lastInsertRowid as number;
}

export function completeFocusSession(sessionId: number): void {
  db.prepare(`
    UPDATE focus_sessions
    SET completed = 1, ended_at = datetime('now')
    WHERE id = ?
  `).run(sessionId);
}

// ────────────────────────────────────────────────────────────
// Daily question helpers
// ────────────────────────────────────────────────────────────

export function saveDailyQuestion(subject: string, question: string, answer: string, difficulty: string): number {
  const result = db.prepare(`
    INSERT INTO daily_questions (subject, question, answer, difficulty)
    VALUES (?, ?, ?, ?)
  `).run(subject, question, answer, difficulty);

  return result.lastInsertRowid as number;
}

export function getTodaysQuestion(): any {
  return db.prepare(`
    SELECT * FROM daily_questions
    WHERE date(posted_at) = date('now')
    ORDER BY id DESC
    LIMIT 1
  `).get();
}

export function recordDailyAnswer(questionId: number, userId: string, correct: boolean): void {
  // Prevent duplicate answers
  const existing = db.prepare(`
    SELECT id FROM daily_answers WHERE question_id = ? AND user_id = ?
  `).get(questionId, userId);

  if (!existing) {
    db.prepare(`
      INSERT INTO daily_answers (question_id, user_id, correct)
      VALUES (?, ?, ?)
    `).run(questionId, userId, correct ? 1 : 0);
  }
}

// ────────────────────────────────────────────────────────────
// Exam dates helpers
// ────────────────────────────────────────────────────────────

export function getUpcomingExams(limit = 5): any[] {
  return db.prepare(`
    SELECT * FROM exam_dates
    WHERE exam_date >= date('now')
    ORDER BY exam_date ASC
    LIMIT ?
  `).all(limit) as any[];
}

export function seedExamDates(): void {
  const count = (db.prepare("SELECT COUNT(*) as c FROM exam_dates").get() as any).c;
  if (count > 0) return; // Already seeded

  // Sample 2025 CAIE exam dates — update these every year
  const exams = [
    ["9709", "Mathematics",      "P1", "2025-05-08"],
    ["9709", "Mathematics",      "P3", "2025-05-22"],
    ["9702", "Physics",          "P1", "2025-05-12"],
    ["9702", "Physics",          "P2", "2025-05-27"],
    ["9701", "Chemistry",        "P1", "2025-05-14"],
    ["9701", "Chemistry",        "P2", "2025-06-02"],
    ["9618", "Computer Science", "P1", "2025-05-19"],
    ["9618", "Computer Science", "P2", "2025-06-05"],
    ["9609", "Business",         "P1", "2025-05-16"],
    ["9990", "Psychology",       "P1", "2025-05-21"],
  ];

  const insert = db.prepare(`
    INSERT INTO exam_dates (subject_code, subject_name, paper, exam_date)
    VALUES (?, ?, ?, ?)
  `);

  const insertMany = db.transaction((rows: string[][]) => {
    for (const row of rows) insert.run(...row);
  });

  insertMany(exams);
}
