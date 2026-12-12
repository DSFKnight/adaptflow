import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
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

const PAGE_TITLES: Record<string, string> = {
  "/": "Аналитика адаптации и ROI",
  "/employees": "Новые сотрудники",
  "/programs": "Конструктор программ (30/60/90)",
};

export function Layout({ user, onLogout }: LayoutProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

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

  const currentTitle = PAGE_TITLES[pathname] || "AdaptFlow";

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Закрепленный сайдбар по высоте окна (h-screen + sticky) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white p-5 md:flex">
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
            to="/pass/demo-emp-5"
            target="_blank"
            className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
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
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Закрепленная верхняя панель */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
          <div className="flex items-center gap-4">
            <span className="font-bold text-slate-900 md:hidden">
              AdaptFlow
            </span>
            <span className="hidden text-sm font-semibold text-slate-700 md:inline">
              {currentTitle}
            </span>
          </div>

          {/* Мобильная навигация */}
          <div className="flex items-center gap-3 text-xs font-medium md:hidden">
            <Link to="/" className="text-indigo-600">
              Дашборд
            </Link>
            <Link to="/employees" className="text-slate-600">
              Люди
            </Link>
            <Link to="/programs" className="text-slate-600">
              Программы
            </Link>
          </div>

          {/* Быстрые действия справа — всегда под рукой */}
          <div className="flex items-center gap-2">
            <Link
              to="/pass/demo-emp-5"
              target="_blank"
              className="hidden items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 sm:inline-flex"
            >
              Портал стажёра
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              onClick={handleLogout}
              title="Выйти из аккаунта"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Выйти</span>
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