import type {
  Checkpoint,
  DashboardData,
  EmployeeStatus,
  PortalOverview,
  Program,
  Question,
  QuizSubmitResult,
  TokenResponse,
  User,
} from "../types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
const TOKEN_KEY = "adaptflow_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  withAuth = true
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (withAuth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let message = `Ошибка сервера (${res.status})`;
    try {
      const errData = await res.json();
      if (typeof errData.detail === "string") {
        message = errData.detail;
      }
    } catch {
      // ignore json parse error
    }
    if (res.status === 401 && withAuth) {
      clearToken();
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<TokenResponse>(
      "/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) },
      false
    ),

  register: (payload: {
    email: string;
    password: string;
    full_name: string;
    company_name: string;
  }) =>
    request<TokenResponse>(
      "/auth/register",
      { method: "POST", body: JSON.stringify(payload) },
      false
    ),

  getMe: () => request<User>("/auth/me"),

  updateRoiSettings: (avg_hire_cost: number, mentor_hour_cost: number) =>
    request<User>("/auth/roi-settings", {
      method: "PATCH",
      body: JSON.stringify({ avg_hire_cost, mentor_hour_cost }),
    }),

  // Dashboard
  getDashboard: () => request<DashboardData>("/dashboard"),

  downloadCsvReport: async () => {
    const token = getToken();
    const res = await fetch(`${API_URL}/dashboard/export`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error("Не удалось скачать отчет");
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "onboarding_report.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  // Programs
  getPrograms: () => request<Program[]>("/programs"),

  createProgram: (payload: {
    title: string;
    department: string;
    description: string;
  }) =>
    request<Program>("/programs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteProgram: (programId: number) =>
    request<void>(`/programs/${programId}`, { method: "DELETE" }),

  createCheckpoint: (
    programId: number,
    payload: {
      title: string;
      day_number: number;
      passing_score: number;
      time_limit_minutes: number;
    }
  ) =>
    request<Checkpoint>(`/programs/${programId}/checkpoints`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteCheckpoint: (checkpointId: number) =>
    request<void>(`/programs/checkpoints/${checkpointId}`, { method: "DELETE" }),

  createQuestion: (
    checkpointId: number,
    payload: {
      topic: string;
      text: string;
      options: string[];
      correct_index: number;
      explanation: string;
    }
  ) =>
    request<Question>(`/programs/checkpoints/${checkpointId}/questions`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteQuestion: (questionId: number) =>
    request<void>(`/programs/questions/${questionId}`, { method: "DELETE" }),

  // Employees
  getEmployees: () => request<EmployeeStatus[]>("/employees"),

  createEmployee: (payload: {
    program_id: number;
    full_name: string;
    position: string;
    email: string | null;
    hire_date: string;
  }) =>
    request<EmployeeStatus>("/employees", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteEmployee: (employeeId: number) =>
    request<void>(`/employees/${employeeId}`, { method: "DELETE" }),

  // Public Employee Portal
  getPortal: (token: string) =>
    request<PortalOverview>(`/pass/${token}`, {}, false),

  submitPortalCheckpoint: (
    token: string,
    checkpointId: number,
    answers: Record<number, number>
  ) =>
    request<QuizSubmitResult>(
      `/pass/${token}/checkpoints/${checkpointId}/submit`,
      { method: "POST", body: JSON.stringify({ answers }) },
      false
    ),
};