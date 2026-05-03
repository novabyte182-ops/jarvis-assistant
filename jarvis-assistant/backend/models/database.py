"""SQLite database models and initialization for JARVIS."""
import sqlite3
import os
from config import DATABASE_PATH


def get_db():
    """Get a database connection with row factory."""
    os.makedirs(os.path.dirname(DATABASE_PATH), exist_ok=True)
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db():
    """Initialize database tables."""
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT DEFAULT '',
            category TEXT DEFAULT 'other' CHECK(category IN ('academic','personal','prayer','other')),
            priority TEXT DEFAULT 'medium' CHECK(priority IN ('high','medium','low')),
            due_date TEXT,
            due_time TEXT,
            subject TEXT DEFAULT '',
            status TEXT DEFAULT 'pending' CHECK(status IN ('pending','in_progress','completed')),
            created_at TEXT NOT NULL,
            completed_at TEXT
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS prayer_log (
            id TEXT PRIMARY KEY,
            prayer_name TEXT NOT NULL,
            date TEXT NOT NULL,
            completed INTEGER DEFAULT 0,
            completed_at TEXT,
            UNIQUE(prayer_name, date)
        )
    """)

    conn.commit()
    conn.close()
    print("[JARVIS DB] Database initialized successfully.")


if __name__ == "__main__":
    init_db()
