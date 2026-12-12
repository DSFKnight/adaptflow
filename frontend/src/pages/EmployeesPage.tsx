import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Copy,
  ExternalLink,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";
import { api } from "../api/client";
import type { EmployeeStatus, Program, RiskStatus } from "../types";

const RISK_META: Record<
  RiskStatus,
  { label: string; badgeClass: string }
> = {
  green: {
    label: "По плану",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  yellow: {
    label: "Внимание",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  red: {
    label: "Риск ухода",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeStatus[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [filter, setFilter] = useState<"all" | RiskStatus>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [position, setPosition] = useState("");
  const [email, setEmail] = useState("");
  const [programId, setProgramId] = useState<number>(0);
  const [hireDate, setHireDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const loadAll = async () => {
    try {
      const [emps, progs] = await Promise.all([
        api.getEmployees(),
        api.getPrograms(),
      ]);
      setEmployees(emps);
      setPrograms(progs);
      if (progs.length > 0 && programId === 0) {
        setProgramId(progs[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!programId) return;
    setCreating(true);
    try {
      await api.createEmployee({
        program_id: programId,
        full_name: fullName,
        position,
        email: email.trim() || null,
        hire_date: hireDate,
      });
      setFullName("");
      setPosition("");
      setEmail("");
      setShowForm(false);
      await loadAll();
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Удалить сотрудника «${name}»?`)) return;
    await api.deleteEmployee(id);
    await loadAll();
  };

  const handleCopyLink = async (emp: EmployeeStatus) => {
    const link = `${window.location.origin}/pass/${emp.access_token}`;
    await navigator.clipboard.writeText(link);
    setCopiedId(emp.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const counts = {
    all: employees.length,
    green: employees.filter((e) => e.risk_status === "green").length,
    yellow: employees.filter((e) => e.risk_status === "yellow").length,
    red: employees.filter((e) => e.risk_status === "red").length,
  };

  const q = search.trim().toLowerCase();
  const filtered = employees.filter((e) => {
    const matchesStatus = filter === "all" || e.risk_status === filter;
    const matchesSearch =
      !q ||
      e.full_name.toLowerCase().includes(q) ||
      e.position.toLowerCase().includes(q) ||
      e.program_title.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Новые сотрудники
          </h1>
          <p className="text-sm text-slate-500">
            Контроль сроков 30/60/90 дней и выдача персональных веб-ссылок
          </p>
        </div>

        <button
          onClick={() => setShowForm((v) => !v)}
          disabled={programs.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
        >
          <UserPlus className="h-4 w-4" />
          Добавить сотрудника
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm"
        >
          <h2 className="mb-4 text-base font-bold text-slate-900">
            Новый сотрудник на испытательном сроке
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                ФИО
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="ФИО сотрудника"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Должность
              </label>
              <input
                required
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="Менеджер по продажам"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Программа адаптации
              </label>
              <select
                value={programId}
                onChange={(e) => setProgramId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Дата выхода на работу
              </label>
              <input
                type="date"
                required
                value={hireDate}
                onChange={(e) => setHireDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Email (необязательно)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {creating ? "Сохранение..." : "Создать и выдать ссылку"}
            </button>
          </div>
        </form>
      )}

      {/* Фильтры со счетчиками + Поиск */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "Все"],
              ["green", "По плану"],
              ["yellow", "Внимание"],
              ["red", "Риск ухода"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition ${
                filter === key
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}{" "}
              <span
                className={`ml-1 text-xs ${
                  filter === key ? "text-slate-300" : "text-slate-400"
                }`}
              >
                {counts[key]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по ФИО, должности..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">
          Загрузка списка...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          <div>Сотрудников по выбранным параметрам нет</div>
          {(filter !== "all" || search) && (
            <button
              onClick={() => {
                setFilter("all");
                setSearch("");
              }}
              className="mt-2 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Сотрудник</th>
                  <th className="px-5 py-3.5">День / Прогресс</th>
                  <th className="px-5 py-3.5">Ср. балл</th>
                  <th className="px-5 py-3.5">Статус и диагностика</th>
                  <th className="px-5 py-3.5 text-right">Портал / Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((emp) => {
                  const meta = RISK_META[emp.risk_status];
                  const pct =
                    emp.total_checkpoints > 0
                      ? Math.round(
                          (emp.completed_checkpoints / emp.total_checkpoints) *
                            100
                        )
                      : 0;
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">
                          {emp.full_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {emp.position} • {emp.program_title}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-800">
                          {emp.days_worked}-й день
                        </div>
                        <div className="text-xs text-slate-500">
                          Этапов: {emp.completed_checkpoints} из{" "}
                          {emp.total_checkpoints}
                        </div>
                        <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {emp.avg_score !== null ? `${emp.avg_score}%` : "—"}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <div className="mt-1 text-xs text-slate-500">
                          {emp.risk_reason}
                        </div>
                        {emp.weak_topics.length > 0 && (
                          <div className="mt-1 text-xs text-rose-600">
                            Пробелы: {emp.weak_topics.join(", ")}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleCopyLink(emp)}
                            title="Скопировать ссылку для сотрудника"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            {copiedId === emp.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                Скопировано
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Ссылка
                              </>
                            )}
                          </button>

                          <Link
                            to={`/pass/${emp.access_token}`}
                            target="_blank"
                            title="Открыть портал сотрудника"
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                          >
                            Открыть
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>

                          <button
                            onClick={() => handleDelete(emp.id, emp.full_name)}
                            title="Удалить"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}