import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, selectinload

from app.auth import get_current_user
from app.database import get_db
from app.models import Employee, Program, User
from app.schemas import EmployeeCreate, EmployeeStatusOut
from app.services.analytics import evaluate_employee_status

router = APIRouter(prefix="/api/employees", tags=["Employees"])


@router.get("", response_model=list[EmployeeStatusOut])
def list_employees(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    employees = (
        db.query(Employee)
        .join(Program)
        .filter(Program.owner_id == current_user.id)
        .options(
            selectinload(Employee.program).selectinload(Program.checkpoints),
            selectinload(Employee.attempts),
        )
        .order_by(Employee.created_at.desc())
        .all()
    )
    return [evaluate_employee_status(emp) for emp in employees]


@router.post("", response_model=EmployeeStatusOut, status_code=status.HTTP_201_CREATED)
def create_employee(
    data: EmployeeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    program = (
        db.query(Program)
        .filter(Program.id == data.program_id, Program.owner_id == current_user.id)
        .options(selectinload(Program.checkpoints))
        .first()
    )
    if not program:
        raise HTTPException(status_code=404, detail="Программа адаптации не найдена")

    employee = Employee(
        program_id=program.id,
        full_name=data.full_name,
        position=data.position,
        email=data.email,
        hire_date=data.hire_date,
        access_token=secrets.token_urlsafe(8),
    )
    db.add(employee)
    db.commit()
    db.refresh(employee)

    # Перезагружаем связи для корректного расчета статуса
    employee = (
        db.query(Employee)
        .filter(Employee.id == employee.id)
        .options(
            selectinload(Employee.program).selectinload(Program.checkpoints),
            selectinload(Employee.attempts),
        )
        .first()
    )
    return evaluate_employee_status(employee)


@router.delete("/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_employee(
    employee_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    employee = (
        db.query(Employee)
        .join(Program)
        .filter(Employee.id == employee_id, Program.owner_id == current_user.id)
        .first()
    )
    if not employee:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")
    db.delete(employee)
    db.commit()