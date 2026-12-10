import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { api } from "../api/client";
import type {
  PortalCheckpoint,
  PortalOverview,
  QuizSubmitResult,
} from "../types";

export function EmployeePortalPage() {
  const { token } = useParams<{ token: string }>();
  const [overview, setOverview] = useState<PortalOverview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const [activeCp, setActiveCp] = useState<PortalCheckpoint | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);

  const loadPortal = async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const data = await api.getPortal(token);
      setOverview(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось загрузить данные"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortal();
  }, [token]);

  // Countdown timer during active test
  useEffect(() => {
    if (!activeCp || result) return;
    if (timeLeftSec <= 0) return;

    const timer = setInterval(() => {
      setTimeLeftSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeCp, result, timeLeftSec]);

  // Auto-submit when time runs out
  useEffect(() => {
    if (activeCp && !result && !submitting && timeLeftSec === 0) {
      handleSubmit();
    }
  }, [timeLeftSec, activeCp, result, submitting]);

  const startCheckpoint = (cp: PortalCheckpoint) => {
    setActiveCp(cp);
    setAnswers({});
    setResult(null);
    setTimeLeftSec(cp.time_limit_minutes * 60);
  };

  const handleSubmit = async () => {
    if (!token || !activeCp || submitting) return;
    setSubmitting(true);
    try {
      const res = await api.submitPortalCheckpoint(token, activeCp.id, answers);
      setResult(res);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Ошибка отправки теста");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackToOverview = async () => {
    setActiveCp(null);
    setResult(null);
    await loadPortal();
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Загрузка вашего трека адаптации...
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-rose-500" />
          <h1 className="text-lg font-bold text-slate-900">
            Портал недоступен
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {error || "Проверьте правильность ссылки у вашего HR-менеджера."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">AdaptFlow</div>
              <div className="text-[11px] text-slate-500">
                Портал сотрудника
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-sm font-semibold text-slate-900">
              {overview.employee_name}
            </div>
            <div className="text-xs text-slate-500">
              {overview.position} • {overview.days_worked}-й день в компании
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-3xl px-4">
        {/* VIEW 1: RESULT & MISTAKE REVIEW */}
        {result && activeCp ? (
          <div className="space-y-6">
            <div
              className={`rounded-2xl border p-6 text-center shadow-sm ${
                result.passed
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-amber-200 bg-amber-50"
              }`}
            >
              {result.passed ? (
                <CheckCircle2 className="mx-auto mb-2 h-12 w-12 text-emerald-600" />
              ) : (
                <AlertCircle className="mx-auto mb-2 h-12 w-12 text-amber-600" />
              )}
              <h1 className="text-2xl font-bold text-slate-900">
                {result.passed ? "Этап успешно сдан!" : "Нужна повторная попытка"}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Ваш результат: <b>{result.score_percent}%</b> (проходной порог:{" "}
                {result.passing_score}%)
              </p>

              {/* Topic breakdown */}
              <div className="mx-auto mt-5 max-w-md space-y-2 text-left">
                {Object.entries(result.topic_breakdown).map(([topic, pct]) => (
                  <div key={topic} className="text-xs">
                    <div className="mb-1 flex justify-between font-medium text-slate-700">
                      <span>{topic}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/80">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 75 ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Feedback per question */}
            <div className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                Разбор ответов
              </h2>
              {result.feedback.map((fb, idx) => {
                const qObj = activeCp.questions.find(
                  (q) => q.id === fb.question_id
                );
                return (
                  <div
                    key={fb.question_id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-2.5">
                      {fb.is_correct ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
                      )}
                      <div className="flex-1">
                        <div className="font-semibold text-slate-900">
                          {idx + 1}. {fb.text}
                        </div>
                        {qObj && (
                          <div className="mt-2 space-y-1 text-xs">
                            <div className="text-slate-500">
                              Ваш ответ:{" "}
                              <span
                                className={
                                  fb.is_correct
                                    ? "font-semibold text-emerald-700"
                                    : "font-semibold text-rose-600"
                                }
                              >
                                {fb.selected_index !== null
                                  ? qObj.options[fb.selected_index]
                                  : "Нет ответа"}
                              </span>
                            </div>
                            {!fb.is_correct && (
                              <div className="text-emerald-700">
                                Правильный ответ:{" "}
                                <b>{qObj.options[fb.correct_index]}</b>
                              </div>
                            )}
                          </div>
                        )}
                        {fb.explanation && (
                          <div className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                            <b>Памятка:</b> {fb.explanation}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleBackToOverview}
              className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Вернуться к программе адаптации
            </button>
          </div>
        ) : activeCp ? (
          /* VIEW 2: ACTIVE QUIZ */
          <div className="space-y-5">
            <div className="sticky top-3 z-10 flex items-center justify-between rounded-2xl border border-slate-200 bg-white/95 px-5 py-3.5 shadow-sm backdrop-blur">
              <button
                onClick={handleBackToOverview}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft className="h-4 w-4" />
                Выйти
              </button>
              <div className="text-sm font-bold text-slate-900">
                {activeCp.title}
              </div>
              <div
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                  timeLeftSec < 60
                    ? "bg-rose-50 text-rose-600"
                    : "bg-indigo-50 text-indigo-700"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatTimer(timeLeftSec)}
              </div>
            </div>

            {activeCp.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {q.topic}
                </span>
                <div className="mt-2 font-semibold text-slate-900">
                  {idx + 1}. {q.text}
                </div>

                <div className="mt-3 space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.id] === optIdx;
                    return (
                      <button
                        type="button"
                        key={optIdx}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                          selected
                            ? "border-indigo-600 bg-indigo-50 font-medium text-indigo-900"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                            selected
                              ? "border-indigo-600 bg-indigo-600 text-white"
                              : "border-slate-300"
                          }`}
                        >
                          {selected ? "✓" : ""}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting
                ? "Проверка ответов..."
                : `Завершить этап (${Object.keys(answers).length} из ${
                    activeCp.questions.length
                  })`}
            </button>
          </div>
        ) : (
          /* VIEW 3: CHECKPOINTS OVERVIEW */
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="text-xs font-medium uppercase text-indigo-600">
                Ваша программа адаптации
              </div>
              <h1 className="mt-1 text-xl font-bold text-slate-900">
                {overview.program_title}
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Проходите контрольные этапы вовремя — после каждого теста вы сразу
                увидите разбор ошибок и подсказки.
              </p>
            </div>

            <div className="space-y-3">
              {overview.checkpoints.map((cp) => {
                const isLocked = cp.status === "locked";
                const isPassed = cp.status === "passed";
                const isFailed = cp.status === "failed";

                return (
                  <div
                    key={cp.id}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center ${
                      isLocked
                        ? "border-slate-200 opacity-70"
                        : isPassed
                        ? "border-emerald-200"
                        : isFailed
                        ? "border-amber-200"
                        : "border-indigo-200"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                          День {cp.day_number}
                        </span>
                        {isPassed && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Сдано ({cp.last_score}%)
                          </span>
                        )}
                        {isFailed && (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                            Не сдан ({cp.last_score}% — нужно ≥{" "}
                            {cp.passing_score}%)
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-bold text-slate-900">
                        {cp.title}
                      </h3>
                      <div className="mt-0.5 text-xs text-slate-500">
                        Вопросов: {cp.questions_count} • Лимит:{" "}
                        {cp.time_limit_minutes} мин • Проходной порог:{" "}
                        {cp.passing_score}%
                      </div>
                    </div>

                    {isLocked ? (
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                        <Lock className="h-4 w-4" />
                        Откроется к {cp.day_number}-му дню
                      </div>
                    ) : isPassed ? (
                      <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                        <CheckCircle2 className="h-5 w-5" />
                        Зачтено
                      </div>
                    ) : cp.questions_count === 0 ? (
                      <span className="text-xs text-slate-400">
                        Вопросы еще не добавлены
                      </span>
                    ) : (
                      <button
                        onClick={() => startCheckpoint(cp)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                      >
                        <Play className="h-4 w-4" />
                        {isFailed ? "Пересдать" : "Начать тест"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}