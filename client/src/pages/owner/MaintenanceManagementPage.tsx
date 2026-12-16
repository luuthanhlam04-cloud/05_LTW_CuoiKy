import { useEffect, useState } from 'react';
import { ClipboardList, RefreshCw } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { Loading } from '../../components/common/Loading';
import { Pagination } from '../../components/common/Pagination';
import { StatusLabel } from '../../components/common/StatusLabel';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { usePagination } from '../../hooks/usePagination';
import { maintenanceService } from '../../services/maintenanceService';
import type { MaintenanceRequest, MaintenanceStatus } from '../../types/maintenance';
import { formatDateTimeVN, getApiErrorMessage } from '../../utils/format';

interface MaintenanceEdit {
  status: MaintenanceStatus;
  ownerNote: string;
}

function getNextStatus(status: MaintenanceStatus): MaintenanceStatus[] {
  if (status === 'NEW') return ['NEW', 'PROCESSING'];
  if (status === 'PROCESSING') return ['PROCESSING', 'DONE'];
  return ['DONE'];
}

export function MaintenanceManagementPage() {
  const [requests, setRequests] = useState<MaintenanceRequest[]>([]);
  const [edits, setEdits] = useState<Record<string, MaintenanceEdit>>({});
  const [total, setTotal] = useState(0);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState('');
  const { page, limit, goToPage } = usePagination({ initialPage: 1, initialLimit: 10 });
  const requestKey = `${page}-${limit}-${refreshKey}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let isActive = true;
    maintenanceService
      .getOwnerRequests({ page, limit })
      .then((result) => {
        if (!isActive) return;
        setRequests(result.items);
        setTotal(result.meta?.total ?? 0);
        setError(null);
      })
      .catch((requestError: unknown) => {
        if (isActive) {
          setError(getApiErrorMessage(requestError, 'Không thể tải yêu cầu bảo trì.'));
        }
      })
      .finally(() => {
        if (isActive) setLoadedKey(requestKey);
      });
    return () => {
      isActive = false;
    };
  }, [page, limit, requestKey]);

  function getEdit(request: MaintenanceRequest): MaintenanceEdit {
    return edits[request.id] ?? {
      status: request.status,
      ownerNote: request.ownerNote ?? '',
    };
  }

  function updateEdit(request: MaintenanceRequest, change: Partial<MaintenanceEdit>) {
    setEdits((current) => ({
      ...current,
      [request.id]: { ...getEdit(request), ...change },
    }));
  }

  async function saveRequest(request: MaintenanceRequest) {
    const edit = getEdit(request);
    setSavingId(request.id);
    setError(null);
    try {
      await maintenanceService.updateRequest(request.id, {
        status: edit.status,
        ownerNote: edit.ownerNote,
      });
      setEdits((current) => {
        const next = { ...current };
        delete next[request.id];
        return next;
      });
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể cập nhật yêu cầu.'));
    } finally {
      setSavingId(null);
    }
  }

  const meta = {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý yêu cầu bảo trì"
        subtitle="Theo dõi và cập nhật tiến độ các yêu cầu của người thuê."
        action={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => setRefreshKey((current) => current + 1)}
          >
            Làm mới
          </Button>
        }
      />
      {error && <Alert variant="danger">{error}</Alert>}
      <Card>
        <CardBody>
          {isLoading ? (
            <Loading label="Đang tải yêu cầu..." />
          ) : requests.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="h-6 w-6" />}
              title="Chưa có yêu cầu bảo trì"
              description="Yêu cầu mới của người thuê sẽ hiển thị tại đây."
            />
          ) : (
            <div className="space-y-4">
              {requests.map((request) => {
                const room =
                  typeof request.roomId === 'object' ? request.roomId : null;
                const property =
                  room && typeof room.propertyId === 'object'
                    ? room.propertyId
                    : null;
                const tenant =
                  request.tenantId && typeof request.tenantId === 'object'
                    ? request.tenantId
                    : null;
                const edit = getEdit(request);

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
                          {room?.name ?? 'Phòng'}
                          {property ? ` · ${property.name}` : ''}
                          {tenant ? ` · ${tenant.fullName}` : ''}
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
                    <div className="mt-4 grid gap-3 sm:grid-cols-[200px_1fr_auto] sm:items-end">
                      <label className="block space-y-1.5 text-sm font-medium">
                        Trạng thái
                        <Select
                          value={edit.status}
                          onChange={(event) =>
                            updateEdit(request, {
                              status: event.target.value as MaintenanceStatus,
                            })
                          }
                          options={getNextStatus(request.status).map((status) => ({
                            value: status,
                            label:
                              status === 'NEW'
                                ? 'Mới tiếp nhận'
                                : status === 'PROCESSING'
                                  ? 'Đang xử lý'
                                  : 'Hoàn thành',
                          }))}
                        />
                      </label>
                      <label className="block space-y-1.5 text-sm font-medium">
                        Ghi chú xử lý
                        <Textarea
                          value={edit.ownerNote}
                          onChange={(event) =>
                            updateEdit(request, { ownerNote: event.target.value })
                          }
                          maxLength={1000}
                          rows={2}
                        />
                      </label>
                      <Button
                        isLoading={savingId === request.id}
                        onClick={() => void saveRequest(request)}
                      >
                        Lưu
                      </Button>
                    </div>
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
