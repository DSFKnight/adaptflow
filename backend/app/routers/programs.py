from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, selectinload

from app.auth import get_current_user
from app.database import get_db
from app.models import Checkpoint, Program, Question, User
from app.schemas import (
    CheckpointCreate,
    CheckpointOut,
    ProgramCreate,
    ProgramOut,
    QuestionCreate,
    QuestionOut,
)

router = APIRouter(prefix="/api/programs", tags=["Programs"])


@router.get("", response_model=list[ProgramOut])
def list_programs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(Program)
        .filter(Program.owner_id == current_user.id)
        .options(selectinload(Program.checkpoints).selectinload(Checkpoint.questions))
        .order_by(Program.created_at.desc())
        .all()
    )


@router.post("", response_model=ProgramOut, status_code=status.HTTP_201_CREATED)
def create_program(
    data: ProgramCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    program = Program(
        owner_id=current_user.id,
        title=data.title,
        department=data.department,
        description=data.description,
    )
    db.add(program)
    db.commit()
    db.refresh(program)
    return program


@router.delete("/{program_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_program(
    program_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    program = (
        db.query(Program)
        .filter(Program.id == program_id, Program.owner_id == current_user.id)
        .first()
    )
    if not program:
        raise HTTPException(status_code=404, detail="Программа не найдена")
    db.delete(program)
    db.commit()


@router.post(
    "/{program_id}/checkpoints",
    response_model=CheckpointOut,
    status_code=status.HTTP_201_CREATED,
)
def create_checkpoint(
    program_id: int,
    data: CheckpointCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    program = (
        db.query(Program)
        .filter(Program.id == program_id, Program.owner_id == current_user.id)
        .first()
    )
    if not program:
        raise HTTPException(status_code=404, detail="Программа не найдена")

    cp = Checkpoint(
        program_id=program.id,
        title=data.title,
        day_number=data.day_number,
        passing_score=data.passing_score,
        time_limit_minutes=data.time_limit_minutes,
    )
    db.add(cp)
    db.commit()
    db.refresh(cp)
    return cp


@router.delete("/checkpoints/{checkpoint_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_checkpoint(
    checkpoint_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cp = (
        db.query(Checkpoint)
        .join(Program)
        .filter(Checkpoint.id == checkpoint_id, Program.owner_id == current_user.id)
        .first()
    )
    if not cp:
        raise HTTPException(status_code=404, detail="Этап не найден")
    db.delete(cp)
    db.commit()


@router.post(
    "/checkpoints/{checkpoint_id}/questions",
    response_model=QuestionOut,
    status_code=status.HTTP_201_CREATED,
)
def create_question(
    checkpoint_id: int,
    data: QuestionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cp = (
        db.query(Checkpoint)
        .join(Program)
        .filter(Checkpoint.id == checkpoint_id, Program.owner_id == current_user.id)
        .first()
    )
    if not cp:
        raise HTTPException(status_code=404, detail="Этап не найден")
    if data.correct_index >= len(data.options):
        raise HTTPException(
            status_code=400,
            detail="Индекс правильного ответа выходит за пределы списка вариантов",
        )

    question = Question(
        checkpoint_id=cp.id,
        topic=data.topic,
        text=data.text,
        options=data.options,
        correct_index=data.correct_index,
        explanation=data.explanation,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    question_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Question)
        .join(Checkpoint)
        .join(Program)
        .filter(Question.id == question_id, Program.owner_id == current_user.id)
        .first()
    )
    if not q:
        raise HTTPException(status_code=404, detail="Вопрос не найден")
    db.delete(q)
    db.commit()