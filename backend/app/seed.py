from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.models import Attempt, Checkpoint, Employee, Program, Question, User


def seed_demo_data(db: Session) -> None:
    if db.query(User).first():
        return

    user = User(
        email="hr@adaptflow.ru",
        password_hash=hash_password("demo123"),
        full_name="HR-менеджер (Демо)",
        company_name="Демо-компания",
        avg_hire_cost=90000,
        mentor_hour_cost=1500,
    )
    db.add(user)
    db.flush()

    program = Program(
        owner_id=user.id,
        title="Адаптация менеджера по продажам (30/60/90)",
        department="Отдел продаж",
        description="Контроль знаний продукта, работы в CRM, регламентов возврата и переговоров в первые 3 месяца работы.",
    )
    db.add(program)
    db.flush()

    cp7 = Checkpoint(
        program_id=program.id,
        title="Неделя 1: Базовые регламенты и CRM",
        day_number=7,
        passing_score=75,
        time_limit_minutes=10,
    )
    cp30 = Checkpoint(
        program_id=program.id,
        title="День 30: Продукт и работа с возражениями",
        day_number=30,
        passing_score=75,
        time_limit_minutes=12,
    )
    cp60 = Checkpoint(
        program_id=program.id,
        title="День 60: Самостоятельное ведение сделок",
        day_number=60,
        passing_score=80,
        time_limit_minutes=15,
    )
    cp90 = Checkpoint(
        program_id=program.id,
        title="День 90: Итоговая аттестация",
        day_number=90,
        passing_score=80,
        time_limit_minutes=15,
    )
    db.add_all([cp7, cp30, cp60, cp90])
    db.flush()

    questions = [
        # Этап 7 дней
        Question(
            checkpoint_id=cp7.id,
            topic="CRM и регламенты",
            text="В течение какого времени после входящей заявки необходимо перезвонить клиенту и зафиксировать контакт в CRM?",
            options=["В течение 15 минут", "До конца рабочего дня", "На следующий день утром", "После согласования с РОП"],
            correct_index=0,
            explanation="По стандарту компании первый звонок и фиксация лида в CRM выполняются в течение 15 минут.",
        ),
        Question(
            checkpoint_id=cp7.id,
            topic="Стандарты работы",
            text="Что нужно сделать перед отправкой коммерческого предложения клиенту?",
            options=[
                "Провести квалификацию (бюджет, потребность, ЛПР)",
                "Сразу дать максимальную скидку 15%",
                "Отправить общий прайс-лист без комментариев",
                "Перевести клиента в техподдержку",
            ],
            correct_index=0,
            explanation="Отправка КП без квалификации снижает конверсию в сделку.",
        ),
        Question(
            checkpoint_id=cp7.id,
            topic="CRM и регламенты",
            text="Какой статус в CRM ставится, если клиент попросил перезвонить через неделю?",
            options=[
                "«Отказ»",
                "«В работе» с обязательной задачей на дату звонка",
                "«Успешно закрыто»",
                "Карточку можно оставить без задач",
            ],
            correct_index=1,
            explanation="Ни одна активная карточка в CRM не должна оставаться без назначенной следующей задачи.",
        ),
        Question(
            checkpoint_id=cp7.id,
            topic="Безопасность данных",
            text="Можно ли выгружать базу контактов клиентов из CRM на личную флешку или отправлять в личный мессенджер?",
            options=[
                "Да, для работы из дома",
                "Да, если удалить файл через неделю",
                "Категорически запрещено политикой безопасности и 152-ФЗ",
                "Только по устному разрешению коллеги",
            ],
            correct_index=2,
            explanation="Выгрузка персональных данных за пределы корпоративного контура нарушает 152-ФЗ.",
        ),
        # Этап 30 дней
        Question(
            checkpoint_id=cp30.id,
            topic="Работа с клиентом",
            text="Клиент говорит: «У конкурентов дешевле на 10%». Какой первый шаг правильный?",
            options=[
                "Сразу согласовать скидку",
                "Уточнить состав предложения конкурента и показать ценность нашего сервиса/гарантий",
                "Сказать, что у конкурентов плохое качество",
                "Завершить разговор",
            ],
            correct_index=1,
            explanation="Сначала нужно выявить, сравнивает ли клиент сопоставимые условия и сервис.",
        ),
        Question(
            checkpoint_id=cp30.id,
            topic="Продукт",
            text="Какой срок гарантийного обслуживания включен в базовый тариф «Стандарт»?",
            options=["3 месяца", "6 месяцев", "12 месяцев", "Гарантия оплачивается отдельно"],
            correct_index=2,
            explanation="В тариф «Стандарт» по умолчанию включена 12-месячная поддержка.",
        ),
        Question(
            checkpoint_id=cp30.id,
            topic="Работа с клиентом",
            text="Как правильно завершить встречу или звонок при возражении «Я подумаю»?",
            options=[
                "Назначить конкретную дату и время следующего контакта и уточнить критерий решения",
                "Сказать «Хорошо, звоните сами»",
                "Отправлять письма каждый день",
                "Закрыть сделку как проигранную",
            ],
            correct_index=0,
            explanation="Договоренность о конкретном следующем шаге сохраняет контроль над сделкой.",
        ),
        Question(
            checkpoint_id=cp30.id,
            topic="Стандарты работы",
            text="Кто утверждает индивидуальную отсрочку платежа свыше 14 дней?",
            options=[
                "Менеджер самостоятельно",
                "Руководитель отдела продаж и финансовый контролер",
                "Маркетолог",
                "Любой старший менеджер",
            ],
            correct_index=1,
            explanation="Нестандартная отсрочка влияет на кассовый разрыв и требует согласования с РОП и финансами.",
        ),
        # Этап 60 дней
        Question(
            checkpoint_id=cp60.id,
            topic="Продукт",
            text="Какой пакет лучше предложить клиенту со штатом от 50 сотрудников и филиалами?",
            options=["Тариф «Старт»", "Тариф «Корпоративный» с выделенным менеджером", "Разовую консультацию", "Тестовый доступ без договора"],
            correct_index=1,
            explanation="Для сетевых компаний предназначен корпоративный тариф с SLA.",
        ),
        Question(
            checkpoint_id=cp60.id,
            topic="CRM и регламенты",
            text="Какие документы обязательны для перевода сделки в этап «Оплата счета»?",
            options=[
                "Только устное согласие в чате",
                "Карточка реквизитов, согласованный договор и выставленный счет в CRM",
                "Визитка клиента",
                "Отчет о звонке",
            ],
            correct_index=1,
            explanation="Бухгалтерия принимает сделки только с полным комплектом реквизитов и договором.",
        ),
        # Этап 90 дней
        Question(
            checkpoint_id=cp90.id,
            topic="Работа с клиентом",
            text="Что помогает повысить повторные продажи через 2 месяца после первой сделки?",
            options=[
                "Плановый звонок заботы и аудит использования продукта (upsell)",
                "Отправка спам-рассылки",
                "Ожидание обращения клиента при поломке",
                "Передача клиента в архив",
            ],
            correct_index=0,
            explanation="Проактивный сервис снижает отток и открывает допродажи.",
        ),
        Question(
            checkpoint_id=cp90.id,
            topic="Стандарты работы",
            text="Какой показатель является ключевым для прохождения испытательного срока на 90-й день?",
            options=[
                "Отсутствие просрочек по задачам и выполнение плана ввода в должность >= 80%",
                "Количество отправленных писем",
                "Участие в корпоративах",
                "Время прихода в офис",
            ],
            correct_index=0,
            explanation="Итоговая оценка строится на качестве воронки и соблюдении стандартов.",
        ),
    ]
    db.add_all(questions)
    db.flush()

    today = date.today()
    now = datetime.now(timezone.utc)

    # 5 сотрудников с разными сценариями (🟢, 🟢, 🟡, 🔴, и 🟢-новичок для живого демо)
    e1 = Employee(
        program_id=program.id,
        full_name="Сотрудник №1",
        position="Менеджер по продажам",
        email="employee1@example.com",
        hire_date=today - timedelta(days=65),
        access_token="demo-emp-1",
    )
    e2 = Employee(
        program_id=program.id,
        full_name="Сотрудник №2",
        position="Менеджер по продажам",
        email="employee2@example.com",
        hire_date=today - timedelta(days=34),
        access_token="demo-emp-2",
    )
    e3 = Employee(
        program_id=program.id,
        full_name="Сотрудник №3",
        position="Младший менеджер",
        email="employee3@example.com",
        hire_date=today - timedelta(days=36),
        access_token="demo-emp-3",
    )
    e4 = Employee(
        program_id=program.id,
        full_name="Сотрудник №4",
        position="Менеджер по продажам",
        email="employee4@example.com",
        hire_date=today - timedelta(days=40),
        access_token="demo-emp-4",
    )
    e5 = Employee(
        program_id=program.id,
        full_name="Сотрудник №5 (Стажёр)",
        position="Менеджер-стажёр",
        email="employee5@example.com",
        hire_date=today - timedelta(days=3),
        access_token="demo-emp-5",
    )
    db.add_all([e1, e2, e3, e4, e5])
    db.flush()

    attempts = [
        # Алексей: всё идеально (65 дней)
        Attempt(
            employee_id=e1.id,
            checkpoint_id=cp7.id,
            score_percent=100,
            passed=True,
            topic_breakdown={"CRM и регламенты": 100, "Стандарты работы": 100, "Безопасность данных": 100},
            completed_at=now - timedelta(days=58),
        ),
        Attempt(
            employee_id=e1.id,
            checkpoint_id=cp30.id,
            score_percent=100,
            passed=True,
            topic_breakdown={"Работа с клиентом": 100, "Продукт": 100, "Стандарты работы": 100},
            completed_at=now - timedelta(days=35),
        ),
        Attempt(
            employee_id=e1.id,
            checkpoint_id=cp60.id,
            score_percent=100,
            passed=True,
            topic_breakdown={"Продукт": 100, "CRM и регламенты": 100},
            completed_at=now - timedelta(days=4),
        ),
        # Мария: уверенно прошла 7 и 30 дней
        Attempt(
            employee_id=e2.id,
            checkpoint_id=cp7.id,
            score_percent=100,
            passed=True,
            topic_breakdown={"CRM и регламенты": 100, "Стандарты работы": 100, "Безопасность данных": 100},
            completed_at=now - timedelta(days=27),
        ),
        Attempt(
            employee_id=e2.id,
            checkpoint_id=cp30.id,
            score_percent=75,
            passed=True,
            topic_breakdown={"Работа с клиентом": 100, "Продукт": 100, "Стандарты работы": 0},
            completed_at=now - timedelta(days=3),
        ),
        # Дмитрий: сдал 7 дней, но на 30-м дне получил 50% (желтая зона)
        Attempt(
            employee_id=e3.id,
            checkpoint_id=cp7.id,
            score_percent=75,
            passed=True,
            topic_breakdown={"CRM и регламенты": 100, "Стандарты работы": 0, "Безопасность данных": 100},
            completed_at=now - timedelta(days=29),
        ),
        Attempt(
            employee_id=e3.id,
            checkpoint_id=cp30.id,
            score_percent=50,
            passed=False,
            topic_breakdown={"Работа с клиентом": 0, "Продукт": 100, "Стандарты работы": 100},
            completed_at=now - timedelta(days=2),
        ),
        # Ирина: сдала 7 дней, но просрочила 30-й день на 10 дней (красная зона)
        Attempt(
            employee_id=e4.id,
            checkpoint_id=cp7.id,
            score_percent=75,
            passed=True,
            topic_breakdown={"CRM и регламенты": 50, "Стандарты работы": 100, "Безопасность данных": 100},
            completed_at=now - timedelta(days=33),
        ),
    ]
    db.add_all(attempts)
    db.commit()