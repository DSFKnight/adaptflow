from collections import defaultdict
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Attempt, Checkpoint, Employee, Program
from app.schemas import (
    PortalCheckpointOut,
    PortalOverviewOut,
    QuestionFeedbackOut,
    QuestionPublicOut,
    QuizSubmitIn,
    QuizSubmitOut,
)
from app.services.analytics import get_latest_attempts_map, is_checkpoint_open

router = APIRouter(prefix="/api/pass", tags=["Employee Portal"])


def _get_employee_by_token(token: str, db: Session) -> Employee:
    employee = (
        db.query(Employee)
        .filter(Employee.access_token == token)
        .options(
            selectinload(Employee.program)
            .selectinload(Program.checkpoints)
            .selectinload(Checkpoint.questions),
            selectinload(Employee.attempts),
        )
        .first()
    )
    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Ссылка недействительна или сотрудник удален",
        )
    return employee


@router.get("/{token}", response_model=PortalOverviewOut)
def get_portal_overview(token: str, db: Session = Depends(get_db)):
    employee = _get_employee_by_token(token, db)
    days_worked = max(0, (date.today() - employee.hire_date).days)
    latest_attempts = get_latest_attempts_map(employee.attempts)

    cp_list: list[PortalCheckpointOut] = []
    for cp in sorted(employee.program.checkpoints, key=lambda c: c.day_number):
        att = latest_attempts.get(cp.id)
        open_now = is_checkpoint_open(cp, days_worked)

        if att and att.passed:
            cp_status = "passed"
        elif att and not att.passed:
            cp_status = "failed"
        elif open_now:
            cp_status = "available"
        else:
            cp_status = "locked"

        # Вопросы отдаем только если этап открыт и еще не сдан на проходной балл
        public_questions = (
            [QuestionPublicOut.model_validate(q) for q in cp.questions]
            if cp_status in ("available", "failed")
            else []
        )

        cp_list.append(
            PortalCheckpointOut(
                id=cp.id,
                title=cp.title,
                day_number=cp.day_number,
                passing_score=cp.passing_score,
                time_limit_minutes=cp.time_limit_minutes,
                questions_count=len(cp.questions),
                status=cp_status,
                last_score=att.score_percent if att else None,
                questions=public_questions,
            )
        )

    return PortalOverviewOut(
        employee_name=employee.full_name,
        position=employee.position,
        program_title=employee.program.title,
        days_worked=days_worked,
        checkpoints=cp_list,
    )


@router.post("/{token}/checkpoints/{checkpoint_id}/submit", response_model=QuizSubmitOut)
def submit_checkpoint(
    token: str,
    checkpoint_id: int,
    payload: QuizSubmitIn,
    db: Session = Depends(get_db),
):
    employee = _get_employee_by_token(token, db)
    checkpoint = next(
        (cp for cp in employee.program.checkpoints if cp.id == checkpoint_id),
        None,
    )
    if not checkpoint:
        raise HTTPException(status_code=404, detail="Этап не найден")

    days_worked = max(0, (date.today() - employee.hire_date).days)
    if not is_checkpoint_open(checkpoint, days_worked):
        raise HTTPException(status_code=403, detail="Этот этап ещё закрыт по сроку")

    questions = checkpoint.questions
    if not questions:
        raise HTTPException(status_code=400, detail="В этапе нет вопросов")

    correct_total = 0
    topic_stats: dict[str, list[int]] = defaultdict(list)
    feedback: list[QuestionFeedbackOut] = []

    for q in questions:
        selected = payload.answers.get(q.id)
        is_correct = selected is not None and selected == q.correct_index
        if is_correct:
            correct_total += 1
        topic_stats[q.topic].append(1 if is_correct else 0)
        feedback.append(
            QuestionFeedbackOut(
                question_id=q.id,
                text=q.text,
                selected_index=selected,
                correct_index=q.correct_index,
                is_correct=is_correct,
                explanation=q.explanation,
            )
        )

    score_percent = round((correct_total / len(questions)) * 100)
    passed = score_percent >= checkpoint.passing_score
    topic_breakdown = {
        topic: round((sum(vals) / len(vals)) * 100)
        for topic, vals in topic_stats.items()
    }

    attempt = Attempt(
        employee_id=employee.id,
        checkpoint_id=checkpoint.id,
        score_percent=score_percent,
        passed=passed,
        topic_breakdown=topic_breakdown,
    )
    db.add(attempt)
    db.commit()

    return QuizSubmitOut(
        score_percent=score_percent,
        passed=passed,
        passing_score=checkpoint.passing_score,
        topic_breakdown=topic_breakdown,
        feedback=feedback,
    )