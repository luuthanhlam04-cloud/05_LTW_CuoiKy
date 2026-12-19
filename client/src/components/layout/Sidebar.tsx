import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

export interface SidebarNavItem {
  label: string;
  to: string;
  icon?: ReactNode;
  end?: boolean;
}

export interface SidebarProps {
  brandTitle: string;
  brandSubtitle: string;
  items: SidebarNavItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  brandTitle,
  brandSubtitle,
  items,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-gray-50 dark:bg-gray-900">
      <div className="flex h-14 items-center justify-between border-b border-gray-200 px-4 dark:border-gray-800">
        <div className="leading-tight">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {brandTitle}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            {brandSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng menu"
          className="rounded border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 lg:hidden dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          Đóng
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2.5" aria-label="Điều hướng chính">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `block rounded border-l-2 px-3 py-2 text-sm transition-colors duration-150 ${
                isActive
                  ? 'border-teal-700 bg-white font-semibold text-teal-800 dark:border-teal-400 dark:bg-gray-800 dark:text-teal-300'
                  : 'border-transparent font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800/70 dark:hover:text-gray-100'
              }`
            }
          >
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden w-60 shrink-0 border-r border-gray-200 lg:block dark:border-gray-800 print:hidden">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden print:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] shadow-lg">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
