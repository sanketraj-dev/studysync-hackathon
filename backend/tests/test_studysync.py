"""Comprehensive automated test suite for the StudySync backend API and adaptive learning engine."""
from __future__ import annotations

import json
import sys
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch

import pymupdf as fitz
import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app import ai_service, database as db, learning_service
from app.config import settings
from app.main import app


@pytest.fixture()
def client(tmp_path: Path, monkeypatch):
    """Create a fresh isolated SQLite DB per test and return a FastAPI TestClient."""
    test_db = tmp_path / "test_studysync.db"
    monkeypatch.setattr(settings, "database_path", test_db)
    monkeypatch.setattr(settings, "gemini_api_key", "")
    db.init_db(test_db)
    with TestClient(app) as tc:
        yield tc


def _make_text_pdf_bytes(title: str, sections: list[tuple[str, str]]) -> bytes:
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)
    y = 60
    page.insert_text((50, y), title, fontsize=18, fontname="helv")
    y += 36
    for heading, body in sections:
        page.insert_text((50, y), heading, fontsize=14, fontname="helv")
        y += 22
        rect = fitz.Rect(50, y, 545, y + 140)
        page.insert_textbox(rect, body, fontsize=10.5, fontname="helv", lineheight=1.35)
        y += 145
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def _make_scanned_pdf_bytes() -> bytes:
    tmp = fitz.open()
    p = tmp.new_page(width=400, height=400)
    p.insert_text((40, 100), "Image only scan", fontsize=16)
    img = p.get_pixmap(dpi=100).tobytes("png")
    tmp.close()

    doc = fitz.open()
    page = doc.new_page(width=400, height=400)
    page.insert_image(fitz.Rect(0, 0, 400, 400), stream=img)
    out = doc.tobytes()
    doc.close()
    return out


def _sample_valid_pdf() -> bytes:
    return _make_text_pdf_bytes(
        "Database Management Systems",
        [
            (
                "1. Relational Model",
                "A Relational Database is a collection of tables organized into rows and columns to model structured data. "
                "A Primary Key is a unique identifier for each record inside a relational table. "
                "A Foreign Key is an attribute that references the primary key of another table to maintain referential integrity. "
                "Normalization is the systematic process of decomposing tables to minimize redundancy and prevent update anomalies.",
            ),
            (
                "2. SQL Queries",
                "SQL is a declarative query language designed for defining, manipulating, and retrieving relational data. "
                "The SELECT statement fetches specific columns and rows based on filtering predicates. "
                "A JOIN clause combines rows from two or more tables based on a related column condition. "
                "An Index is a database data structure that speeds up read lookups at the cost of extra write overhead.",
            ),
            (
                "3. Transactions and ACID",
                "A Transaction is a logical unit of work that groups one or more database operations into an atomic sequence. "
                "Atomicity ensures that every operation in a transaction succeeds completely or rolls back entirely. "
                "Consistency guarantees that a transaction transitions the database from one valid state to another. "
                "Isolation prevents concurrent transactions from interfering with each other during execution. "
                "Durability ensures committed changes survive power failures using write-ahead logging.",
            ),
        ],
    )


def test_health_endpoint(client: TestClient):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["ai_mode"] == "local"
    assert "max_upload_mb" in data


def test_rejects_non_pdf_file(client: TestClient):
    resp = client.post(
        "/api/documents/upload",
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    assert resp.status_code == 400
    assert resp.json()["error"] == "INVALID_FILE_TYPE"


def test_rejects_spoofed_pdf_magic_bytes(client: TestClient):
    resp = client.post(
        "/api/documents/upload",
        files={"file": ("fake.pdf", b"not actually a pdf file", "application/pdf")},
    )
    assert resp.status_code == 400
    assert resp.json()["error"] == "CORRUPT_PDF"


def test_rejects_empty_file(client: TestClient):
    resp = client.post(
        "/api/documents/upload",
        files={"file": ("empty.pdf", b"", "application/pdf")},
    )
    assert resp.status_code == 400
    assert resp.json()["error"] == "EMPTY_FILE"


def test_detects_scanned_image_only_pdf(client: TestClient):
    scanned = _make_scanned_pdf_bytes()
    resp = client.post(
        "/api/documents/upload",
        files={"file": ("scanned_notes.pdf", scanned, "application/pdf")},
    )
    assert resp.status_code == 422
    assert resp.json()["error"] == "SCANNED_PDF"
    assert "scanned" in resp.json()["detail"].lower()


def test_detects_too_short_pdf(client: TestClient):
    short_pdf = _make_text_pdf_bytes("Tiny", [("Note", "Only a few words here.")])
    resp = client.post(
        "/api/documents/upload",
        files={"file": ("tiny.pdf", short_pdf, "application/pdf")},
    )
    assert resp.status_code == 422
    assert resp.json()["error"] == "INSUFFICIENT_TEXT"


def test_end_to_end_learning_loop(client: TestClient):
    # 1. Upload valid PDF
    pdf_bytes = _sample_valid_pdf()
    up = client.post(
        "/api/documents/upload",
        files={"file": ("dbms_unit1.pdf", pdf_bytes, "application/pdf")},
    )
    assert up.status_code == 201
    doc = up.json()
    doc_id = doc["id"]
    assert doc["page_count"] == 1
    assert doc["word_count"] > 120
    assert len(doc["headings"]) >= 3

    # 2. Generate structured summary
    sum_resp = client.post(f"/api/documents/{doc_id}/summary")
    assert sum_resp.status_code == 200
    summary = sum_resp.json()
    assert summary["engine_mode"] == "local"
    assert len(summary["sections"]) >= 2
    assert len(summary["key_terms"]) >= 3
    assert summary["executive_summary"]

    # Summary caching check
    sum_cached = client.get(f"/api/documents/{doc_id}/summary")
    assert sum_cached.status_code == 200
    assert sum_cached.json()["executive_summary"] == summary["executive_summary"]

    # 3. Generate quiz & verify answer key is NOT leaked in public payload
    quiz_resp = client.post(f"/api/documents/{doc_id}/quiz", json={"num_questions": 6})
    assert quiz_resp.status_code == 201
    public_quiz = quiz_resp.json()
    quiz_id = public_quiz["id"]
    assert public_quiz["question_count"] == 6
    for q in public_quiz["questions"]:
        assert len(q["options"]) == 4
        assert len({o.lower() for o in q["options"]}) == 4
        assert "correct_index" not in q
        assert "explanation" not in q

    # 4. Submit deliberately mixed answers to trigger weak-topic detection deterministically
    stored_quiz = db.get_quiz(quiz_id)
    assert stored_quiz is not None
    answers = {}
    expected_score = 0
    for idx, q in enumerate(stored_quiz["questions"]):
        if idx < 2:
            answers[q["id"]] = q["correct_index"]
            expected_score += 1
        elif idx < 5:
            # Pick a guaranteed wrong option
            answers[q["id"]] = (q["correct_index"] + 1) % 4
        # Leave last question unanswered to test unanswered handling

    sub_resp = client.post(f"/api/quizzes/{quiz_id}/submit", json={"answers": answers})
    assert sub_resp.status_code == 201
    att1 = sub_resp.json()
    assert att1["score"] == expected_score
    assert att1["total"] == 6
    assert att1["unanswered_count"] == 1
    assert att1["percentage"] == round((expected_score / 6) * 100.0, 1)
    assert len(att1["weak_topics"]) >= 1
    assert "not a formal diagnosis" in att1["guidance_note"].lower()

    # 5. Generate focused re-quiz targeting weak topics
    focus_resp = client.post(
        f"/api/documents/{doc_id}/quiz/focused",
        json={"attempt_id": att1["attempt_id"], "num_questions": 4},
    )
    assert focus_resp.status_code == 201
    focused_quiz = focus_resp.json()
    assert focused_quiz["quiz_type"] == "focused"
    assert len(focused_quiz["questions"]) >= 2

    # Score 100% on the focused re-quiz
    stored_focused = db.get_quiz(focused_quiz["id"])
    assert stored_focused is not None
    perfect_answers = {q["id"]: q["correct_index"] for q in stored_focused["questions"]}
    sub2 = client.post(f"/api/quizzes/{focused_quiz['id']}/submit", json={"answers": perfect_answers})
    assert sub2.status_code == 201
    assert sub2.json()["percentage"] == 100.0

    # 6. Check progress comparison shows positive improvement delta
    prog_resp = client.get(f"/api/documents/{doc_id}/progress")
    assert prog_resp.status_code == 200
    prog = prog_resp.json()
    assert prog["total_attempts"] == 2
    assert prog["best_percentage"] == 100.0
    assert prog["improvement_delta"] > 0

    # 7. Generate adaptive study plan
    future_date = (date.today() + timedelta(days=4)).isoformat()
    plan_resp = client.post(
        f"/api/documents/{doc_id}/study-plan",
        json={"exam_date": future_date, "daily_minutes": 60},
    )
    assert plan_resp.status_code == 200
    plan = plan_resp.json()
    assert len(plan["days"]) == 4
    assert plan["total_planned_minutes"] == 240

    # Past date must fail validation
    bad_plan = client.post(
        f"/api/documents/{doc_id}/study-plan",
        json={"exam_date": (date.today() - timedelta(days=1)).isoformat(), "daily_minutes": 60},
    )
    assert bad_plan.status_code == 400

    # Short daily study time (15m) must NEVER exceed daily_minutes on the final day
    short_plan = client.post(
        f"/api/documents/{doc_id}/study-plan",
        json={"exam_date": (date.today() + timedelta(days=14)).isoformat(), "daily_minutes": 15},
    )
    assert short_plan.status_code == 200
    assert short_plan.json()["total_planned_minutes"] == 14 * 15
    assert all(d["total_minutes"] == 15 for d in short_plan.json()["days"])

    # Invalid out-of-range answer index must fail strict schema validation with 422
    bad_sub = client.post(
        f"/api/quizzes/{quiz_id}/submit",
        json={"answers": {stored_quiz["questions"][0]["id"]: 99}},
    )
    assert bad_sub.status_code == 422

    # 8. Delete document & confirm cascading cleanup
    del_resp = client.delete(f"/api/documents/{doc_id}")
    assert del_resp.status_code == 200
    assert client.get(f"/api/documents/{doc_id}").status_code == 404
    assert client.get(f"/api/quizzes/{quiz_id}").status_code == 404
    assert client.get(f"/api/attempts/{att1['attempt_id']}").status_code == 404


def test_sample_documents_pipeline(client: TestClient):
    sample_dir = settings.sample_docs_dir
    if not (sample_dir / "computer_networks_chapter.pdf").exists():
        pytest.skip("Sample PDFs not yet generated.")

    ok_resp = client.post("/api/documents/sample/computer-networks")
    assert ok_resp.status_code == 201
    doc = ok_resp.json()
    assert doc["is_sample"] is True
    assert doc["page_count"] >= 2

    scan_resp = client.post("/api/documents/sample/scanned-demo")
    assert scan_resp.status_code == 422
    assert scan_resp.json()["error"] == "SCANNED_PDF"


def test_focused_quiz_covers_all_weak_topics_fairly(client: TestClient):
    """Regression test: when 5 weak topics are targeted in a 5+ question focused quiz, every topic gets covered."""
    sample_dir = settings.sample_docs_dir
    if not (sample_dir / "computer_networks_chapter.pdf").exists():
        pytest.skip("Sample PDFs not yet generated.")

    doc = client.post("/api/documents/sample/computer-networks").json()
    target_topics = doc["topics_detected"]
    assert len(target_topics) == 5

    focused = client.post(
        f"/api/documents/{doc['id']}/quiz/focused",
        json={"topics": target_topics, "num_questions": 6},
    )
    assert focused.status_code == 201
    questions = focused.json()["questions"]
    assert len(questions) == 6
    covered = {q["topic"] for q in questions}
    assert covered == set(target_topics), f"Expected all {target_topics} covered, got {covered}"


def test_gemini_validation_and_graceful_fallback(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "fake-test-key")
    valid_mock_payload = {
        "questions": [
            {
                "question": "What does Atomicity guarantee in ACID?",
                "options": ["All or nothing execution", "Encryption", "Faster reads", "UI formatting"],
                "correct_index": 0,
                "explanation": "Atomicity ensures all operations succeed or roll back together.",
                "topic": "Transactions",
                "difficulty": "easy",
                "source_excerpt": "Atomicity ensures that every operation succeeds.",
            },
            # Intentionally invalid question (duplicate options) — validator MUST drop it!
            {
                "question": "Invalid duplicate question?",
                "options": ["Same", "Same", "B", "C"],
                "correct_index": 0,
                "explanation": "Should be rejected by validator.",
                "topic": "Transactions",
            },
            {
                "question": "What speeds up read lookups in SQL?",
                "options": ["Firewall", "Index", "Router", "DHCP"],
                "correct_index": 1,
                "explanation": "An Index speeds up read lookups.",
                "topic": "SQL",
                "difficulty": "medium",
            },
        ]
    }
    with patch.object(ai_service, "_call_gemini_json", return_value=valid_mock_payload):
        qs, mode, _model, note = ai_service.generate_quiz(
            "DBMS", "Sample text", ["Transactions", "SQL"], num_questions=3
        )
        assert mode == "gemini"
        assert note is None
        assert len(qs) == 2  # Invalid duplicate question filtered out!

    # Now simulate Gemini API outage — must fall back cleanly to local engine
    with patch.object(ai_service, "_call_gemini_json", side_effect=RuntimeError("Quota exceeded")):
        text = (
            "TCP is a connection-oriented protocol that ensures reliable delivery. "
            "UDP is a connectionless protocol designed for low latency datagrams. "
            "DNS is a naming system that converts domain names into IP addresses. "
            "HTTP is an application protocol used by browsers to fetch web pages."
        )
        summary, mode, _model, note = ai_service.generate_summary("Networks", text, ["Transport", "Web"])
        assert mode == "local"
        assert note is not None and "offline" in note.lower()
        assert len(summary["sections"]) >= 1


def test_deterministic_scoring_unit():
    quiz = {
        "id": "q1",
        "document_id": "d1",
        "questions": [
            {
                "id": "a",
                "question": "Q1?",
                "options": ["1", "2", "3", "4"],
                "correct_index": 2,
                "explanation": "Option 3 is right.",
                "topic": "Alpha",
            },
            {
                "id": "b",
                "question": "Q2?",
                "options": ["1", "2", "3", "4"],
                "correct_index": 0,
                "explanation": "Option 1 is right.",
                "topic": "Beta",
            },
        ],
    }
    res = learning_service.score_quiz_submission(quiz, {"a": 2, "b": 3})
    assert res["score"] == 1
    assert res["total"] == 2
    assert res["percentage"] == 50.0
    assert res["weak_topics"][0]["topic"] == "Beta"
    assert res["weak_topics"][0]["priority"] == "high"


def test_coach_and_source_pages(client: TestClient):
    upload = client.post("/api/documents/upload", files={
        "file": ("notes.pdf", _sample_valid_pdf(), "application/pdf")})
    assert upload.status_code == 201
    doc = upload.json()
    assert doc["source_pages"][0]["page"] == 1
    assert "Primary Key" in doc["source_pages"][0]["text"]
    path = f"/api/documents/{doc['id']}/coach"
    assert client.post(path, json={"query": "Primary key"}).status_code == 503
    with patch.object(ai_service, "explain_with_coach", return_value={
        "explanation": "A primary key identifies a record.",
        "practice_prompt": "Name a primary key.", "source_excerpt": "", "page": None,
        "engine_mode": "gemini",
    }) as coach:
        response = client.post(path, json={"query": "Primary key"})
        assert response.status_code == 200
        assert response.json()["engine_mode"] == "gemini"
        assert coach.call_args.args[1][0]["page"] == 1
    assert client.post(path, json={"query": "Primary key", "attempt_id": "missing"}).status_code == 404
    assert client.post(path, json={"query": ""}).status_code == 422


def test_coach_rejects_unverified_source_quote(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    with patch.object(ai_service, "_call_gemini_json", return_value={
        "explanation": "A useful explanation.", "source_excerpt": "Invented source text",
        "practice_prompt": "Explain the concept.",
    }):
        result = ai_service.explain_with_coach("TCP", [{"page": 1, "text": "TCP is reliable."}], [])
    assert result["source_excerpt"] == ""
    assert result["page"] is None
