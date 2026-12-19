import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon: _icon, action }: EmptyStateProps) {
  return (
    <div className="rounded border border-dashed border-gray-300 bg-gray-50/50 px-4 py-6 text-center dark:border-gray-700 dark:bg-gray-900">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        {title}
      </h3>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-xs text-gray-500 dark:text-gray-400">
          {description}
        </p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
