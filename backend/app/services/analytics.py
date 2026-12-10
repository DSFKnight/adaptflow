from collections import defaultdict
from datetime import date
from app.models import Attempt, Checkpoint, Employee, Program, User
from app.schemas import (
    ActivityItemOut,
    DashboardOut,
    EmployeeStatusOut,
    RiskDistributionOut,
    RoiMetricsOut,
    TopicGapOut,
)


def is_checkpoint_open(checkpoint: Checkpoint, days_worked: int) -> bool:
    """Первый этап (<= 7 дней) доступен с 1-го дня; остальные открываются за 3 дня до срока."""
    if checkpoint.day_number <= 7:
        return True
    return days_worked >= checkpoint.day_number - 3


def get_latest_attempts_map(attempts: list[Attempt]) -> dict[int, Attempt]:
    latest: dict[int, Attempt] = {}
    for attempt in sorted(attempts, key=lambda a: a.completed_at):
        latest[attempt.checkpoint_id] = attempt
    return latest


def evaluate_employee_status(
    employee: Employee, today: date | None = None
) -> EmployeeStatusOut:
    current_date = today or date.today()
    days_worked = max(0, (current_date - employee.hire_date).days)
    checkpoints = sorted(employee.program.checkpoints, key=lambda c: c.day_number)
    latest_attempts = get_latest_attempts_map(employee.attempts)

    completed_count = 0
    scores: list[int] = []
    topic_scores: dict[str, list[int]] = defaultdict(list)

    critical_fail = False
    has_failed = False
    max_overdue = 0
    overdue_title = ""

    for cp in checkpoints:
        att = latest_attempts.get(cp.id)
        if att:
            scores.append(att.score_percent)
            for topic, pct in (att.topic_breakdown or {}).items():
                topic_scores[topic].append(pct)
            if att.passed:
                completed_count += 1
            else:
                has_failed = True
                if att.score_percent < 50:
                    critical_fail = True
        else:
            # Если этап открыт и срок уже прошел
            if is_checkpoint_open(cp, days_worked) and days_worked > cp.day_number:
                overdue = days_worked - cp.day_number
                if overdue > max_overdue:
                    max_overdue = overdue
                    overdue_title = cp.title

    weak_topics = [
        topic
        for topic, vals in topic_scores.items()
        if (sum(vals) / len(vals)) < 70
    ]

    if critical_fail:
        risk_status = "red"
        risk_reason = "Критический балл на одном из этапов (< 50%)"
    elif max_overdue > 5:
        risk_status = "red"
        risk_reason = f"Просрочен этап «{overdue_title}» на {max_overdue} дн."
    elif has_failed:
        risk_status = "yellow"
        risk_reason = "Этап не сдан — требуется разбор с наставником"
    elif max_overdue >= 1:
        risk_status = "yellow"
        risk_reason = f"Задержка этапа «{overdue_title}» на {max_overdue} дн."
    else:
        risk_status = "green"
        if len(checkpoints) > 0 and completed_count == len(checkpoints):
            risk_reason = "Все этапы адаптации успешно пройдены"
        else:
            risk_reason = "Адаптация идёт по плану"

    avg_score = round(sum(scores) / len(scores)) if scores else None

    return EmployeeStatusOut(
        id=employee.id,
        full_name=employee.full_name,
        position=employee.position,
        email=employee.email,
        hire_date=employee.hire_date,
        days_worked=days_worked,
        program_id=employee.program_id,
        program_title=employee.program.title,
        access_token=employee.access_token,
        risk_status=risk_status,
        risk_reason=risk_reason,
        avg_score=avg_score,
        completed_checkpoints=completed_count,
        total_checkpoints=len(checkpoints),
        weak_topics=weak_topics,
    )


def build_dashboard(user: User, programs: list[Program]) -> DashboardOut:
    today = date.today()
    employees: list[Employee] = []
    for prog in programs:
        employees.extend(prog.employees)

    statuses = [evaluate_employee_status(emp, today=today) for emp in employees]

    risk_dist = RiskDistributionOut(
        green=sum(1 for s in statuses if s.risk_status == "green"),
        yellow=sum(1 for s in statuses if s.risk_status == "yellow"),
        red=sum(1 for s in statuses if s.risk_status == "red"),
    )

    scored = [s.avg_score for s in statuses if s.avg_score is not None]
    avg_onboarding_score = round(sum(scored) / len(scored)) if scored else 0

    # Расчет процента выполнения открытых (актуальных по сроку) этапов
    due_total = 0
    due_completed = 0
    all_attempts: list[Attempt] = []
    topic_agg: dict[str, list[int]] = defaultdict(list)

    for emp in employees:
        days_worked = max(0, (today - emp.hire_date).days)
        latest_map = get_latest_attempts_map(emp.attempts)
        for cp in emp.program.checkpoints:
            if is_checkpoint_open(cp, days_worked):
                due_total += 1
                att = latest_map.get(cp.id)
                if att and att.passed:
                    due_completed += 1
        for att in emp.attempts:
            all_attempts.append(att)
            for topic, pct in (att.topic_breakdown or {}).items():
                topic_agg[topic].append(pct)

    completion_rate = round((due_completed / due_total) * 100) if due_total > 0 else 0

    topic_gaps = sorted(
        [
            TopicGapOut(topic=t, avg_score=round(sum(vals) / len(vals)))
            for t, vals in topic_agg.items()
        ],
        key=lambda x: x.avg_score,
    )

    recent_attempts = sorted(
        all_attempts, key=lambda a: a.completed_at, reverse=True
    )[:10]
    recent_activity = [
        ActivityItemOut(
            employee_name=att.employee.full_name,
            checkpoint_title=att.checkpoint.title,
            score_percent=att.score_percent,
            passed=att.passed,
            completed_at=att.completed_at,
        )
        for att in recent_attempts
    ]

    # --- Экономический эффект (ROI) ---
    # 1. Каждый успешно пройденный этап экономит ~2.5 часа ручной проверки и разбора наставником
    total_passed_checkpoints = sum(s.completed_checkpoints for s in statuses)
    saved_mentor_hours = round(total_passed_checkpoints * 2.5, 1)
    mentor_savings_rub = int(saved_mentor_hours * user.mentor_hour_cost)

    # 2. Консервативная оценка снижения ранней текучести (~30% от сотрудников, успешно прошедших >= 2 этапов в зеленой зоне)
    green_progressed = sum(
        1 for s in statuses if s.completed_checkpoints >= 2 and s.risk_status == "green"
    )
    estimated_prevented_churn = (green_progressed * 30 + 50) // 100
    turnover_savings_rub = estimated_prevented_churn * user.avg_hire_cost

    roi_metrics = RoiMetricsOut(
        saved_mentor_hours=saved_mentor_hours,
        mentor_savings_rub=mentor_savings_rub,
        estimated_prevented_churn=estimated_prevented_churn,
        turnover_savings_rub=turnover_savings_rub,
        total_savings_rub=mentor_savings_rub + turnover_savings_rub,
    )

    return DashboardOut(
        total_employees=len(employees),
        total_programs=len(programs),
        avg_onboarding_score=avg_onboarding_score,
        completion_rate=completion_rate,
        risk_distribution=risk_dist,
        topic_gaps=topic_gaps,
        recent_activity=recent_activity,
        roi_metrics=roi_metrics,
    )