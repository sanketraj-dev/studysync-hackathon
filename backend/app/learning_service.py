"""Deterministic quiz scoring, weakness-based adaptive analysis, progress tracking & study planner."""
from __future__ import annotations

import math
import uuid
from datetime import date, timedelta
from typing import Any

from .schemas import (
    QuestionResult,
    StudyPlanDay,
    StudyPlanResponse,
    StudySession,
    TopicDelta,
    TopicPerformance,
    WeakTopicRecommendation,
)


def classify_accuracy(accuracy: float) -> str:
    if accuracy < 60.0:
        return "needs_focus"
    if accuracy < 80.0:
        return "review"
    return "strong"


def score_quiz_submission(quiz: dict[str, Any], submitted_answers: dict[str, int]) -> dict[str, Any]:
    """Deterministically score a quiz using application logic (never delegated to AI)."""
    questions = quiz["questions"]
    results: list[QuestionResult] = []
    topic_stats: dict[str, dict[str, int]] = {}
    score = 0
    answered_count = 0

    for q in questions:
        qid = q["id"]
        topic = q["topic"]
        correct_idx = int(q["correct_index"])
        raw_selected = submitted_answers.get(qid)

        if isinstance(raw_selected, int) and 0 <= raw_selected <= 3:
            selected_idx = raw_selected
            is_unanswered = False
            answered_count += 1
        else:
            selected_idx = None
            is_unanswered = True

        is_correct = (selected_idx is not None) and (selected_idx == correct_idx)
        if is_correct:
            score += 1

        bucket = topic_stats.setdefault(topic, {"correct": 0, "total": 0})
        bucket["total"] += 1
        if is_correct:
            bucket["correct"] += 1

        results.append(
            QuestionResult(
                question_id=qid,
                question=q["question"],
                options=q["options"],
                selected_index=selected_idx,
                correct_index=correct_idx,
                is_correct=is_correct,
                is_unanswered=is_unanswered,
                topic=topic,
                difficulty=q.get("difficulty", "medium"),
                explanation=q["explanation"],
                source_excerpt=q.get("source_excerpt", ""),
            )
        )

    total = len(questions)
    percentage = round((score / total) * 100.0, 1) if total > 0 else 0.0

    topic_breakdown: list[TopicPerformance] = []
    weak_topics: list[WeakTopicRecommendation] = []

    for topic, stats in topic_stats.items():
        acc = round((stats["correct"] / stats["total"]) * 100.0, 1) if stats["total"] > 0 else 0.0
        status = classify_accuracy(acc)
        topic_breakdown.append(
            TopicPerformance(
                topic=topic,
                correct=stats["correct"],
                total=stats["total"],
                accuracy=acc,
                status=status,
            )
        )
        if status in ("needs_focus", "review"):
            missed = stats["total"] - stats["correct"]
            priority = "high" if status == "needs_focus" else "medium"
            if status == "needs_focus":
                guidance = (
                    f"Missed {missed} of {stats['total']} question(s) on {topic} ({acc:.0f}% accuracy). "
                    "Re-read this section in the summary and attempt a focused re-quiz."
                )
            else:
                guidance = (
                    f"Solid start on {topic} ({acc:.0f}% accuracy), with {missed} question(s) missed. "
                    "A quick review and targeted check will help lock this topic in."
                )
            weak_topics.append(
                WeakTopicRecommendation(
                    topic=topic,
                    accuracy=acc,
                    priority=priority,
                    missed_count=missed,
                    total_count=stats["total"],
                    guidance=guidance,
                )
            )

    # Sort weakest topics first for clarity
    topic_breakdown.sort(key=lambda t: (t.accuracy, -t.total, t.topic))
    weak_topics.sort(key=lambda w: (0 if w.priority == "high" else 1, w.accuracy, -w.missed_count))

    return {
        "attempt_id": f"att-{uuid.uuid4().hex[:10]}",
        "quiz_id": quiz["id"],
        "document_id": quiz["document_id"],
        "answers": submitted_answers,
        "score": score,
        "total": total,
        "percentage": percentage,
        "answered_count": answered_count,
        "unanswered_count": total - answered_count,
        "results": [r.model_dump() for r in results],
        "topic_breakdown": [t.model_dump() for t in topic_breakdown],
        "weak_topics": [w.model_dump() for w in weak_topics],
    }


def compute_progress(document_id: str, attempts: list[dict[str, Any]]) -> dict[str, Any]:
    """Compare quiz attempts over time and calculate per-topic mastery deltas."""
    if not attempts:
        return {
            "document_id": document_id,
            "total_attempts": 0,
            "average_percentage": 0.0,
            "best_percentage": 0.0,
            "latest_percentage": None,
            "improvement_delta": None,
            "attempts": [],
            "topic_mastery": [],
            "recommended_focus_topics": [],
        }

    percentages = [float(a["percentage"]) for a in attempts]
    avg_pct = round(sum(percentages) / len(percentages), 1)
    best_pct = round(max(percentages), 1)
    latest_pct = round(percentages[-1], 1)
    improvement_delta = round(percentages[-1] - percentages[0], 1) if len(percentages) >= 2 else None

    # Track first and latest accuracy per topic across chronological attempts
    topic_history: dict[str, list[float]] = {}
    attempt_summaries = []
    for att in attempts:
        weak_names = [w["topic"] for w in att.get("weak_topics", [])]
        attempt_summaries.append(
            {
                "attempt_id": att["attempt_id"],
                "quiz_id": att["quiz_id"],
                "quiz_title": att["quiz_title"],
                "quiz_type": att["quiz_type"],
                "score": att["score"],
                "total": att["total"],
                "percentage": att["percentage"],
                "weak_topic_names": weak_names,
                "created_at": att["created_at"],
            }
        )
        for tb in att.get("topic_breakdown", []):
            topic_history.setdefault(tb["topic"], []).append(float(tb["accuracy"]))

    topic_mastery: list[TopicDelta] = []
    for topic, accs in topic_history.items():
        first_acc = round(accs[0], 1)
        last_acc = round(accs[-1], 1)
        delta = round(last_acc - first_acc, 1)
        topic_mastery.append(
            TopicDelta(
                topic=topic,
                first_accuracy=first_acc,
                latest_accuracy=last_acc,
                delta=delta,
                attempts_seen=len(accs),
                status=classify_accuracy(last_acc),
            )
        )

    topic_mastery.sort(key=lambda t: (t.latest_accuracy, t.topic))
    recommended_focus = [t.topic for t in topic_mastery if t.status in ("needs_focus", "review")]

    return {
        "document_id": document_id,
        "total_attempts": len(attempts),
        "average_percentage": avg_pct,
        "best_percentage": best_pct,
        "latest_percentage": latest_pct,
        "improvement_delta": improvement_delta,
        "attempts": list(reversed(attempt_summaries)),
        "topic_mastery": [t.model_dump() for t in topic_mastery],
        "recommended_focus_topics": recommended_focus,
    }


def generate_study_plan(
    document_id: str,
    exam_date_str: str,
    daily_minutes: int,
    available_topics: list[str],
    topic_mastery: list[dict[str, Any]],
) -> dict[str, Any]:
    """Generate a practical weakness-weighted revision schedule leading up to the exam."""
    try:
        exam_date = date.fromisoformat(exam_date_str)
    except ValueError as exc:
        raise ValueError("exam_date must be a valid YYYY-MM-DD date.") from exc

    today = date.today()
    raw_days = (exam_date - today).days
    if raw_days < 1:
        raise ValueError("Please pick an exam date at least 1 day in the future.")

    # Cap visible daily schedule at 14 days so it remains crisp and actionable
    plan_days_count = min(raw_days, 14)

    mastery_map: dict[str, float] = {m["topic"]: float(m["latest_accuracy"]) for m in topic_mastery}
    ordered_topics = list(available_topics) if available_topics else list(mastery_map.keys())
    if not ordered_topics:
        ordered_topics = ["Full Document Review"]

    # Sort topics weakest first (untested topics treated as medium 65%)
    weighted_topics: list[tuple[str, float, str, float]] = []
    for t in ordered_topics:
        acc = mastery_map.get(t)
        if acc is None:
            priority = "medium"
            weight = 1.4
        elif acc < 60:
            priority = "high"
            weight = 2.6
        elif acc < 80:
            priority = "medium"
            weight = 1.6
        else:
            priority = "low"
            weight = 0.9
        weighted_topics.append((t, acc if acc is not None else -1.0, priority, weight))

    weighted_topics.sort(key=lambda x: (x[1] if x[1] >= 0 else 65.0, -x[3], x[0]))

    # Build a queue of revision activities weighted by weakness
    activity_queue: list[tuple[str, str, str, float | None]] = []
    for topic, acc, priority, _ in weighted_topics:
        real_acc = acc if acc >= 0 else None
        if priority == "high":
            activity_queue.append((topic, "Deep summary review & key term notes", priority, real_acc))
            activity_queue.append((topic, "Focused re-quiz & mistake review", priority, real_acc))
        elif priority == "medium":
            activity_queue.append((topic, "Active recall review & practice questions", priority, real_acc))
        else:
            activity_queue.append((topic, "Quick confidence check & recap", priority, real_acc))

    days: list[StudyPlanDay] = []
    q_idx = 0
    total_planned = 0

    for day_offset in range(plan_days_count):
        cur_date = today + timedelta(days=day_offset)
        is_final_day = day_offset == plan_days_count - 1 and plan_days_count >= 2
        sessions: list[StudySession] = []

        if is_final_day:
            label = "Final Revision & Mock Check"
            if daily_minutes < 25:
                sessions.append(
                    StudySession(
                        topic="All High-Priority Topics" if any(w[2] == "high" for w in weighted_topics) else "Key Terms & Highlights",
                        duration_minutes=daily_minutes,
                        activity="Review weak-topic takeaways, key terms, and missed quiz explanations",
                        priority="high",
                    )
                )
            else:
                first_mins = round(daily_minutes * 0.45)
                sessions.append(
                    StudySession(
                        topic="All High-Priority Topics" if any(w[2] == "high" for w in weighted_topics) else "Key Terms & Highlights",
                        duration_minutes=first_mins,
                        activity="Skim key terms, weak-topic takeaways, and missed quiz explanations",
                        priority="high",
                    )
                )
                sessions.append(
                    StudySession(
                        topic="Full Practice Quiz",
                        duration_minutes=daily_minutes - first_mins,
                        activity="Attempt a timed full quiz to verify retention before exam day",
                        priority="medium",
                    )
                )
        else:
            label = "Foundation & Gap Repair" if day_offset < math.ceil(plan_days_count / 2) else "Practice & Reinforcement"
            slot_count = 1 if daily_minutes < 35 else (2 if daily_minutes < 95 else 3)
            base_mins = daily_minutes // slot_count
            remainder = daily_minutes - (base_mins * slot_count)
            for s_idx in range(slot_count):
                topic, activity, priority, real_acc = activity_queue[q_idx % len(activity_queue)]
                q_idx += 1
                mins = base_mins + (remainder if s_idx == 0 else 0)
                sessions.append(
                    StudySession(
                        topic=topic,
                        duration_minutes=mins,
                        activity=activity,
                        priority=priority,
                        current_accuracy=real_acc,
                    )
                )

        day_total = sum(s.duration_minutes for s in sessions)
        total_planned += day_total
        days.append(
            StudyPlanDay(
                day_number=day_offset + 1,
                date=cur_date.isoformat(),
                label=label,
                total_minutes=day_total,
                sessions=sessions,
            )
        )

    weak_count = sum(1 for w in weighted_topics if w[2] == "high")
    if weak_count > 0:
        focus_summary = (
            f"Prioritizes {weak_count} lower-scoring topic(s) early across your {plan_days_count}-day schedule, "
            "ending with a full review session."
        )
    elif mastery_map:
        focus_summary = (
            f"Balanced {plan_days_count}-day maintenance schedule reinforcing all topics based on your latest quiz scores."
        )
    else:
        focus_summary = (
            f"Initial {plan_days_count}-day study schedule across {len(ordered_topics)} document topics. "
            "Take a quiz to unlock weakness-weighted prioritization!"
        )

    return StudyPlanResponse(
        document_id=document_id,
        exam_date=exam_date.isoformat(),
        days_until_exam=raw_days,
        daily_minutes=daily_minutes,
        total_planned_minutes=total_planned,
        focus_summary=focus_summary,
        days=days,
    ).model_dump()
