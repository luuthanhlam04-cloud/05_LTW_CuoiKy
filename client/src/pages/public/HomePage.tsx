import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../constants/routes';

const OWNER_HIGHLIGHTS = [
  'Quản lý cơ sở nhà trọ, phòng trống và trạng thái thuê.',
  'Tạo hợp đồng, lưu đơn giá điện nước, dịch vụ và chỉ số bàn giao.',
  'Ghi điện nước hàng tháng, tạo hóa đơn và theo dõi thanh toán.',
];

const TENANT_HIGHLIGHTS = [
  'Xem thông tin hợp đồng đang thuê và các đơn giá đã chốt.',
  'Tra cứu chi tiết hóa đơn tiền phòng, điện nước theo từng tháng.',
  'Gửi yêu cầu sửa chữa kèm ảnh và theo dõi trạng thái xử lý.',
];

export function HomePage() {
  return (
    <div className="space-y-6">
      <section className="rounded-md border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
        <h1 className="text-2xl font-semibold text-gray-900 sm:text-3xl dark:text-gray-100">
          Hệ thống quản lý nhà trọ
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-600 dark:text-gray-400">
          Hỗ trợ chủ nhà quản lý cơ sở, phòng trọ, hợp đồng và hóa đơn điện nước hàng tháng.
          Người thuê có thể xem hợp đồng, hóa đơn và gửi yêu cầu bảo trì khi cần.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link to={ROUTES.PUBLIC_ROOMS}>
            <Button>Xem phòng trống</Button>
          </Link>
          <Link to={ROUTES.LOGIN}>
            <Button variant="outline">Đăng nhập</Button>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-md border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Dành cho Chủ nhà
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-gray-700 dark:text-gray-300">
            {OWNER_HIGHLIGHTS.map((item) => (
              <li key={item} className="leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-md border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Dành cho Người thuê
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-gray-700 dark:text-gray-300">
            {TENANT_HIGHLIGHTS.map((item) => (
              <li key={item} className="leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
