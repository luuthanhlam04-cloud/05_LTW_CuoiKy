import { forwardRef, type TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { hasError = false, className = '', rows = 3, ...rest },
  ref
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`block w-full rounded-md border px-3 py-2 text-sm leading-relaxed transition-colors duration-150 placeholder:text-gray-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-gray-100 dark:disabled:bg-gray-800 ${
        hasError
          ? 'border-rose-500 bg-rose-50/40 text-gray-900 focus:border-rose-500 focus:ring-rose-200 dark:bg-rose-950/20 dark:text-gray-100'
          : 'border-gray-300 bg-white text-gray-900 focus:border-teal-600 focus:ring-teal-600/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-teal-500 dark:focus:ring-teal-500/20'
      } ${className}`}
      {...rest}
    />
  );
});
