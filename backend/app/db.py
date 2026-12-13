import sqlite3
from contextlib import contextmanager
import threading
from typing import Iterator

from app.config import settings

_init_lock = threading.Lock()
_initialized = False


def init_db() -> None:
    """Create SQLite tables if they do not yet exist."""
    global _initialized
    settings.DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(settings.DB_PATH) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                is_demo INTEGER DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS student_profiles (
                user_id TEXT PRIMARY KEY,
                current_class TEXT NOT NULL DEFAULT 'Class 10',
                educational_stage TEXT NOT NULL DEFAULT 'Secondary (Classes 9-10)',
                stream TEXT NOT NULL DEFAULT 'Undecided',
                subjects_json TEXT NOT NULL DEFAULT '[]',
                favourite_subjects_json TEXT NOT NULL DEFAULT '[]',
                least_favourite_subjects_json TEXT NOT NULL DEFAULT '[]',
                hobbies_json TEXT NOT NULL DEFAULT '[]',
                extracurriculars_json TEXT NOT NULL DEFAULT '[]',
                existing_ambitions TEXT NOT NULL DEFAULT '',
                discovery_intent TEXT NOT NULL DEFAULT 'discover',
                onboarding_completed INTEGER NOT NULL DEFAULT 0,
                parental_consent_ack INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS discovery_sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                messages_json TEXT NOT NULL DEFAULT '[]',
                extracted_signals_json TEXT NOT NULL DEFAULT '{}',
                stated_ambitions_json TEXT NOT NULL DEFAULT '[]',
                discovered_interests_json TEXT NOT NULL DEFAULT '[]',
                last_interaction_id TEXT,
                status TEXT NOT NULL DEFAULT 'active',
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS assessment_responses (
                user_id TEXT PRIMARY KEY,
                answers_json TEXT NOT NULL DEFAULT '{}',
                interest_profile_json TEXT NOT NULL DEFAULT '{}',
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS saved_careers (
                user_id TEXT NOT NULL,
                career_id TEXT NOT NULL,
                note TEXT NOT NULL DEFAULT '',
                saved_at TEXT NOT NULL,
                PRIMARY KEY (user_id, career_id),
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS exploration_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                career_id TEXT NOT NULL,
                visited_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS futureme_generations (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                career_id TEXT NOT NULL,
                profession_name TEXT NOT NULL,
                setting_label TEXT NOT NULL,
                prompt_used TEXT NOT NULL,
                source_image_path TEXT NOT NULL,
                generated_image_path TEXT NOT NULL,
                consent_given INTEGER NOT NULL DEFAULT 1,
                saved INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS careerverse_progress (
                user_id TEXT NOT NULL,
                simulation_id TEXT NOT NULL,
                choices_json TEXT NOT NULL DEFAULT '{}',
                completed INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (user_id, simulation_id),
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            );
            """
        )
        conn.commit()
    _initialized = True


@contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
    if not _initialized:
        with _init_lock:
            if not _initialized:
                init_db()
    conn = sqlite3.connect(settings.DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
    finally:
        conn.close()
