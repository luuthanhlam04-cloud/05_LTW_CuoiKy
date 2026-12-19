import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';

export function ForbiddenPage() {
  const { user } = useAuth();
  const homeTarget =
    user?.role === 'OWNER'
      ? ROUTES.OWNER_DASHBOARD
      : user?.role === 'TENANT'
        ? ROUTES.TENANT_DASHBOARD
        : ROUTES.HOME;

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <ShieldAlert className="h-8 w-8 text-rose-600 dark:text-rose-400" />
      <h1 className="mt-4 text-xl font-semibold text-gray-900 dark:text-gray-100">
        Bạn không có quyền truy cập khu vực này
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-gray-500 dark:text-gray-400">
        Vui lòng quay về trang phù hợp với tài khoản đang đăng nhập của bạn.
      </p>
      <Link to={homeTarget} className="mt-6">
        <Button>Quay lại trang chính</Button>
      </Link>
    </div>
  );
}
