import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../constants/routes';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-sm font-semibold text-teal-700 dark:text-teal-400">
        404
      </p>
      <h1 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-gray-100">
        Không tìm thấy trang
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-gray-500 dark:text-gray-400">
        Đường dẫn bạn vừa mở không tồn tại hoặc đã thay đổi.
      </p>
      <Link to={ROUTES.HOME} className="mt-6">
        <Button>Về trang chủ</Button>
      </Link>
    </div>
  );
}
