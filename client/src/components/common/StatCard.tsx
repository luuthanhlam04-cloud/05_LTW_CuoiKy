import type { ReactNode } from 'react';
import { Card } from '../ui/Card';

export interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: ReactNode;
  accent?: 'blue' | 'emerald' | 'amber' | 'slate';
}

export function StatCard({ label, value, helper, icon }: StatCardProps) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
          <p className="text-2xl font-semibold text-gray-900 tabular-nums dark:text-gray-100">
            {value}
          </p>
          {helper && (
            <p className="text-xs text-gray-500 dark:text-gray-400">{helper}</p>
          )}
        </div>
        {icon && (
          <div className="shrink-0 text-gray-400 dark:text-gray-500">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}
