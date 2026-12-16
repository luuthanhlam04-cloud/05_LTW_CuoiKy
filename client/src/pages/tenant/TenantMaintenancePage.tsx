import { ClipboardList, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { Loading } from '../../components/common/Loading';
import { Pagination } from '../../components/common/Pagination';
import { StatusLabel } from '../../components/common/StatusLabel';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { ROUTES } from '../../constants/routes';
import { usePagination } from '../../hooks/usePagination';
import { maintenanceService } from '../../services/maintenanceService';
import type { MaintenanceRequest, MaintenanceRoomRef } from '../../types/maintenance';
import { formatDateTimeVN, getApiErrorMessage } from '../../utils/format';

function getRoomName(request: MaintenanceRequest) {
  if (typeof request.roomId === 'string') return 'Phòng';
  return request.roomId.name;
}

export function TenantMaintenancePage() {
  const [requests, setRequests] = useState<MaintenanceRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { page, limit, goToPage } = usePagination({ initialPage: 1, initialLimit: 10 });

  useEffect(() => {
    async function loadRequests() {
      setIsLoading(true);
      setError(null);
      try {
        const result = await maintenanceService.getTenantRequests({ page, limit });
        setRequests(result.items);
        setTotal(result.meta?.total ?? 0);
      } catch (requestError) {
        setError(getApiErrorMessage(requestError, 'Không thể tải yêu cầu bảo trì.'));
      } finally {
        setIsLoading(false);
      }
    }
    void loadRequests();
  }, [page, limit]);

  const meta = {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Yêu cầu bảo trì của tôi"
        subtitle="Theo dõi tiến độ các yêu cầu sửa chữa đã gửi."
        action={
          <Link to={ROUTES.TENANT_MAINTENANCE_NEW}>
            <Button leftIcon={<Plus className="h-4 w-4" />}>Gửi yêu cầu</Button>
          </Link>
        }
      />

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardBody>
          {isLoading ? (
            <Loading label="Đang tải yêu cầu bảo trì..." />
          ) : requests.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="h-6 w-6" />}
              title="Bạn chưa gửi yêu cầu bảo trì"
              description="Gửi yêu cầu nếu phòng đang thuê cần được sửa chữa."
              action={
                <Link to={ROUTES.TENANT_MAINTENANCE_NEW}>
                  <Button size="sm">Tạo yêu cầu</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {requests.map((request) => {
                const room =
                  typeof request.roomId === 'object'
                    ? (request.roomId as MaintenanceRoomRef)
                    : null;
                const property =
                  room && typeof room.propertyId === 'object' ? room.propertyId : null;
                return (
                  <article
                    key={request.id}
                    className="rounded-xl border border-stone-200 p-4 dark:border-zinc-800"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {request.title}
                        </h2>
                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          {getRoomName(request)}
                          {property ? ` · ${property.name}` : ''}
                          {' · '}
                          {formatDateTimeVN(request.createdAt)}
                        </p>
                      </div>
                      <StatusLabel status={request.status} />
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
                      {request.description}
                    </p>
                    {request.images.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {request.images.map((image, index) => (
                          <a
                            key={image}
                            href={image}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm text-teal-700 underline dark:text-teal-300"
                          >
                            Ảnh {index + 1}
                          </a>
                        ))}
                      </div>
                    )}
                    {request.ownerNote && (
                      <div className="mt-3 rounded-lg bg-stone-50 p-3 text-sm dark:bg-zinc-800">
                        <p className="font-medium">Ghi chú của chủ nhà</p>
                        <p className="mt-1 whitespace-pre-wrap">{request.ownerNote}</p>
                      </div>
                    )}
                  </article>
                );
              })}
              <Pagination meta={meta} onPageChange={goToPage} />
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
