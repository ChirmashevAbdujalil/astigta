"""SQLite baza. Barcha so'rovlar bitta oqimda (event loop) bajariladi."""
import sqlite3
import time

from .config import DATA_DIR

SCHEMA = """
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, login TEXT NOT NULL UNIQUE, pass TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user', name TEXT NOT NULL,
  faculty TEXT NOT NULL DEFAULT '', grp TEXT NOT NULL DEFAULT '', course INTEGER,
  phone TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, seen INTEGER NOT NULL,
  play INTEGER NOT NULL DEFAULT 0, ping INTEGER NOT NULL DEFAULT 0, save TEXT);
CREATE TABLE IF NOT EXISTS sessions(
  token TEXT PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exp INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS events(
  uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, cid TEXT NOT NULL,
  at INTEGER NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(uid, cid));
CREATE INDEX IF NOT EXISTS ev_at ON events(uid, at);
-- st: 0 so'rov yuborilgan, 1 do'st, 2 rad etilgan. a — so'rov yuborgan, b — olgan
CREATE TABLE IF NOT EXISTS friends(
  a INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  b INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  st INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY(a, b), CHECK(a <> b));
CREATE TABLE IF NOT EXISTS awards(
  uid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, id TEXT NOT NULL,
  at INTEGER NOT NULL, PRIMARY KEY(uid, id));
"""

DATA_DIR.mkdir(mode=0o700, parents=True, exist_ok=True)
conn = sqlite3.connect(str(DATA_DIR / "talaba.db"), isolation_level=None, check_same_thread=False)
conn.row_factory = sqlite3.Row
conn.executescript(SCHEMA)
# Eski bazaga keyin qo'shilgan ustunlar
for table, column in (("users", "profile TEXT"), ("users", "gender TEXT NOT NULL DEFAULT ''"), ("events", "pts INTEGER NOT NULL DEFAULT 0")):
    if column.split()[0] not in {r["name"] for r in conn.execute(f"PRAGMA table_info({table})")}:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column}")


def now() -> int:
    """Hozirgi vaqt, millisekundda."""
    return int(time.time() * 1000)


def run(sql, *args):
    return conn.execute(sql, args)


def one(sql, *args):
    row = conn.execute(sql, args).fetchone()
    return dict(row) if row else None


def rows(sql, *args):
    return [dict(r) for r in conn.execute(sql, args)]


class transaction:
    def __enter__(self):
        conn.execute("BEGIN IMMEDIATE")

    def __exit__(self, exc_type, *_):
        conn.execute("ROLLBACK" if exc_type else "COMMIT")
