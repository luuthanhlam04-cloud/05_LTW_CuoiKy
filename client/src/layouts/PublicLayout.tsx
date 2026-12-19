import { Link, NavLink, Outlet } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { ROUTES } from '../constants/routes';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../hooks/useAuth';

export function PublicLayout() {
  const { isAuthenticated, user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const dashboardRoute =
    user?.role === 'OWNER' ? ROUTES.OWNER_DASHBOARD : ROUTES.TENANT_DASHBOARD;

  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-gray-950">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to={ROUTES.HOME} className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Nhà Trọ An Cư
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium sm:flex">
            <NavLink
              to={ROUTES.HOME}
              end
              className={({ isActive }) =>
                isActive
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
              }
            >
              Trang chủ
            </NavLink>
            <NavLink
              to={ROUTES.PUBLIC_ROOMS}
              className={({ isActive }) =>
                isActive
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
              }
            >
              Tìm phòng trống
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Chuyển đổi giao diện"
              className="rounded border border-gray-300 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {theme === 'light' ? 'Tối' : 'Sáng'}
            </button>
            {isAuthenticated ? (
              <Link to={dashboardRoute}>
                <Button size="sm">Khu vực quản lý</Button>
              </Link>
            ) : (
              <Link to={ROUTES.LOGIN}>
                <Button size="sm">Đăng nhập</Button>
              </Link>
            )}
          </div>
        </div>
        <nav
          aria-label="Điều hướng công khai"
          className="flex items-center gap-5 border-t border-gray-200 px-4 py-2 text-sm font-medium sm:hidden dark:border-gray-800"
        >
          <NavLink
            to={ROUTES.HOME}
            end
            className={({ isActive }) =>
              isActive
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
            }
          >
            Trang chủ
          </NavLink>
          <NavLink
            to={ROUTES.PUBLIC_ROOMS}
            className={({ isActive }) =>
              isActive
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
            }
          >
            Tìm phòng trống
          </NavLink>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-gray-50 py-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-gray-500 sm:px-6 dark:text-gray-400">
          <span>Hệ thống Quản lý Nhà trọ — Đồ án môn Lập trình Web</span>
          <span>2026</span>
        </div>
      </footer>
    </div>
  );
}
