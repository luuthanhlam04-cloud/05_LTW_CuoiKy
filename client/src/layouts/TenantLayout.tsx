import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { Sidebar, type SidebarNavItem } from '../components/layout/Sidebar';
import { ROUTES } from '../constants/routes';

const TENANT_NAV_ITEMS: SidebarNavItem[] = [
  { label: 'Tổng quan', to: ROUTES.TENANT_DASHBOARD, end: true },
  { label: 'Hợp đồng của tôi', to: ROUTES.TENANT_CONTRACT },
  { label: 'Hóa đơn', to: ROUTES.TENANT_INVOICES },
  { label: 'Yêu cầu bảo trì', to: ROUTES.TENANT_MAINTENANCE },
  { label: 'Hồ sơ cá nhân', to: ROUTES.PROFILE },
];

export function TenantLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-white dark:bg-gray-950">
      <Sidebar
        brandTitle="Nhà Trọ An Cư"
        brandSubtitle="Khu vực Người thuê"
        items={TENANT_NAV_ITEMS}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          title="Cổng người thuê"
        />
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
