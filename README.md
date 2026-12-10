# AdaptFlow — Платформа контроля адаптации персонала (30/60/90) и оценки ROI

Веб-платформа для снижения ранней текучести кадров на испытательном сроке и автоматизации проверки знаний сотрудников без использования сторонних мессенджеров и платных LLM API.

## Ключевые возможности
- **Дашборд HR и калькулятор ROI:** мониторинг статусов штата (`По плану` / `Внимание` / `Риск ухода`), карта пробелов по компетенциям (Skill-Gap), расчет сэкономленного времени наставников и предотвращенных потерь от текучести.
- **Конструктор программ (7/30/60/90 дней):** настройка этапов адаптации, проходных порогов и базы проверочных вопросов.
- **Веб-портал сотрудника:** прохождение контрольных этапов по персональной ссылке в браузере с таймером и автоматическим разбором ошибок.
- **Экспорт аналитики:** выгрузка отчета по всем сотрудникам в CSV (с поддержкой кириллицы в Excel).

## Стек технологий
- **Backend:** Python 3.11+, FastAPI, SQLAlchemy 2.0, PostgreSQL / SQLite, PyJWT, bcrypt
- **Frontend:** React 18, TypeScript, Vite, TailwindCSS, Lucide Icons
- **Инфраструктура:** Docker, Docker Compose

## Быстрый локальный запуск

### 1. Backend
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
API и документация Swagger: http://localhost:8000/docs
```
### 2. Frontend
```bash
cd frontend
npm install
npm run dev
docker compose up --build
Веб-приложение: http://localhost:5173
```
### Запуск через Docker
```bash
docker compose up --build
```