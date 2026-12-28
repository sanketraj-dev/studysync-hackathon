"""Pydantic schemas defining strict API and AI-output contracts."""
from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


class PageText(BaseModel):
    page: int
    char_count: int
    text: str


class CoachRequest(BaseModel):
    query: str = Field(min_length=1, max_length=300)
    attempt_id: Optional[str] = None


class DocumentListItem(BaseModel):
    id: str
    filename: str
    title: str
    file_size: int
    page_count: int
    word_count: int
    char_count: int
    is_sample: bool = False
    has_summary: bool = False
    quiz_count: int = 0
    attempt_count: int = 0
    latest_percentage: Optional[float] = None
    created_at: str


class DocumentDetail(DocumentListItem):
    extracted_preview: str
    source_pages: list[PageText] = Field(default_factory=list)
    headings: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    topics_detected: list[str] = Field(default_factory=list)


class SummarySection(BaseModel):
    heading: str = Field(..., min_length=1)
    overview: str = Field(..., min_length=1)
    key_points: list[str] = Field(..., min_length=1)
    source_excerpt: str = ""


class KeyTerm(BaseModel):
    term: str = Field(..., min_length=1)
    definition: str = Field(..., min_length=1)
    topic: str = "General"


class StudySummary(BaseModel):
    document_id: str
    title: str
    executive_summary: str
    sections: list[SummarySection]
    key_terms: list[KeyTerm] = Field(default_factory=list)
    topics: list[str] = Field(default_factory=list)
    engine_mode: Literal["gemini", "local"]
    model_name: str
    fallback_note: Optional[str] = None
    disclaimer: str = (
        "AI-generated summary grounded in your uploaded PDF. Always verify critical academic facts against your source notes."
    )
    created_at: str


class QuizQuestion(BaseModel):
    """Internal validated quiz question including the answer key."""

    id: str
    question: str = Field(..., min_length=8)
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str = Field(..., min_length=8)
    topic: str = Field(..., min_length=1)
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    source_excerpt: str = ""

    @field_validator("options")
    @classmethod
    def validate_unique_options(cls, value: list[str]) -> list[str]:
        cleaned = [opt.strip() for opt in value]
        if any(not opt for opt in cleaned):
            raise ValueError("Quiz options cannot be empty.")
        if len({opt.lower() for opt in cleaned}) != 4:
            raise ValueError("Quiz options must contain 4 distinct choices.")
        return cleaned

    @field_validator("question", "explanation", "topic")
    @classmethod
    def validate_non_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Field cannot be blank.")
        return stripped


class QuizQuestionPublic(BaseModel):
    """Quiz question sent to the client BEFORE submission (no answer key leaked)."""

    id: str
    question: str
    options: list[str]
    topic: str
    difficulty: Literal["easy", "medium", "hard"] = "medium"


class QuizPublicResponse(BaseModel):
    id: str
    document_id: str
    title: str
    quiz_type: Literal["full", "focused"]
    target_topics: list[str] = Field(default_factory=list)
    question_count: int
    engine_mode: Literal["gemini", "local"]
    model_name: str
    fallback_note: Optional[str] = None
    questions: list[QuizQuestionPublic]
    created_at: str


class QuizListItem(BaseModel):
    id: str
    document_id: str
    title: str
    quiz_type: Literal["full", "focused"]
    target_topics: list[str] = Field(default_factory=list)
    question_count: int
    engine_mode: Literal["gemini", "local"]
    attempt_count: int = 0
    best_percentage: Optional[float] = None
    created_at: str


class GenerateQuizRequest(BaseModel):
    num_questions: int = Field(default=8, ge=3, le=15)
    force_regenerate: bool = False


class FocusedQuizRequest(BaseModel):
    topics: Optional[list[str]] = None
    num_questions: int = Field(default=6, ge=2, le=12)
    attempt_id: Optional[str] = None


class QuizSubmission(BaseModel):
    answers: dict[str, int] = Field(default_factory=dict)

    @field_validator("answers")
    @classmethod
    def validate_answer_indices(cls, value: dict[str, int]) -> dict[str, int]:
        for qid, idx in value.items():
            if not isinstance(idx, int) or idx < 0 or idx > 3:
                raise ValueError(f"Answer index for '{qid}' must be between 0 and 3.")
        return value


class QuestionResult(BaseModel):
    question_id: str
    question: str
    options: list[str]
    selected_index: Optional[int] = None
    correct_index: int
    is_correct: bool
    is_unanswered: bool
    topic: str
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    explanation: str
    source_excerpt: str = ""


class TopicPerformance(BaseModel):
    topic: str
    correct: int
    total: int
    accuracy: float
    status: Literal["needs_focus", "review", "strong"]


class WeakTopicRecommendation(BaseModel):
    topic: str
    accuracy: float
    priority: Literal["high", "medium"]
    missed_count: int
    total_count: int
    guidance: str


class QuizAttemptResult(BaseModel):
    attempt_id: str
    quiz_id: str
    quiz_title: str
    quiz_type: Literal["full", "focused"]
    document_id: str
    score: int
    total: int
    percentage: float
    answered_count: int
    unanswered_count: int
    results: list[QuestionResult]
    topic_breakdown: list[TopicPerformance]
    weak_topics: list[WeakTopicRecommendation]
    guidance_note: str = (
        "These topic recommendations are study guidance based on this quiz attempt — not a formal diagnosis of ability."
    )
    created_at: str


class AttemptSummary(BaseModel):
    attempt_id: str
    quiz_id: str
    quiz_title: str
    quiz_type: Literal["full", "focused"]
    score: int
    total: int
    percentage: float
    weak_topic_names: list[str] = Field(default_factory=list)
    created_at: str


class TopicDelta(BaseModel):
    topic: str
    first_accuracy: float
    latest_accuracy: float
    delta: float
    attempts_seen: int
    status: Literal["needs_focus", "review", "strong"]


class ProgressResponse(BaseModel):
    document_id: str
    total_attempts: int
    average_percentage: float
    best_percentage: float
    latest_percentage: Optional[float] = None
    improvement_delta: Optional[float] = None
    attempts: list[AttemptSummary] = Field(default_factory=list)
    topic_mastery: list[TopicDelta] = Field(default_factory=list)
    recommended_focus_topics: list[str] = Field(default_factory=list)


class StudyPlanRequest(BaseModel):
    exam_date: str = Field(..., description="Target exam date in YYYY-MM-DD format")
    daily_minutes: int = Field(default=60, ge=15, le=480)


class StudySession(BaseModel):
    topic: str
    duration_minutes: int
    activity: str
    priority: Literal["high", "medium", "low"]
    current_accuracy: Optional[float] = None


class StudyPlanDay(BaseModel):
    day_number: int
    date: str
    label: str
    total_minutes: int
    sessions: list[StudySession]


class StudyPlanResponse(BaseModel):
    document_id: str
    exam_date: str
    days_until_exam: int
    daily_minutes: int
    total_planned_minutes: int
    focus_summary: str
    disclaimer: str = (
        "Generated as practical revision guidance prioritizing lower-scoring topics from your quiz history."
    )
    days: list[StudyPlanDay]
