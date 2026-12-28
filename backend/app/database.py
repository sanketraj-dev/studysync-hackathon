"""SQLite persistence layer for StudySync with foreign-key cascading deletes."""
from __future__ import annotations

import json
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator, Optional

from .config import settings

_lock = threading.Lock()


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _connect(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=15, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


@contextmanager
def get_conn(db_path: Optional[Path] = None) -> Iterator[sqlite3.Connection]:
    path = db_path or settings.database_path
    with _lock:
        conn = _connect(path)
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()


def init_db(db_path: Optional[Path] = None) -> None:
    """Create database tables if they do not yet exist."""
    with get_conn(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                title TEXT NOT NULL,
                file_size INTEGER NOT NULL,
                page_count INTEGER NOT NULL,
                char_count INTEGER NOT NULL,
                word_count INTEGER NOT NULL,
                extracted_text TEXT NOT NULL,
                pages_json TEXT NOT NULL,
                headings_json TEXT NOT NULL,
                topics_json TEXT NOT NULL,
                warnings_json TEXT NOT NULL,
                is_sample INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS summaries (
                document_id TEXT PRIMARY KEY,
                engine_mode TEXT NOT NULL,
                model_name TEXT NOT NULL,
                fallback_note TEXT,
                data_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS quizzes (
                id TEXT PRIMARY KEY,
                document_id TEXT NOT NULL,
                title TEXT NOT NULL,
                quiz_type TEXT NOT NULL CHECK (quiz_type IN ('full', 'focused')),
                target_topics_json TEXT NOT NULL,
                engine_mode TEXT NOT NULL,
                model_name TEXT NOT NULL,
                fallback_note TEXT,
                questions_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS attempts (
                id TEXT PRIMARY KEY,
                quiz_id TEXT NOT NULL,
                document_id TEXT NOT NULL,
                answers_json TEXT NOT NULL,
                score INTEGER NOT NULL,
                total INTEGER NOT NULL,
                percentage REAL NOT NULL,
                results_json TEXT NOT NULL,
                topic_breakdown_json TEXT NOT NULL,
                weak_topics_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (quiz_id) REFERENCES quizzes (id) ON DELETE CASCADE,
                FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_quizzes_document ON quizzes (document_id);
            CREATE INDEX IF NOT EXISTS idx_attempts_document ON attempts (document_id);
            CREATE INDEX IF NOT EXISTS idx_attempts_quiz ON attempts (quiz_id);
            """
        )


def save_document(doc: dict[str, Any]) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO documents (
                id, filename, title, file_size, page_count, char_count, word_count,
                extracted_text, pages_json, headings_json, topics_json, warnings_json,
                is_sample, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                doc["id"],
                doc["filename"],
                doc["title"],
                doc["file_size"],
                doc["page_count"],
                doc["char_count"],
                doc["word_count"],
                doc["extracted_text"],
                json.dumps(doc["pages"]),
                json.dumps(doc["headings"]),
                json.dumps(doc["topics"]),
                json.dumps(doc["warnings"]),
                1 if doc.get("is_sample") else 0,
                doc["created_at"],
            ),
        )


def list_documents() -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT
                d.id, d.filename, d.title, d.file_size, d.page_count, d.char_count,
                d.word_count, d.is_sample, d.created_at,
                CASE WHEN s.document_id IS NOT NULL THEN 1 ELSE 0 END AS has_summary,
                (SELECT COUNT(*) FROM quizzes q WHERE q.document_id = d.id) AS quiz_count,
                (SELECT COUNT(*) FROM attempts a WHERE a.document_id = d.id) AS attempt_count,
                (SELECT a.percentage FROM attempts a WHERE a.document_id = d.id ORDER BY a.created_at DESC, a.rowid DESC LIMIT 1) AS latest_percentage
            FROM documents d
            LEFT JOIN summaries s ON s.document_id = d.id
            ORDER BY d.created_at DESC, d.rowid DESC
            """
        ).fetchall()
        return [dict(r) for r in rows]


def get_document(doc_id: str) -> Optional[dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT
                d.*,
                CASE WHEN s.document_id IS NOT NULL THEN 1 ELSE 0 END AS has_summary,
                (SELECT COUNT(*) FROM quizzes q WHERE q.document_id = d.id) AS quiz_count,
                (SELECT COUNT(*) FROM attempts a WHERE a.document_id = d.id) AS attempt_count,
                (SELECT a.percentage FROM attempts a WHERE a.document_id = d.id ORDER BY a.created_at DESC, a.rowid DESC LIMIT 1) AS latest_percentage
            FROM documents d
            LEFT JOIN summaries s ON s.document_id = d.id
            WHERE d.id = ?
            """,
            (doc_id,),
        ).fetchone()
        if not row:
            return None
        data = dict(row)
        data["pages"] = json.loads(data.pop("pages_json"))
        data["headings"] = json.loads(data.pop("headings_json"))
        data["topics"] = json.loads(data.pop("topics_json"))
        data["warnings"] = json.loads(data.pop("warnings_json"))
        data["is_sample"] = bool(data["is_sample"])
        data["has_summary"] = bool(data["has_summary"])
        return data


def delete_document(doc_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM documents WHERE id = ?", (doc_id,))
        return cur.rowcount > 0


def save_summary(
    doc_id: str,
    engine_mode: str,
    model_name: str,
    fallback_note: Optional[str],
    data: dict[str, Any],
    created_at: str,
) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO summaries (document_id, engine_mode, model_name, fallback_note, data_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(document_id) DO UPDATE SET
                engine_mode = excluded.engine_mode,
                model_name = excluded.model_name,
                fallback_note = excluded.fallback_note,
                data_json = excluded.data_json,
                created_at = excluded.created_at
            """,
            (doc_id, engine_mode, model_name, fallback_note, json.dumps(data), created_at),
        )


def get_summary(doc_id: str) -> Optional[dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM summaries WHERE document_id = ?", (doc_id,)).fetchone()
        if not row:
            return None
        data = json.loads(row["data_json"])
        data["document_id"] = row["document_id"]
        data["engine_mode"] = row["engine_mode"]
        data["model_name"] = row["model_name"]
        data["fallback_note"] = row["fallback_note"]
        data["created_at"] = row["created_at"]
        return data


def save_quiz(quiz: dict[str, Any]) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO quizzes (
                id, document_id, title, quiz_type, target_topics_json,
                engine_mode, model_name, fallback_note, questions_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                quiz["id"],
                quiz["document_id"],
                quiz["title"],
                quiz["quiz_type"],
                json.dumps(quiz["target_topics"]),
                quiz["engine_mode"],
                quiz["model_name"],
                quiz.get("fallback_note"),
                json.dumps(quiz["questions"]),
                quiz["created_at"],
            ),
        )


def get_quiz(quiz_id: str) -> Optional[dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM quizzes WHERE id = ?", (quiz_id,)).fetchone()
        if not row:
            return None
        return {
            "id": row["id"],
            "document_id": row["document_id"],
            "title": row["title"],
            "quiz_type": row["quiz_type"],
            "target_topics": json.loads(row["target_topics_json"]),
            "engine_mode": row["engine_mode"],
            "model_name": row["model_name"],
            "fallback_note": row["fallback_note"],
            "questions": json.loads(row["questions_json"]),
            "created_at": row["created_at"],
        }


def list_quizzes(doc_id: str) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT
                q.id, q.document_id, q.title, q.quiz_type, q.target_topics_json,
                q.engine_mode, q.questions_json, q.created_at,
                (SELECT COUNT(*) FROM attempts a WHERE a.quiz_id = q.id) AS attempt_count,
                (SELECT MAX(a.percentage) FROM attempts a WHERE a.quiz_id = q.id) AS best_percentage
            FROM quizzes q
            WHERE q.document_id = ?
            ORDER BY q.created_at DESC, q.rowid DESC
            """,
            (doc_id,),
        ).fetchall()
        results: list[dict[str, Any]] = []
        for r in rows:
            questions = json.loads(r["questions_json"])
            results.append(
                {
                    "id": r["id"],
                    "document_id": r["document_id"],
                    "title": r["title"],
                    "quiz_type": r["quiz_type"],
                    "target_topics": json.loads(r["target_topics_json"]),
                    "question_count": len(questions),
                    "engine_mode": r["engine_mode"],
                    "attempt_count": r["attempt_count"],
                    "best_percentage": r["best_percentage"],
                    "created_at": r["created_at"],
                }
            )
        return results


def save_attempt(attempt: dict[str, Any]) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO attempts (
                id, quiz_id, document_id, answers_json, score, total, percentage,
                results_json, topic_breakdown_json, weak_topics_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                attempt["attempt_id"],
                attempt["quiz_id"],
                attempt["document_id"],
                json.dumps(attempt["answers"]),
                attempt["score"],
                attempt["total"],
                attempt["percentage"],
                json.dumps(attempt["results"]),
                json.dumps(attempt["topic_breakdown"]),
                json.dumps(attempt["weak_topics"]),
                attempt["created_at"],
            ),
        )


def get_attempt(attempt_id: str) -> Optional[dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            """
            SELECT a.*, q.title AS quiz_title, q.quiz_type AS quiz_type
            FROM attempts a
            JOIN quizzes q ON q.id = a.quiz_id
            WHERE a.id = ?
            """,
            (attempt_id,),
        ).fetchone()
        if not row:
            return None
        results = json.loads(row["results_json"])
        answered_count = sum(1 for r in results if not r.get("is_unanswered", False))
        return {
            "attempt_id": row["id"],
            "quiz_id": row["quiz_id"],
            "quiz_title": row["quiz_title"],
            "quiz_type": row["quiz_type"],
            "document_id": row["document_id"],
            "score": row["score"],
            "total": row["total"],
            "percentage": row["percentage"],
            "answered_count": answered_count,
            "unanswered_count": len(results) - answered_count,
            "results": results,
            "topic_breakdown": json.loads(row["topic_breakdown_json"]),
            "weak_topics": json.loads(row["weak_topics_json"]),
            "created_at": row["created_at"],
        }


def list_attempts_for_document(doc_id: str) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT a.*, q.title AS quiz_title, q.quiz_type AS quiz_type
            FROM attempts a
            JOIN quizzes q ON q.id = a.quiz_id
            WHERE a.document_id = ?
            ORDER BY a.created_at ASC, a.rowid ASC
            """,
            (doc_id,),
        ).fetchall()
        items: list[dict[str, Any]] = []
        for row in rows:
            items.append(
                {
                    "attempt_id": row["id"],
                    "quiz_id": row["quiz_id"],
                    "quiz_title": row["quiz_title"],
                    "quiz_type": row["quiz_type"],
                    "document_id": row["document_id"],
                    "score": row["score"],
                    "total": row["total"],
                    "percentage": row["percentage"],
                    "results": json.loads(row["results_json"]),
                    "topic_breakdown": json.loads(row["topic_breakdown_json"]),
                    "weak_topics": json.loads(row["weak_topics_json"]),
                    "created_at": row["created_at"],
                }
            )
        return items


def list_previous_question_prompts(doc_id: str) -> set[str]:
    """Return normalized question texts already asked for this document."""
    with get_conn() as conn:
        rows = conn.execute("SELECT questions_json FROM quizzes WHERE document_id = ?", (doc_id,)).fetchall()
        prompts: set[str] = set()
        for row in rows:
            for q in json.loads(row["questions_json"]):
                prompts.add(q.get("question", "").strip().lower())
        return prompts
