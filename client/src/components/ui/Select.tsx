import { forwardRef, type SelectHTMLAttributes } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  placeholder?: string;
  hasError?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { options, placeholder, hasError = false, className = '', ...rest },
  ref
) {
  return (
    <select
      ref={ref}
      className={`block h-9 w-full rounded-md border px-3 text-sm transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-gray-100 dark:disabled:bg-gray-800 ${
        hasError
          ? 'border-rose-500 bg-rose-50/40 text-gray-900 focus:border-rose-500 focus:ring-rose-200 dark:bg-rose-950/20 dark:text-gray-100'
          : 'border-gray-300 bg-white text-gray-900 focus:border-teal-600 focus:ring-teal-600/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-teal-500 dark:focus:ring-teal-500/20'
      } ${className}`}
      {...rest}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  );
});
