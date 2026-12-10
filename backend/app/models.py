from datetime import date, datetime, timezone
from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(255))
    company_name: Mapped[str] = mapped_column(String(255), default="Моя компания")
    # Параметры компании для автоматического расчета ROI на дашборде
    avg_hire_cost: Mapped[int] = mapped_column(Integer, default=90000)
    mentor_hour_cost: Mapped[int] = mapped_column(Integer, default=1500)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    programs: Mapped[list["Program"]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )


class Program(Base):
    __tablename__ = "programs"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(255))
    department: Mapped[str] = mapped_column(String(120), default="Общий отдел")
    description: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    owner: Mapped["User"] = relationship(back_populates="programs")
    checkpoints: Mapped[list["Checkpoint"]] = relationship(
        back_populates="program",
        cascade="all, delete-orphan",
        order_by="Checkpoint.day_number",
    )
    employees: Mapped[list["Employee"]] = relationship(
        back_populates="program", cascade="all, delete-orphan"
    )


class Checkpoint(Base):
    __tablename__ = "checkpoints"

    id: Mapped[int] = mapped_column(primary_key=True)
    program_id: Mapped[int] = mapped_column(ForeignKey("programs.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(255))
    day_number: Mapped[int] = mapped_column(Integer)  # Например: 7, 30, 60, 90
    passing_score: Mapped[int] = mapped_column(Integer, default=75)
    time_limit_minutes: Mapped[int] = mapped_column(Integer, default=10)

    program: Mapped["Program"] = relationship(back_populates="checkpoints")
    questions: Mapped[list["Question"]] = relationship(
        back_populates="checkpoint", cascade="all, delete-orphan"
    )
    attempts: Mapped[list["Attempt"]] = relationship(
        back_populates="checkpoint", cascade="all, delete-orphan"
    )


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[int] = mapped_column(primary_key=True)
    checkpoint_id: Mapped[int] = mapped_column(
        ForeignKey("checkpoints.id", ondelete="CASCADE")
    )
    topic: Mapped[str] = mapped_column(String(120), default="Стандарты работы")
    text: Mapped[str] = mapped_column(Text)
    options: Mapped[list[str]] = mapped_column(JSON)
    correct_index: Mapped[int] = mapped_column(Integer)
    explanation: Mapped[str] = mapped_column(Text, default="")

    checkpoint: Mapped["Checkpoint"] = relationship(back_populates="questions")


class Employee(Base):
    __tablename__ = "employees"

    id: Mapped[int] = mapped_column(primary_key=True)
    program_id: Mapped[int] = mapped_column(ForeignKey("programs.id", ondelete="CASCADE"))
    full_name: Mapped[str] = mapped_column(String(255))
    position: Mapped[str] = mapped_column(String(255))
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    hire_date: Mapped[date] = mapped_column(Date)
    access_token: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    program: Mapped["Program"] = relationship(back_populates="employees")
    attempts: Mapped[list["Attempt"]] = relationship(
        back_populates="employee", cascade="all, delete-orphan"
    )


class Attempt(Base):
    __tablename__ = "attempts"

    id: Mapped[int] = mapped_column(primary_key=True)
    employee_id: Mapped[int] = mapped_column(ForeignKey("employees.id", ondelete="CASCADE"))
    checkpoint_id: Mapped[int] = mapped_column(
        ForeignKey("checkpoints.id", ondelete="CASCADE")
    )
    score_percent: Mapped[int] = mapped_column(Integer)
    passed: Mapped[bool] = mapped_column(Boolean)
    topic_breakdown: Mapped[dict[str, int]] = mapped_column(JSON, default=dict)
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now
    )

    employee: Mapped["Employee"] = relationship(back_populates="attempts")
    checkpoint: Mapped["Checkpoint"] = relationship(back_populates="attempts")