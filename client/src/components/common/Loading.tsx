export interface LoadingProps {
  label?: string;
  fullPage?: boolean;
}

export function Loading({ label = 'Đang tải dữ liệu...', fullPage = false }: LoadingProps) {
  return (
    <div
      className={`flex items-center justify-center text-gray-500 dark:text-gray-400 ${
        fullPage ? 'min-h-[60vh]' : 'py-10'
      }`}
      role="status"
      aria-live="polite"
    >
      <p className="text-sm">{label}</p>
    </div>
  );
}
