"""FastAPI application entry point for StudySync."""
from __future__ import annotations

import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import ai_service, database as db, learning_service
from .config import settings
from .pdf_service import PDFValidationError, validate_and_extract_pdf
from .schemas import (
    CoachRequest,
    DocumentDetail,
    DocumentListItem,
    FocusedQuizRequest,
    GenerateQuizRequest,
    ProgressResponse,
    QuizAttemptResult,
    QuizListItem,
    QuizPublicResponse,
    QuizQuestionPublic,
    QuizSubmission,
    StudyPlanRequest,
    StudyPlanResponse,
    StudySummary,
)



SAMPLE_REGISTRY: dict[str, str] = {
    "computer-networks": "computer_networks_chapter.pdf",
    "scanned-demo": "scanned_sample_demo.pdf",
}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db.init_db()
    yield


app = FastAPI(
    title="StudySync API",
    description="AI-Powered Personal Learning Assistant with Weakness-Based Adaptive Learning.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(PDFValidationError)
async def pdf_validation_handler(_request, exc: PDFValidationError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": exc.code, "detail": exc.message},
    )


def _to_public_quiz(quiz: dict[str, Any]) -> QuizPublicResponse:
    public_questions = [
        QuizQuestionPublic(
            id=q["id"],
            question=q["question"],
            options=q["options"],
            topic=q["topic"],
            difficulty=q.get("difficulty", "medium"),
        )
        for q in quiz["questions"]
    ]
    return QuizPublicResponse(
        id=quiz["id"],
        document_id=quiz["document_id"],
        title=quiz["title"],
        quiz_type=quiz["quiz_type"],
        target_topics=quiz["target_topics"],
        question_count=len(public_questions),
        engine_mode=quiz["engine_mode"],
        model_name=quiz["model_name"],
        fallback_note=quiz.get("fallback_note"),
        questions=public_questions,
        created_at=quiz["created_at"],
    )


def _format_clean_preview(raw_text: str, limit: int = 2400) -> str:
    """Collapse mid-sentence PDF line wraps while keeping paragraph breaks readable."""
    paragraphs: list[str] = []
    for block in raw_text.split("\n\n"):
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        if not lines:
            continue
        merged = " ".join(lines)
        paragraphs.append(merged)
    formatted = "\n\n".join(paragraphs)
    if len(formatted) > limit:
        return formatted[:limit].rsplit(" ", 1)[0] + "\n\n... [preview truncated — full extracted text is used for summaries and quizzes]"
    return formatted


def _to_doc_detail(doc: dict[str, Any]) -> DocumentDetail:
    preview = _format_clean_preview(doc["extracted_text"])
    return DocumentDetail(
        id=doc["id"],
        filename=doc["filename"],
        title=doc["title"],
        file_size=doc["file_size"],
        page_count=doc["page_count"],
        word_count=doc["word_count"],
        char_count=doc["char_count"],
        is_sample=doc["is_sample"],
        has_summary=doc["has_summary"],
        quiz_count=doc["quiz_count"],
        attempt_count=doc["attempt_count"],
        latest_percentage=doc["latest_percentage"],
        created_at=doc["created_at"],
        extracted_preview=preview,
        source_pages=doc.get("pages", []),
        headings=doc["headings"],
        warnings=doc["warnings"],
        topics_detected=doc["topics"],
    )


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "StudySync API",
        "ai_mode": settings.ai_mode,
        "gemini_model": settings.gemini_model if settings.gemini_api_key else None,
        "max_upload_mb": settings.max_upload_mb,
        "min_extracted_chars": settings.min_extracted_chars,
        "samples_available": sorted(
            sid for sid, fname in SAMPLE_REGISTRY.items() if (settings.sample_docs_dir / fname).exists()
        ),
    }


@app.post("/api/documents/upload", response_model=DocumentDetail, status_code=201)
async def upload_document(file: UploadFile = File(...)) -> DocumentDetail:
    content = await file.read()
    extracted = validate_and_extract_pdf(file.filename or "upload.pdf", content)

    doc_id = f"doc-{uuid.uuid4().hex[:10]}"
    record = {
        "id": doc_id,
        **extracted,
        "is_sample": False,
        "created_at": db.utc_now_iso(),
    }
    db.save_document(record)
    saved = db.get_document(doc_id)
    assert saved is not None
    return _to_doc_detail(saved)


@app.post("/api/documents/sample/{sample_id}", response_model=DocumentDetail, status_code=201)
def load_sample_document(sample_id: str) -> DocumentDetail:
    filename = SAMPLE_REGISTRY.get(sample_id)
    if not filename:
        raise HTTPException(status_code=404, detail=f"Unknown sample document '{sample_id}'.")

    sample_path: Path = settings.sample_docs_dir / filename
    if not sample_path.exists():
        raise HTTPException(status_code=404, detail=f"Sample PDF '{filename}' not found on server.")

    content = sample_path.read_bytes()
    # Intentionally pass sample PDFs through the EXACT same validation & extraction pipeline!
    extracted = validate_and_extract_pdf(filename, content)

    doc_id = f"doc-{uuid.uuid4().hex[:10]}"
    record = {
        "id": doc_id,
        **extracted,
        "is_sample": True,
        "created_at": db.utc_now_iso(),
    }
    db.save_document(record)
    saved = db.get_document(doc_id)
    assert saved is not None
    return _to_doc_detail(saved)


@app.get("/api/documents", response_model=list[DocumentListItem])
def list_documents() -> list[DocumentListItem]:
    rows = db.list_documents()
    return [
        DocumentListItem(
            **{
                **r,
                "is_sample": bool(r["is_sample"]),
                "has_summary": bool(r["has_summary"]),
            }
        )
        for r in rows
    ]


@app.get("/api/documents/{doc_id}", response_model=DocumentDetail)
def get_document(doc_id: str) -> DocumentDetail:
    doc = db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return _to_doc_detail(doc)


@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: str) -> dict[str, Any]:
    deleted = db.delete_document(doc_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    return {"deleted": True, "document_id": doc_id}


@app.post("/api/documents/{doc_id}/summary", response_model=StudySummary)
def create_or_get_summary(
    doc_id: str,
    force_regenerate: bool = Query(default=False),
) -> StudySummary:
    doc = db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    if not force_regenerate:
        cached = db.get_summary(doc_id)
        if cached:
            return StudySummary.model_validate(cached)

    summary_data, engine_mode, model_name, fallback_note = ai_service.generate_summary(
        title=doc["title"],
        text=doc["extracted_text"],
        headings=doc["topics"] or doc["headings"],
    )
    created_at = db.utc_now_iso()
    db.save_summary(doc_id, engine_mode, model_name, fallback_note, summary_data, created_at)
    saved = db.get_summary(doc_id)
    assert saved is not None
    return StudySummary.model_validate(saved)


@app.get("/api/documents/{doc_id}/summary", response_model=StudySummary)
def get_summary(doc_id: str) -> StudySummary:
    doc = db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    cached = db.get_summary(doc_id)
    if not cached:
        raise HTTPException(status_code=404, detail="Summary has not been generated yet for this document.")
    return StudySummary.model_validate(cached)


@app.post("/api/documents/{doc_id}/quiz", response_model=QuizPublicResponse, status_code=201)
def create_quiz(doc_id: str, req: GenerateQuizRequest = GenerateQuizRequest()) -> QuizPublicResponse:
    doc = db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    existing = db.list_quizzes(doc_id)
    full_quizzes = [q for q in existing if q["quiz_type"] == "full"]
    if not req.force_regenerate and full_quizzes:
        latest = db.get_quiz(full_quizzes[0]["id"])
        if latest and len(latest["questions"]) == req.num_questions:
            return _to_public_quiz(latest)

    exclude_prompts = db.list_previous_question_prompts(doc_id) if req.force_regenerate else None
    questions, engine_mode, model_name, fallback_note = ai_service.generate_quiz(
        title=doc["title"],
        text=doc["extracted_text"],
        headings=doc["topics"] or doc["headings"],
        num_questions=req.num_questions,
        exclude_prompts=exclude_prompts,
        seed_suffix=uuid.uuid4().hex[:6] if req.force_regenerate else "",
    )
    if not questions:
        raise HTTPException(
            status_code=422,
            detail="Could not generate valid quiz questions from this document's extracted text.",
        )

    quiz_number = len(full_quizzes) + 1
    quiz_record = {
        "id": f"quiz-{uuid.uuid4().hex[:10]}",
        "document_id": doc_id,
        "title": f"{doc['title']} — Practice Quiz #{quiz_number}" if quiz_number > 1 else f"{doc['title']} — Practice Quiz",
        "quiz_type": "full",
        "target_topics": list({q["topic"] for q in questions}),
        "engine_mode": engine_mode,
        "model_name": model_name,
        "fallback_note": fallback_note,
        "questions": questions,
        "created_at": db.utc_now_iso(),
    }
    db.save_quiz(quiz_record)
    return _to_public_quiz(quiz_record)


@app.post("/api/documents/{doc_id}/quiz/focused", response_model=QuizPublicResponse, status_code=201)
def create_focused_quiz(doc_id: str, req: FocusedQuizRequest = FocusedQuizRequest()) -> QuizPublicResponse:
    doc = db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    target_topics = [t.strip() for t in (req.topics or []) if t.strip()]

    # Automatically derive weakest topics from the referenced or latest attempt when not explicitly provided
    if not target_topics:
        if req.attempt_id:
            att = db.get_attempt(req.attempt_id)
            if att and att["document_id"] == doc_id:
                target_topics = [w["topic"] for w in att.get("weak_topics", [])]
        if not target_topics:
            attempts = db.list_attempts_for_document(doc_id)
            if attempts:
                progress = learning_service.compute_progress(doc_id, attempts)
                target_topics = progress.get("recommended_focus_topics", [])

    if not target_topics:
        raise HTTPException(
            status_code=400,
            detail="No weak topics detected yet. Complete a practice quiz first or select specific topics to focus on.",
        )

    exclude_prompts = db.list_previous_question_prompts(doc_id)
    questions, engine_mode, model_name, fallback_note = ai_service.generate_quiz(
        title=doc["title"],
        text=doc["extracted_text"],
        headings=doc["topics"] or doc["headings"],
        num_questions=req.num_questions,
        target_topics=target_topics,
        exclude_prompts=exclude_prompts,
        seed_suffix=f"focused-{uuid.uuid4().hex[:6]}",
    )
    if not questions:
        raise HTTPException(
            status_code=422,
            detail="Could not generate focused questions for the selected topics.",
        )

    label = ", ".join(target_topics[:2]) + (f" +{len(target_topics) - 2} more" if len(target_topics) > 2 else "")
    quiz_record = {
        "id": f"quiz-{uuid.uuid4().hex[:10]}",
        "document_id": doc_id,
        "title": f"Focused Re-Quiz: {label}",
        "quiz_type": "focused",
        "target_topics": target_topics,
        "engine_mode": engine_mode,
        "model_name": model_name,
        "fallback_note": fallback_note,
        "questions": questions,
        "created_at": db.utc_now_iso(),
    }
    db.save_quiz(quiz_record)
    return _to_public_quiz(quiz_record)


@app.get("/api/documents/{doc_id}/quizzes", response_model=list[QuizListItem])
def list_quizzes(doc_id: str) -> list[QuizListItem]:
    if not db.get_document(doc_id):
        raise HTTPException(status_code=404, detail="Document not found.")
    return [QuizListItem(**q) for q in db.list_quizzes(doc_id)]


@app.get("/api/quizzes/{quiz_id}", response_model=QuizPublicResponse)
def get_quiz(quiz_id: str) -> QuizPublicResponse:
    quiz = db.get_quiz(quiz_id)
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found.")
    return _to_public_quiz(quiz)


@app.post("/api/quizzes/{quiz_id}/submit", response_model=QuizAttemptResult, status_code=201)
def submit_quiz(quiz_id: str, submission: QuizSubmission) -> QuizAttemptResult:
    quiz = db.get_quiz(quiz_id)
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    scored = learning_service.score_quiz_submission(quiz, submission.answers)
    scored["created_at"] = db.utc_now_iso()
    db.save_attempt(scored)

    saved = db.get_attempt(scored["attempt_id"])
    assert saved is not None
    return QuizAttemptResult.model_validate(saved)


@app.get("/api/attempts/{attempt_id}", response_model=QuizAttemptResult)
def get_attempt(attempt_id: str) -> QuizAttemptResult:
    att = db.get_attempt(attempt_id)
    if not att:
        raise HTTPException(status_code=404, detail="Attempt not found.")
    return QuizAttemptResult.model_validate(att)


@app.get("/api/documents/{doc_id}/progress", response_model=ProgressResponse)
def get_progress(doc_id: str) -> ProgressResponse:
    if not db.get_document(doc_id):
        raise HTTPException(status_code=404, detail="Document not found.")
    attempts = db.list_attempts_for_document(doc_id)
    progress = learning_service.compute_progress(doc_id, attempts)
    return ProgressResponse.model_validate(progress)


@app.post("/api/documents/{doc_id}/coach")
def ask_coach(doc_id: str, req: CoachRequest) -> dict[str, Any]:
    doc = db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    missed = []
    if req.attempt_id:
        attempt = db.get_attempt(req.attempt_id)
        if not attempt or attempt["document_id"] != doc_id:
            raise HTTPException(status_code=404, detail="Attempt not found for this document.")
        missed = [r for r in attempt.get("results", []) if not r.get("is_correct")]
    try:
        return ai_service.explain_with_coach(req.query, doc["pages"], missed)
    except Exception:
        raise HTTPException(status_code=503, detail="AI coach unavailable. Use the local explanation.") from None


@app.post("/api/documents/{doc_id}/study-plan", response_model=StudyPlanResponse)
def create_study_plan(doc_id: str, req: StudyPlanRequest) -> StudyPlanResponse:
    doc = db.get_document(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    attempts = db.list_attempts_for_document(doc_id)
    progress = learning_service.compute_progress(doc_id, attempts)

    summary = db.get_summary(doc_id)
    topics = (summary or {}).get("topics") or doc["topics"] or doc["headings"] or [doc["title"]]

    try:
        plan = learning_service.generate_study_plan(
            document_id=doc_id,
            exam_date_str=req.exam_date,
            daily_minutes=req.daily_minutes,
            available_topics=topics,
            topic_mastery=progress.get("topic_mastery", []),
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return StudyPlanResponse.model_validate(plan)
