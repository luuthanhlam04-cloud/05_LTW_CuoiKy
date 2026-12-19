import { LogOut, Menu, Moon, Sun, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';

export interface NavbarProps {
  onOpenMobileMenu?: () => void;
  title?: string;
}

export function Navbar({ onOpenMobileMenu, title }: NavbarProps) {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-6 dark:border-gray-800 dark:bg-gray-900 print:hidden">
      <div className="flex items-center gap-3">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Mở menu điều hướng"
            className="rounded-md p-2 text-gray-600 hover:bg-gray-100 lg:hidden dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        {title && (
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {title}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Chuyển đổi giao diện sáng/tối"
          className="rounded-md p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>

        {isAuthenticated && user ? (
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2.5 border-l border-gray-200 pl-3 sm:flex dark:border-gray-800">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                <User className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                  {user.fullName}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {user.role === 'OWNER' ? 'Chủ nhà' : 'Người thuê'}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Đăng xuất
            </Button>
          </div>
        ) : (
          <Button size="sm" onClick={() => navigate(ROUTES.LOGIN)}>
            Đăng nhập
          </Button>
        )}
      </div>
    </header>
  );
}
