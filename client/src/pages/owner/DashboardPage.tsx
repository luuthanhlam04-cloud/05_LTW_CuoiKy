import { AlertTriangle, Building2, DoorOpen, Receipt, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loading } from '../../components/common/Loading';
import { StatCard } from '../../components/common/StatCard';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { ROUTES } from '../../constants/routes';
import { dashboardService } from '../../services/dashboardService';
import type {
  DashboardOverdueInvoice,
  DashboardOverview,
  DashboardRoomStats,
  MonthlyRevenue,
} from '../../types/dashboard';
import { formatDateVN, formatVnd, getApiErrorMessage } from '../../utils/format';

const ROOM_COLORS = ['#0f766e', '#f59e0b'];

export function DashboardPage() {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [rooms, setRooms] = useState<DashboardRoomStats | null>(null);
  const [revenue, setRevenue] = useState<MonthlyRevenue[]>([]);
  const [overdueInvoices, setOverdueInvoices] = useState<DashboardOverdueInvoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      setIsLoading(true);
      setError(null);
      try {
        const [overviewData, roomData, revenueData, overdueData] = await Promise.all([
          dashboardService.getOverview(),
          dashboardService.getRoomStats(),
          dashboardService.getRevenue(),
          dashboardService.getOverdueInvoices(1, 5),
        ]);
        setOverview(overviewData);
        setRooms(roomData);
        setRevenue(revenueData);
        setOverdueInvoices(overdueData.items);
      } catch (requestError) {
        setError(getApiErrorMessage(requestError, 'Không thể tải dữ liệu tổng quan.'));
      } finally {
        setIsLoading(false);
      }
    }
    void loadDashboard();
  }, []);

  if (isLoading) return <Loading label="Đang tải bảng tổng quan..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan quản lý"
        subtitle="Tình hình phòng, thanh toán và doanh thu của nhà trọ."
      />
      {error && <Alert variant="danger">{error}</Alert>}
      {overview && rooms && (
        <>
          {!rooms.roomStatusesConsistent && (
            <Alert variant="warning">
              Trạng thái phòng có thể chưa khớp với hợp đồng đang hiệu lực. Vui lòng kiểm tra
              lại dữ liệu phòng và hợp đồng.
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Nhà trọ"
              value={overview.propertyCount}
              helper="Tổng số nhà trọ đã khai báo"
              icon={<Building2 className="h-5 w-5" />}
            />
            <StatCard
              label="Tổng số phòng"
              value={overview.totalRooms}
              helper="Tất cả phòng thuộc tài khoản"
              icon={<DoorOpen className="h-5 w-5" />}
            />
            <StatCard
              label="Phòng trống / đang thuê"
              value={`${overview.availableRooms} / ${overview.occupiedRooms}`}
              helper="Phòng trống / phòng đang có người thuê"
              icon={<DoorOpen className="h-5 w-5" />}
            />
            <StatCard
              label="Hóa đơn chưa thanh toán"
              value={overview.unpaidInvoiceCount}
              helper="Chưa ghi nhận thanh toán"
              icon={<Receipt className="h-5 w-5" />}
            />
            <StatCard
              label="Hóa đơn quá hạn"
              value={overview.overdueInvoiceCount}
              helper={`Công nợ quá hạn: ${formatVnd(overview.overdueAmount)}`}
              icon={<AlertTriangle className="h-5 w-5" />}
            />
            <StatCard
              label="Doanh thu"
              value={formatVnd(revenue.reduce((sum, month) => sum + month.revenue, 0))}
              helper="Tiền đã nhận trong 12 tháng gần nhất"
              icon={<Wallet className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader
                title="Doanh thu 12 tháng"
                subtitle="Doanh thu tính theo các khoản Payment đã ghi nhận."
              />
              <CardBody>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenue}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="monthKey" tickFormatter={(value: string) => value.slice(5)} />
                      <YAxis />
                      <Tooltip formatter={(value) => formatVnd(Number(value))} />
                      <Bar dataKey="revenue" name="Doanh thu" fill="#0f766e" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Tình trạng phòng"
                subtitle="Thống kê theo trạng thái phòng hiện tại."
              />
              <CardBody>
                {rooms.totalRooms === 0 ? (
                  <p className="py-20 text-center text-sm text-zinc-500">
                    Chưa có phòng để thống kê.
                  </p>
                ) : (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Phòng trống', value: rooms.availableRooms },
                            { name: 'Đang thuê', value: rooms.occupiedRooms },
                          ]}
                          dataKey="value"
                          nameKey="name"
                          outerRadius={95}
                          label
                        >
                          {ROOM_COLORS.map((color) => (
                            <Cell key={color} fill={color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Hóa đơn quá hạn"
              subtitle="Chỉ liệt kê hóa đơn chưa thanh toán đã quá hạn."
              action={
                <Link
                  to={ROUTES.OWNER_INVOICES}
                  className="text-sm font-medium text-teal-700 hover:underline dark:text-teal-300"
                >
                  Xem hóa đơn
                </Link>
              }
            />
            <CardBody>
              {overdueInvoices.length === 0 ? (
                <p className="text-sm text-zinc-500">Hiện không có hóa đơn quá hạn.</p>
              ) : (
                <div className="space-y-3">
                  {overdueInvoices.map((invoice) => {
                    const room =
                      typeof invoice.roomId === 'object' ? invoice.roomId.name : 'Phòng';
                    const tenant =
                      typeof invoice.tenantId === 'object'
                        ? invoice.tenantId.fullName
                        : 'Người thuê';
                    return (
                      <div
                        key={invoice.id}
                        className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3 last:border-0 last:pb-0 dark:border-zinc-800"
                      >
                        <div>
                          <p className="font-medium">
                            Kỳ {invoice.period} · {room} · {tenant}
                          </p>
                          <p className="text-xs text-zinc-500">
                            Hạn thanh toán: {formatDateVN(invoice.dueDate)}
                          </p>
                        </div>
                        <p className="font-semibold tabular-nums">
                          {formatVnd(invoice.totalAmount)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
