from datetime import date, datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- Auth & Company ROI Settings ---
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str
    company_name: str = "Моя компания"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class RoiSettingsUpdate(BaseModel):
    avg_hire_cost: int = Field(ge=0)
    mentor_hour_cost: int = Field(ge=0)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    full_name: str
    company_name: str
    avg_hire_cost: int
    mentor_hour_cost: int


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Questions ---
class QuestionCreate(BaseModel):
    topic: str = "Стандарты работы"
    text: str
    options: list[str] = Field(min_length=2, max_length=6)
    correct_index: int = Field(ge=0)
    explanation: str = ""


class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    topic: str
    text: str
    options: list[str]
    correct_index: int
    explanation: str


class QuestionPublicOut(BaseModel):
    """Версия вопроса для сотрудника — без правильного ответа."""
    model_config = ConfigDict(from_attributes=True)
    id: int
    topic: str
    text: str
    options: list[str]


# --- Checkpoints (7 / 30 / 60 / 90) ---
class CheckpointCreate(BaseModel):
    title: str
    day_number: int = Field(ge=1, le=365)
    passing_score: int = Field(default=75, ge=1, le=100)
    time_limit_minutes: int = Field(default=10, ge=1, le=120)


class CheckpointOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    day_number: int
    passing_score: int
    time_limit_minutes: int
    questions: list[QuestionOut] = []


# --- Programs ---
class ProgramCreate(BaseModel):
    title: str
    department: str = "Общий отдел"
    description: str = ""


class ProgramOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    department: str
    description: str
    created_at: datetime
    checkpoints: list[CheckpointOut] = []


# --- Employees & Risk ---
class EmployeeCreate(BaseModel):
    program_id: int
    full_name: str
    position: str
    email: EmailStr | None = None
    hire_date: date


class EmployeeStatusOut(BaseModel):
    id: int
    full_name: str
    position: str
    email: str | None
    hire_date: date
    days_worked: int
    program_id: int
    program_title: str
    access_token: str
    risk_status: str  # "green" | "yellow" | "red"
    risk_reason: str
    avg_score: int | None
    completed_checkpoints: int
    total_checkpoints: int
    weak_topics: list[str]


# --- Public Employee Portal ---
class PortalCheckpointOut(BaseModel):
    id: int
    title: str
    day_number: int
    passing_score: int
    time_limit_minutes: int
    questions_count: int
    status: str  # "passed" | "failed" | "available" | "locked"
    last_score: int | None = None
    questions: list[QuestionPublicOut] = []


class PortalOverviewOut(BaseModel):
    employee_name: str
    position: str
    program_title: str
    days_worked: int
    checkpoints: list[PortalCheckpointOut]


class QuizSubmitIn(BaseModel):
    answers: dict[int, int]  # {question_id: selected_option_index}


class QuestionFeedbackOut(BaseModel):
    question_id: int
    text: str
    selected_index: int | None
    correct_index: int
    is_correct: bool
    explanation: str


class QuizSubmitOut(BaseModel):
    score_percent: int
    passed: bool
    passing_score: int
    topic_breakdown: dict[str, int]
    feedback: list[QuestionFeedbackOut]


# --- Dashboard Analytics & ROI ---
class RiskDistributionOut(BaseModel):
    green: int
    yellow: int
    red: int


class TopicGapOut(BaseModel):
    topic: str
    avg_score: int


class ActivityItemOut(BaseModel):
    employee_name: str
    checkpoint_title: str
    score_percent: int
    passed: bool
    completed_at: datetime


class RoiMetricsOut(BaseModel):
    saved_mentor_hours: float
    mentor_savings_rub: int
    estimated_prevented_churn: int
    turnover_savings_rub: int
    total_savings_rub: int


class DashboardOut(BaseModel):
    total_employees: int
    total_programs: int
    avg_onboarding_score: int
    completion_rate: int
    risk_distribution: RiskDistributionOut
    topic_gaps: list[TopicGapOut]
    recent_activity: list[ActivityItemOut]
    roi_metrics: RoiMetricsOut