import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpenCheck,
  ExternalLink,
  LogOut,
  TrendingUp,
  Users,
} from "lucide-react";
import { clearToken } from "../api/client";
import type { User } from "../types";

interface LayoutProps {
  user: User;
  onLogout: () => void;
}

export function Layout({ user, onLogout }: LayoutProps) {
  const navigate = useNavigate();

  const handleLogout = () => {
    clearToken();
    onLogout();
    navigate("/login");
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? "bg-indigo-600 text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white p-5 md:flex">
        <div className="mb-8 flex items-center gap-2.5 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900">
              AdaptFlow
            </div>
            <div className="text-xs text-slate-500">Контроль 30/60/90</div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1.5">
          <NavLink to="/" end className={navClass}>
            <BarChart3 className="h-4 w-4" />
            Аналитика и ROI
          </NavLink>
          <NavLink to="/employees" className={navClass}>
            <Users className="h-4 w-4" />
            Новые сотрудники
          </NavLink>
          <NavLink to="/programs" className={navClass}>
            <BookOpenCheck className="h-4 w-4" />
            Программы (30/60/90)
          </NavLink>
        </nav>

        <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
          <Link
            to="/pass/demo-novikov"
            target="_blank"
            className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
          >
            <span>Портал стажёра (демо)</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <div className="px-1">
            <div className="truncate text-sm font-semibold text-slate-800">
              {user.full_name}
            </div>
            <div className="truncate text-xs text-slate-500">
              {user.company_name}
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
            Выйти
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="font-bold text-slate-900">AdaptFlow</div>
          <div className="flex gap-3 text-xs font-medium">
            <Link to="/" className="text-indigo-600">
              Дашборд
            </Link>
            <Link to="/employees" className="text-slate-600">
              Люди
            </Link>
            <Link to="/programs" className="text-slate-600">
              Программы
            </Link>
            <button onClick={handleLogout} className="text-rose-600">
              Выход
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}