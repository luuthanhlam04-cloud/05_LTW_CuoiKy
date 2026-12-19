import type { ReactNode } from 'react';
import { Card } from '../ui/Card';

export interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: ReactNode;
  accent?: 'blue' | 'emerald' | 'amber' | 'slate';
}

export function StatCard({ label, value, helper, icon: _icon }: StatCardProps) {
  return (
    <Card className="p-3.5">
      <div className="space-y-1">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-xl font-semibold text-gray-900 tabular-nums dark:text-gray-100">
          {value}
        </p>
        {helper && (
          <p className="text-xs text-gray-500 dark:text-gray-400">{helper}</p>
        )}
      </div>
    </Card>
  );
}
