import csv
import io
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, selectinload

from app.auth import get_current_user
from app.database import get_db
from app.models import Employee, Program, User
from app.schemas import DashboardOut
from app.services.analytics import build_dashboard, evaluate_employee_status

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


def _load_user_programs(user_id: int, db: Session) -> list[Program]:
    return (
        db.query(Program)
        .filter(Program.owner_id == user_id)
        .options(
            selectinload(Program.checkpoints),
            selectinload(Program.employees).selectinload(Employee.attempts),
        )
        .all()
    )


@router.get("", response_model=DashboardOut)
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    programs = _load_user_programs(current_user.id, db)
    return build_dashboard(current_user, programs)


@router.get("/export")
def export_employees_csv(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    programs = _load_user_programs(current_user.id, db)
    status_labels = {
        "green": "По плану",
        "yellow": "Требует внимания",
        "red": "Риск ухода",
    }

    output = io.StringIO()
    # Разделитель ";" удобнее для русской локали Excel
    writer = csv.writer(output, delimiter=";")
    writer.writerow(
        [
            "ФИО",
            "Должность",
            "Программа адаптации",
            "Дата найма",
            "Дней в компании",
            "Пройдено этапов",
            "Всего этапов",
            "Средний балл (%)",
            "Статус риска",
            "Причина / Комментарий",
            "Слабые темы",
        ]
    )

    for prog in programs:
        for emp in prog.employees:
            st = evaluate_employee_status(emp)
            writer.writerow(
                [
                    st.full_name,
                    st.position,
                    st.program_title,
                    st.hire_date.isoformat(),
                    st.days_worked,
                    st.completed_checkpoints,
                    st.total_checkpoints,
                    st.avg_score if st.avg_score is not None else "Нет данных",
                    status_labels.get(st.risk_status, st.risk_status),
                    st.risk_reason,
                    ", ".join(st.weak_topics) if st.weak_topics else "Нет",
                ]
            )

    csv_bytes = ("\ufeff" + output.getvalue()).encode("utf-8")
    return StreamingResponse(
        io.BytesIO(csv_bytes),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="onboarding_report.csv"'
        },
    )