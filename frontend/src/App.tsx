import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { api, clearToken, getToken } from "./api/client";
import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { EmployeePortalPage } from "./pages/EmployeePortalPage";
import { EmployeesPage } from "./pages/EmployeesPage";
import { LoginPage } from "./pages/LoginPage";
import { ProgramsPage } from "./pages/ProgramsPage";
import type { User } from "./types";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setChecking(false);
      return;
    }
    api
      .getMe()
      .then(setUser)
      .catch(() => {
        clearToken();
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Загрузка платформы...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Публичный портал сотрудника (вместо Telegram-бота) */}
        <Route path="/pass/:token" element={<EmployeePortalPage />} />

        <Route
          path="/login"
          element={
            user ? <Navigate to="/" replace /> : <LoginPage onSuccess={setUser} />
          }
        />

        <Route
          path="/"
          element={
            user ? (
              <Layout user={user} onLogout={() => setUser(null)} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route index element={<DashboardPage user={user!} onUserUpdate={setUser} />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="programs" element={<ProgramsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}