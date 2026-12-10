from datetime import date
import json
import urllib.error
import urllib.request

BASE_URL = "http://localhost:8000/api"


def request(method: str, path: str, body: dict | None = None, token: str | None = None):
    url = f"{BASE_URL}{path}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            raw = resp.read()
            content_type = resp.headers.get("Content-Type", "")
            if "application/json" in content_type and raw:
                return resp.status, json.loads(raw.decode("utf-8"))
            return resp.status, raw
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="ignore")
        return e.code, raw


def main():
    print("1. Проверка /health...")
    code, res = request("GET", "/health")
    assert code == 200 and res == {"status": "ok"}, f"Ошибка health: {code} {res}"

    print("2. Проверка защиты авторизации (неверный пароль -> 401)...")
    code, _ = request("POST", "/auth/login", {"email": "hr@adaptflow.ru", "password": "wrong"})
    assert code == 401, f"Ожидался код 401, получено: {code}"

    print("3. Вход под демо-HR (hr@adaptflow.ru)...")
    code, auth = request("POST", "/auth/login", {"email": "hr@adaptflow.ru", "password": "demo123"})
    assert code == 200 and "access_token" in auth, f"Ошибка входа: {code} {auth}"
    hr_token = auth["access_token"]

    print("4. Чтение исходного дашборда (проверка seed-данных в БД)...")
    code, dash_before = request("GET", "/dashboard", token=hr_token)
    assert code == 200 and dash_before["total_employees"] >= 5, f"Нет демо-данных: {dash_before}"
    hours_before = dash_before["roi_metrics"]["saved_mentor_hours"]

    print("5. Запись в БД: создание программы, этапа и вопросов...")
    code, prog = request(
        "POST",
        "/programs",
        {"title": "AUTO_TEST_PROGRAM", "department": "QA", "description": "Проверка БД"},
        token=hr_token,
    )
    assert code == 201, f"Не создана программа: {code} {prog}"
    prog_id = prog["id"]

    try:
        code, cp = request(
            "POST",
            f"/programs/{prog_id}/checkpoints",
            {"title": "Этап 7", "day_number": 7, "passing_score": 75, "time_limit_minutes": 10},
            token=hr_token,
        )
        assert code == 201, f"Не создан этап: {code} {cp}"
        cp_id = cp["id"]

        code, q1 = request(
            "POST",
            f"/programs/checkpoints/{cp_id}/questions",
            {
                "topic": "Логика",
                "text": "2 + 2 = ?",
                "options": ["4", "5"],
                "correct_index": 0,
                "explanation": "Базовая арифметика",
            },
            token=hr_token,
        )
        assert code == 201
        code, q2 = request(
            "POST",
            f"/programs/checkpoints/{cp_id}/questions",
            {
                "topic": "Стандарты",
                "text": "Столица РФ?",
                "options": ["Тула", "Москва"],
                "correct_index": 1,
                "explanation": "Москва",
            },
            token=hr_token,
        )
        assert code == 201

        print("6. Создание тестового сотрудника...")
        code, emp = request(
            "POST",
            "/employees",
            {
                "program_id": prog_id,
                "full_name": "Тестов Тест Тестович",
                "position": "Тестировщик",
                "hire_date": date.today().isoformat(),
            },
            token=hr_token,
        )
        assert code == 201, f"Не создан сотрудник: {code} {emp}"
        emp_token = emp["access_token"]
        emp_id = emp["id"]

        print("7. Проверка портала сотрудника и сокрытия ответов...")
        code, portal = request("GET", f"/pass/{emp_token}")
        assert code == 200
        questions = portal["checkpoints"][0]["questions"]
        assert len(questions) == 2
        assert "correct_index" not in questions[0], "Утечка правильного ответа в API!"

        print("8. Отправка провального теста (50%) -> проверка статуса yellow...")
        code, fail_res = request(
            "POST",
            f"/pass/{emp_token}/checkpoints/{cp_id}/submit",
            {"answers": {str(q1["id"]): 0, str(q2["id"]): 0}},
        )
        assert code == 200 and fail_res["score_percent"] == 50 and fail_res["passed"] is False

        code, employees = request("GET", "/employees", token=hr_token)
        test_emp = next(e for e in employees if e["id"] == emp_id)
        assert test_emp["risk_status"] == "yellow", f"Ожидался yellow, получено: {test_emp['risk_status']}"

        print("9. Пересдача теста на 100% -> проверка статуса green и пересчета ROI...")
        code, pass_res = request(
            "POST",
            f"/pass/{emp_token}/checkpoints/{cp_id}/submit",
            {"answers": {str(q1["id"]): 0, str(q2["id"]): 1}},
        )
        assert code == 200 and pass_res["score_percent"] == 100 and pass_res["passed"] is True

        code, dash_after = request("GET", "/dashboard", token=hr_token)
        hours_after = dash_after["roi_metrics"]["saved_mentor_hours"]
        assert hours_after == hours_before + 2.5, (
            f"ROI не пересчитался: было {hours_before}, стало {hours_after}"
        )

        print("10. Проверка выгрузки CSV-отчета...")
        code, csv_raw = request("GET", "/dashboard/export", token=hr_token)
        assert code == 200
        csv_text = csv_raw.decode("utf-8-sig")
        assert "Тестов Тест Тестович" in csv_text, "Сотрудник не попал в CSV-выгрузку!"

    finally:
        print("11. Очистка тестовых данных и проверка отката...")
        code, _ = request("DELETE", f"/programs/{prog_id}", token=hr_token)
        assert code == 204, f"Ошибка удаления тестовой программы: {code}"

    code, dash_final = request("GET", "/dashboard", token=hr_token)
    assert dash_final["roi_metrics"]["saved_mentor_hours"] == hours_before
    print("\n✅ ВСЕ 11 ПРОВЕРОК ПРОЙДЕНЫ УСПЕШНО! База, логика и расчеты работают корректно.")


if __name__ == "__main__":
    main()