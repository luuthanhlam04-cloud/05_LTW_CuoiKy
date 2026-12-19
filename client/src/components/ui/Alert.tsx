import type { ReactNode } from 'react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  onClose?: () => void;
  className?: string;
}

const STYLES: Record<AlertVariant, string> = {
  info: 'border-blue-200 border-l-blue-600 bg-blue-50 text-blue-900 dark:border-blue-900 dark:border-l-blue-500 dark:bg-blue-950/50 dark:text-blue-200',
  success:
    'border-emerald-200 border-l-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:border-l-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200',
  warning:
    'border-amber-200 border-l-amber-600 bg-amber-50 text-amber-900 dark:border-amber-900 dark:border-l-amber-500 dark:bg-amber-950/50 dark:text-amber-200',
  danger:
    'border-red-200 border-l-red-600 bg-red-50 text-red-900 dark:border-red-900 dark:border-l-red-500 dark:bg-red-950/50 dark:text-red-200',
};

export function Alert({
  variant = 'info',
  title,
  children,
  onClose,
  className = '',
}: AlertProps) {
  return (
    <div
      role={variant === 'danger' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded border border-l-4 px-3.5 py-3 text-sm ${STYLES[variant]} ${className}`}
    >
      <div className="flex-1 space-y-0.5">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-sm">{children}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thông báo"
          className="rounded px-1.5 py-0.5 text-base leading-none opacity-70 hover:opacity-100"
        >
          ×
        </button>
      )}
    </div>
  );
}
