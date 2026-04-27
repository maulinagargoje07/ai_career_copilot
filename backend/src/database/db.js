const path = require('path');
const fs   = require('fs');

const DATA_DIR = path.join(__dirname, '../../../../data');
const DB_PATH  = path.join(DATA_DIR, 'career_copilot.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

let db;

/* ── Boot ───────────────────────────────────────────────── */
async function loadDB() {
  if (db) return db;
  const initSqlJs = require('sql.js');
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buf = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
  }
  return db;
}

/* ── Persist to disk after every write ──────────────────── */
function persist() {
  if (!db) return;
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

/* ── Helpers ────────────────────────────────────────────── */
function run(sql, params = []) {
  db.run(sql, params);
  persist();
}

function get(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const found = stmt.step() ? stmt.getAsObject() : undefined;
  stmt.free();
  return found;
}

function all(sql, params = []) {
  const rows = [];
  const stmt = db.prepare(sql);
  stmt.bind(params);
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function flatArgs(args) {
  if (args.length === 1 && Array.isArray(args[0])) return args[0];
  return args;
}

function prepare(sql) {
  return {
    run:  (...a) => run(sql, flatArgs(a)),
    get:  (...a) => get(sql, flatArgs(a)),
    all:  (...a) => all(sql, flatArgs(a)),
  };
}

function getDB() {
  return { run, get, all, prepare };
}

/* ── Schema + seed ──────────────────────────────────────── */
async function initDB() {
  await loadDB();

  run(`CREATE TABLE IF NOT EXISTS resumes (
    id TEXT PRIMARY KEY, filename TEXT NOT NULL, raw_text TEXT,
    parsed_data TEXT, skills TEXT, ats_score INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')))`);

  run(`CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, company TEXT NOT NULL,
    description TEXT, required_skills TEXT, experience_years INTEGER DEFAULT 0,
    location TEXT, job_type TEXT DEFAULT 'Full-time', salary_range TEXT,
    url TEXT, source TEXT,
    created_at TEXT DEFAULT (datetime('now')))`);

  try { db.run("ALTER TABLE jobs ADD COLUMN url TEXT"); persist(); } catch(e) {}
  try { db.run("ALTER TABLE jobs ADD COLUMN source TEXT"); persist(); } catch(e) {}

  // Delete old dummy jobs (they have no source)
  run("DELETE FROM jobs WHERE source IS NULL OR source = ''");

  run(`CREATE TABLE IF NOT EXISTS matches (
    id TEXT PRIMARY KEY, resume_id TEXT, job_id TEXT,
    match_score REAL, skill_overlap REAL, experience_score REAL,
    semantic_score REAL, missing_skills TEXT, matched_skills TEXT,
    created_at TEXT DEFAULT (datetime('now')))`);

  run(`CREATE TABLE IF NOT EXISTS chat_history (
    id TEXT PRIMARY KEY, session_id TEXT, resume_id TEXT,
    role TEXT NOT NULL, content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')))`);

  console.log('✅  Database ready ->', DB_PATH);
}

module.exports = { getDB, initDB };
