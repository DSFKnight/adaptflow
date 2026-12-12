import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import { api } from "../api/client";
import type { DashboardData, EmployeeStatus, User } from "../types";

interface DashboardPageProps {
  user: User;
  onUserUpdate: (user: User) => void;
}

const ROI_PRESETS = [
  { label: "Кофейня / ПВЗ", hire: 45000, hour: 800 },
  { label: "Продажи / Ритейл", hire: 90000, hour: 1500 },
  { label: "IT / Финтех", hire: 220000, hour: 3000 },
];

const formatRub = (val: number) =>
  new Intl.NumberFormat("ru-RU").format(val) + " ₽";

export function DashboardPage({ user, onUserUpdate }: DashboardPageProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [attentionList, setAttentionList] = useState<EmployeeStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hireCost, setHireCost] = useState(String(user.avg_hire_cost));
  const [hourCost, setHourCost] = useState(String(user.mentor_hour_cost));
  const [savingRoi, setSavingRoi] = useState(false);
  const [roiSaved, setRoiSaved] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copiedEmpId, setCopiedEmpId] = useState<number | null>(null);

  useEffect(() => {
    setHireCost(String(user.avg_hire_cost));
    setHourCost(String(user.mentor_hour_cost));
  }, [user.avg_hire_cost, user.mentor_hour_cost]);

  const loadDashboard = async (silent = false) => {
    if (silent) setRefreshing(true);
    try {
      const [dashRes, empsRes] = await Promise.all([
        api.getDashboard(),
        api.getEmployees(),
      ]);
      setData(dashRes);
      const risky = empsRes
        .filter((e) => e.risk_status === "red" || e.risk_status === "yellow")
        .sort((a, b) =>
          a.risk_status === b.risk_status ? 0 : a.risk_status === "red" ? -1 : 1
        );
      setAttentionList(risky);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const applyRoiValues = async (hire: number, hour: number) => {
    setSavingRoi(true);
    setRoiSaved(false);
    try {
      const updated = await api.updateRoiSettings(
        Math.max(0, hire),
        Math.max(0, hour)
      );
      onUserUpdate(updated);
      await loadDashboard(true);
      setRoiSaved(true);
      setTimeout(() => setRoiSaved(false), 2500);
    } finally {
      setSavingRoi(false);
    }
  };

  const handleSaveRoi = () => {
    applyRoiValues(Number(hireCost) || 0, Number(hourCost) || 0);
  };

  const handlePreset = (hire: number, hour: number) => {
    setHireCost(String(hire));
    setHourCost(String(hour));
    applyRoiValues(hire, hour);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await api.downloadCsvReport();
    } finally {
      setExporting(false);
    }
  };

  const handleCopyReminder = async (emp: EmployeeStatus) => {
    const url = `${window.location.origin}/pass/${emp.access_token}`;
    const text = `Здравствуйте, ${emp.full_name}! Просим пройти контрольный этап адаптации в системе AdaptFlow. Ваша персональная ссылка: ${url}`;
    await navigator.clipboard.writeText(text);
    setCopiedEmpId(emp.id);
    setTimeout(() => setCopiedEmpId(null), 2000);
  };

  if (loading || !data) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Загрузка аналитики...
      </div>
    );
  }

  const { green, yellow, red } = data.risk_distribution;
  const totalRisk = green + yellow + red;
  const radius = 56;
  const circ = 2 * Math.PI * radius;
  const greenLen = totalRisk ? (green / totalRisk) * circ : 0;
  const yellowLen = totalRisk ? (yellow / totalRisk) * circ : 0;
  const redLen = totalRisk ? (red / totalRisk) * circ : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Аналитика адаптации и ROI
          </h1>
          <p className="text-sm text-slate-500">
            Мониторинг прохождения этапов 7 / 30 / 60 / 90 дней и экономический
            эффект
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 text-slate-500 ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            Обновить
          </button>

          <button
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-indigo-600" />
            {exporting ? "Выгрузка..." : "Скачать отчет (CSV / Excel)"}
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase">
              Новых сотрудников
            </span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {data.total_employees}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Программ адаптации: {data.total_programs}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase">
              Выполнение в срок
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {data.completion_rate}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            От открытых по сроку этапов
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium uppercase">Средний балл</span>
            <Award className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {data.avg_onboarding_score}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Средняя оценка по тестам
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-600 p-5 text-white shadow-sm">
          <div className="flex items-center justify-between text-indigo-100">
            <span className="text-xs font-medium uppercase">
              Экономический эффект
            </span>
            <TrendingUp className="h-4 w-4 text-indigo-100" />
          </div>
          <div className="mt-2 text-3xl font-bold">
            {formatRub(data.roi_metrics.total_savings_rub)}
          </div>
          <div className="mt-1 text-xs text-indigo-100">
            Время наставников + удержание
          </div>
        </div>
      </div>

      {/* ROI Interactive Panel */}
      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-white to-emerald-50/50 p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Калькулятор экономического эффекта (ROI)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-slate-500">Пресет:</span>
            {ROI_PRESETS.map((p) => {
              const active =
                Number(hireCost) === p.hire && Number(hourCost) === p.hour;
              return (
                <button
                  key={p.label}
                  type="button"
                  disabled={savingRoi}
                  onClick={() => handlePreset(p.hire, p.hour)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">
                Сэкономлено времени наставников
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {data.roi_metrics.saved_mentor_hours} ч
              </div>
              <div className="mt-1 text-xs font-medium text-emerald-700">
                +{formatRub(data.roi_metrics.mentor_savings_rub)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">
                Предотвращено ранних увольнений
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {data.roi_metrics.estimated_prevented_churn} чел.
              </div>
              <div className="mt-1 text-xs font-medium text-emerald-700">
                +{formatRub(data.roi_metrics.turnover_savings_rub)}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="text-xs text-emerald-800">Итого экономия</div>
              <div className="mt-1 text-xl font-bold text-emerald-900">
                {formatRub(data.roi_metrics.total_savings_rub)}
              </div>
              <div className="mt-1 text-xs text-emerald-700">
                По текущим данным штата
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Стоимость найма (₽)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={hireCost}
                  onChange={(e) => setHireCost(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Час наставника (₽)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={hourCost}
                  onChange={(e) => setHourCost(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-emerald-600">
                {roiSaved ? "Сохранено и пересчитано" : ""}
              </span>
              <button
                onClick={handleSaveRoi}
                disabled={savingRoi}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingRoi ? "Сохранение..." : "Пересчитать ROI"}
              </button>
            </div>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-slate-500">
          Методика расчёта: 2,5 ч экономии наставника за каждый сданный этап ×
          ставка часа + ~30% снижения раннего оттока среди сотрудников, успешно
          прошедших 2+ этапов × стоимость найма.
        </p>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* SVG Donut Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Статус адаптации штата
          </h2>
          <p className="mb-5 text-xs text-slate-500">
            Распределение новых сотрудников по уровню риска срыва срока
          </p>

          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <svg className="h-40 w-40 -rotate-90" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="18"
                />
                {totalRisk > 0 && (
                  <>
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="18"
                      strokeDasharray={`${greenLen} ${circ}`}
                      strokeDashoffset={0}
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="18"
                      strokeDasharray={`${yellowLen} ${circ}`}
                      strokeDashoffset={-greenLen}
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="18"
                      strokeDasharray={`${redLen} ${circ}`}
                      strokeDashoffset={-(greenLen + yellowLen)}
                    />
                  </>
                )}
              </svg>
              <div className="absolute text-center">
                <div className="text-2xl font-bold text-slate-900">
                  {totalRisk}
                </div>
                <div className="text-[11px] text-slate-500">всего</div>
              </div>
            </div>

            <div className="w-full space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-emerald-500" />
                  <span className="text-sm font-medium text-slate-800">
                    По плану
                  </span>
                </div>
                <span className="text-sm font-bold text-emerald-700">
                  {green} чел.
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-amber-50/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-amber-500" />
                  <span className="text-sm font-medium text-slate-800">
                    Требует внимания
                  </span>
                </div>
                <span className="text-sm font-bold text-amber-700">
                  {yellow} чел.
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-rose-50/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="h-3 w-3 rounded-full bg-rose-500" />
                  <span className="text-sm font-medium text-slate-800">
                    Риск ухода
                  </span>
                </div>
                <span className="text-sm font-bold text-rose-700">
                  {red} чел.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Topic Gaps */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Проблемные темы (Skill-Gap)
          </h2>
          <p className="mb-5 text-xs text-slate-500">
            Средний балл по компетенциям — темы вверху требуют доработки
            обучения
          </p>

          {data.topic_gaps.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Пока нет пройденных этапов для анализа тем
            </div>
          ) : (
            <div className="space-y-4">
              {data.topic_gaps.map((item) => {
                const barColor =
                  item.avg_score < 60
                    ? "bg-rose-500"
                    : item.avg_score < 75
                    ? "bg-amber-500"
                    : "bg-emerald-500";
                return (
                  <div key={item.topic}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">
                        {item.topic}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {item.avg_score}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${item.avg_score}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Требуют внимания прямо сейчас */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-rose-500" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Требуют внимания прямо сейчас
              </h2>
              <p className="text-xs text-slate-500">
                Сотрудники из красной и жёлтой зон, которым нужна поддержка
                наставника
              </p>
            </div>
          </div>

          <Link
            to="/employees"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Все сотрудники
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {attentionList.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            Все сотрудники проходят адаптацию по плану — критических рисков
            сейчас нет.
          </div>
        ) : (
          <div className="space-y-3">
            {attentionList.map((emp) => {
              const isRed = emp.risk_status === "red";
              return (
                <div
                  key={emp.id}
                  className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${
                    isRed
                      ? "border-rose-200 bg-rose-50/40"
                      : "border-amber-200 bg-amber-50/40"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isRed
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {isRed ? "Риск ухода" : "Внимание"}
                      </span>
                      <span className="font-bold text-slate-900">
                        {emp.full_name}
                      </span>
                      <span className="text-xs text-slate-500">
                        {emp.position} • {emp.days_worked}-й день
                      </span>
                    </div>

                    <div className="text-sm text-slate-700">
                      {emp.risk_reason}
                    </div>

                    {emp.weak_topics.length > 0 && (
                      <div className="text-xs font-medium text-rose-600">
                        Слабые темы: {emp.weak_topics.join(", ")}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => handleCopyReminder(emp)}
                      title="Скопировать текст напоминания со ссылкой для отправки сотруднику"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      {copiedEmpId === emp.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Скопировано
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Напомнить
                        </>
                      )}
                    </button>

                    <Link
                      to={`/pass/${emp.access_token}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
                    >
                      Портал
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-slate-900">
          Последние прохождения этапов
        </h2>

        {data.recent_activity.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-400">
            Активности пока нет
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recent_activity.map((act, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  {act.passed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                  )}
                  <div>
                    <span className="font-medium text-slate-900">
                      {act.employee_name}
                    </span>
                    <span className="text-sm text-slate-500">
                      {" "}
                      — {act.checkpoint_title}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      act.passed
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {act.score_percent}% ({act.passed ? "Сдан" : "Не сдан"})
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(act.completed_at).toLocaleDateString("ru-RU")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}