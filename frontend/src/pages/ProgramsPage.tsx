import { useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
} from "lucide-react";
import { api } from "../api/client";
import type { Program } from "../types";

const QUICK_DAYS = [7, 30, 60, 90];

export function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [expandedCpId, setExpandedCpId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const [showProgForm, setShowProgForm] = useState(false);
  const [progTitle, setProgTitle] = useState("");
  const [progDept, setProgDept] = useState("");
  const [progDesc, setProgDesc] = useState("");

  const [cpTitle, setCpTitle] = useState("");
  const [cpDay, setCpDay] = useState(30);
  const [cpPass, setCpPass] = useState(75);
  const [cpTime, setCpTime] = useState(10);

  const [qTopic, setQTopic] = useState("Стандарты работы");
  const [qText, setQText] = useState("");
  const [qOptions, setQOptions] = useState(["", "", "", ""]);
  const [qCorrect, setQCorrect] = useState(0);
  const [qExplanation, setQExplanation] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const loadPrograms = async (preferId?: number) => {
    try {
      const list = await api.getPrograms();
      setPrograms(list);
      const targetId = preferId ?? selectedId;
      if (targetId && list.some((p) => p.id === targetId)) {
        setSelectedId(targetId);
      } else if (list.length > 0) {
        setSelectedId(list[0].id);
        if (list[0].checkpoints.length > 0 && expandedCpId === null) {
          setExpandedCpId(list[0].checkpoints[0].id);
        }
      } else {
        setSelectedId(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrograms();
  }, []);

  const selectedProgram = programs.find((p) => p.id === selectedId) || null;

  const handleCreateProgram = async (e: FormEvent) => {
    e.preventDefault();
    const created = await api.createProgram({
      title: progTitle,
      department: progDept || "Общий отдел",
      description: progDesc,
    });
    setProgTitle("");
    setProgDept("");
    setProgDesc("");
    setShowProgForm(false);
    await loadPrograms(created.id);
    notify("Программа создана");
  };

  const handleDeleteProgram = async (id: number) => {
    if (!window.confirm("Удалить программу и всех привязанных сотрудников?")) return;
    await api.deleteProgram(id);
    await loadPrograms();
    notify("Программа удалена");
  };

  const handleAddCheckpoint = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProgram) return;
    const cp = await api.createCheckpoint(selectedProgram.id, {
      title: cpTitle,
      day_number: Number(cpDay),
      passing_score: Number(cpPass),
      time_limit_minutes: Number(cpTime),
    });
    setCpTitle("");
    setExpandedCpId(cp.id);
    await loadPrograms(selectedProgram.id);
    notify("Этап добавлен");
  };

  const handleDeleteCheckpoint = async (cpId: number) => {
    if (!window.confirm("Удалить этот этап?")) return;
    await api.deleteCheckpoint(cpId);
    await loadPrograms(selectedProgram?.id);
  };

  const handleAddQuestion = async (e: FormEvent, cpId: number) => {
    e.preventDefault();
    const validOptions = qOptions.map((o) => o.trim()).filter(Boolean);
    if (validOptions.length < 2) {
      alert("Укажите минимум 2 варианта ответа");
      return;
    }
    const safeCorrect = qCorrect < validOptions.length ? qCorrect : 0;
    await api.createQuestion(cpId, {
      topic: qTopic.trim() || "Стандарты работы",
      text: qText,
      options: validOptions,
      correct_index: safeCorrect,
      explanation: qExplanation,
    });
    setQText("");
    setQOptions(["", "", "", ""]);
    setQCorrect(0);
    setQExplanation("");
    await loadPrograms(selectedProgram?.id);
    notify("Вопрос сохранен");
  };

  const handleDeleteQuestion = async (qId: number) => {
    await api.deleteQuestion(qId);
    await loadPrograms(selectedProgram?.id);
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Загрузка программ...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Конструктор программ (30/60/90)
          </h1>
          <p className="text-sm text-slate-500">
            Настройка контрольных этапов, пороговых баллов и вопросов без ИИ
          </p>
        </div>

        <button
          onClick={() => setShowProgForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Новая программа
        </button>
      </div>

      {showProgForm && (
        <form
          onSubmit={handleCreateProgram}
          className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm"
        >
          <h2 className="mb-4 text-base font-bold text-slate-900">
            Создать программу адаптации
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              required
              value={progTitle}
              onChange={(e) => setProgTitle(e.target.value)}
              placeholder="Название (напр. Адаптация бариста)"
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <input
              value={progDept}
              onChange={(e) => setProgDept(e.target.value)}
              placeholder="Отдел / подразделение"
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
            />
            <input
              value={progDesc}
              onChange={(e) => setProgDesc(e.target.value)}
              placeholder="Краткое описание цели программы"
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 sm:col-span-2"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowProgForm(false)}
              className="rounded-xl px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Создать
            </button>
          </div>
        </form>
      )}

      {/* Program Tabs */}
      {programs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {programs.map((prog) => {
            const totalQ = prog.checkpoints.reduce(
              (acc, cp) => acc + cp.questions.length,
              0
            );
            return (
              <button
                key={prog.id}
                onClick={() => setSelectedId(prog.id)}
                className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                  prog.id === selectedId
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {prog.title}{" "}
                <span
                  className={`ml-1 text-xs ${
                    prog.id === selectedId ? "text-slate-300" : "text-slate-400"
                  }`}
                >
                  ({prog.checkpoints.length} эт. / {totalQ} вопр.)
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Program Editor */}
      {selectedProgram ? (
        <div className="space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
            <div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                {selectedProgram.department}
              </span>
              <h2 className="mt-2 text-lg font-bold text-slate-900">
                {selectedProgram.title}
              </h2>
              {selectedProgram.description && (
                <p className="mt-1 text-sm text-slate-500">
                  {selectedProgram.description}
                </p>
              )}
            </div>
            <button
              onClick={() => handleDeleteProgram(selectedProgram.id)}
              className="inline-flex items-center gap-1.5 self-start rounded-xl border border-rose-200 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Удалить программу
            </button>
          </div>

          {/* Add Checkpoint Form */}
          <form
            onSubmit={handleAddCheckpoint}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Название нового этапа
                </label>
                <input
                  required
                  value={cpTitle}
                  onChange={(e) => setCpTitle(e.target.value)}
                  placeholder="Напр. День 14: Знание кассы"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="w-28">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  День срока
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={cpDay}
                  onChange={(e) => setCpDay(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="w-28">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Проходной %
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={cpPass}
                  onChange={(e) => setCpPass(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="w-28">
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Лимит (мин)
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={cpTime}
                  onChange={(e) => setCpTime(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                + Добавить этап
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span>Быстрый выбор дня:</span>
              {QUICK_DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setCpDay(d)}
                  className={`rounded-md px-2 py-0.5 font-medium transition ${
                    cpDay === d
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {d} дн.
                </button>
              ))}
            </div>
          </form>

          {/* Checkpoints List */}
          <div className="space-y-4">
            {selectedProgram.checkpoints.map((cp) => {
              const isOpen = expandedCpId === cp.id;
              return (
                <div
                  key={cp.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div
                    onClick={() => setExpandedCpId(isOpen ? null : cp.id)}
                    className="flex cursor-pointer items-center justify-between px-6 py-4 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white">
                        День {cp.day_number}
                      </span>
                      <div>
                        <div className="font-bold text-slate-900">
                          {cp.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          Вопросов: {cp.questions.length} • Проходной порог:{" "}
                          {cp.passing_score}% • Лимит: {cp.time_limit_minutes}{" "}
                          мин
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCheckpoint(cp.id);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      {isOpen ? (
                        <ChevronUp className="h-5 w-5 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="space-y-5 border-t border-slate-100 bg-slate-50/50 p-6">
                      {cp.questions.length === 0 ? (
                        <div className="text-sm text-slate-400">
                          В этом этапе пока нет вопросов — добавьте первый ниже.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {cp.questions.map((q, idx) => (
                            <div
                              key={q.id}
                              className="rounded-xl border border-slate-200 bg-white p-4"
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                    {q.topic}
                                  </span>
                                  <div className="mt-1.5 font-medium text-slate-900">
                                    {idx + 1}. {q.text}
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleDeleteQuestion(q.id)}
                                  className="text-slate-400 hover:text-rose-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                {q.options.map((opt, optIdx) => (
                                  <div
                                    key={optIdx}
                                    className={`rounded-lg px-3 py-1.5 text-xs ${
                                      optIdx === q.correct_index
                                        ? "border border-emerald-200 bg-emerald-50 font-semibold text-emerald-800"
                                        : "bg-slate-50 text-slate-600"
                                    }`}
                                  >
                                    {optIdx === q.correct_index ? "✓ " : ""}
                                    {opt}
                                  </div>
                                ))}
                              </div>

                              {q.explanation && (
                                <div className="mt-2 text-xs text-slate-500">
                                  <b>Пояснение:</b> {q.explanation}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={(e) => handleAddQuestion(e, cp.id)}
                        className="space-y-3 rounded-xl border border-indigo-100 bg-white p-4"
                      >
                        <div className="text-sm font-bold text-slate-900">
                          Добавить вопрос в этап
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <input
                            value={qTopic}
                            onChange={(e) => setQTopic(e.target.value)}
                            placeholder="Тема (напр. CRM)"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                          />
                          <input
                            required
                            value={qText}
                            onChange={(e) => setQText(e.target.value)}
                            placeholder="Текст вопроса..."
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 sm:col-span-2"
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {qOptions.map((opt, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`correct-${cp.id}`}
                                checked={qCorrect === idx}
                                onChange={() => setQCorrect(idx)}
                                title="Отметить как правильный"
                              />
                              <input
                                required={idx < 2}
                                value={opt}
                                onChange={(e) => {
                                  const next = [...qOptions];
                                  next[idx] = e.target.value;
                                  setQOptions(next);
                                }}
                                placeholder={`Вариант ${idx + 1}${
                                  idx >= 2 ? " (необяз.)" : ""
                                }`}
                                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
                              />
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                          <input
                            value={qExplanation}
                            onChange={(e) => setQExplanation(e.target.value)}
                            placeholder="Пояснение правильного ответа для разбора ошибок (необяз.)"
                            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                          >
                            Сохранить вопрос
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Создайте первую программу адаптации, чтобы добавлять этапы и вопросы.
        </div>
      )}
    </div>
  );
}