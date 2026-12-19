import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar, type SidebarNavItem } from '../components/layout/Sidebar';
import { ROUTES } from '../constants/routes';

const OWNER_NAV_ITEMS: SidebarNavItem[] = [
  { label: 'Tổng quan', to: ROUTES.OWNER_DASHBOARD, end: true },
  { label: 'Nhà trọ', to: ROUTES.OWNER_PROPERTIES },
  { label: 'Phòng trọ', to: ROUTES.OWNER_ROOMS },
  { label: 'Người thuê', to: ROUTES.OWNER_TENANTS },
  { label: 'Hợp đồng', to: ROUTES.OWNER_CONTRACTS },
  { label: 'Chỉ số điện nước', to: ROUTES.OWNER_METERS },
  { label: 'Hóa đơn', to: ROUTES.OWNER_INVOICES },
  { label: 'Thanh toán', to: ROUTES.OWNER_PAYMENTS },
  { label: 'Bảo trì', to: ROUTES.OWNER_MAINTENANCE },
  { label: 'Liên hệ khách', to: ROUTES.OWNER_CONTACTS },
  { label: 'Hồ sơ cá nhân', to: ROUTES.PROFILE },
];

export function OwnerLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-white dark:bg-gray-950">
      <Sidebar
        brandTitle="Nhà Trọ An Cư"
        brandSubtitle="Khu vực Chủ nhà"
        items={OWNER_NAV_ITEMS}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          title="Quản lý vận hành"
        />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
