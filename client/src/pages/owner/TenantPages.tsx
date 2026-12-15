import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { PageHeader } from '../../components/layout/PageHeader';
import { Table } from '../../components/common/Table';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Loading } from '../../components/common/Loading';
import { ROUTES as R } from '../../constants/routes';
import { getApiErrorMessage } from '../../utils/format';
import { apiClient } from '../../services/apiClient';
import type { ApiSuccessResponse } from '../../types/api';
import type { TenantSummary } from '../../types/room';
const base = '/users/tenants';
function useTenants<T>(path: string) {
  const [result, set] = useState<ApiSuccessResponse<T>>();
  const [error, fail] = useState('');
  const [version, refresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    set(undefined);
    fail('');
    const timer = setTimeout(() => {
      apiClient
        .get<ApiSuccessResponse<T>>(path, { signal: controller.signal })
        .then((r) => {
          if (!controller.signal.aborted) set(r.data);
        })
        .catch((e) => {
          if (!controller.signal.aborted) fail(getApiErrorMessage(e));
        });
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path, version]);
  const retry = () => refresh((n) => n + 1);
  return {
    result,
    retry,
    pending: error ? (
      <Alert variant="danger">
        {error} <Button onClick={retry}>Thử lại</Button>
      </Alert>
    ) : (
      <Loading />
    ),
  };
}
function status(t: TenantSummary) {
  return (
    <Badge variant={t.isActive ? 'success' : 'neutral'}>
      {t.isActive ? 'Hoạt động' : 'Đã khóa'}
    </Badge>
  );
}
export function TenantListPage() {
  const go = useNavigate();
  const [page, setPage] = useState(1);
  const [search, find] = useState('');
  const [active, filter] = useState('');
  const params = new URLSearchParams({ page: String(page), search });
  if (active) params.set('isActive', active);
  const { result, pending } = useTenants<TenantSummary[]>(base + '?' + params);
  return (
    <section className="space-y-5">
      <PageHeader
        title="Người thuê"
        action={<Button onClick={() => go(R.OWNER_TENANT_NEW)}>Thêm người thuê</Button>}
      />
      <Card>
        <CardBody>
          <div className="mb-5 grid gap-3 sm:grid-cols-[2fr_1fr]">
            <Input
              aria-label="Tìm người thuê"
              type="search"
              placeholder="Tên, email hoặc số điện thoại"
              maxLength={120}
              value={search}
              onChange={(e) => {
                find(e.target.value);
                setPage(1);
              }}
            />
            <Select
              aria-label="Trạng thái"
              options={[
                { value: '', label: 'Tất cả trạng thái' },
                { value: 'true', label: 'Hoạt động' },
                { value: 'false', label: 'Đã khóa' },
              ]}
              value={active}
              onChange={(e) => {
                filter(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {!result ? (
            pending
          ) : result.data.length === 0 ? (
            <EmptyState
              title="Không tìm thấy người thuê"
              description="Thử thay đổi từ khóa hoặc bộ lọc."
            />
          ) : (
            <>
              <Table
                data={result.data}
                rowKey={(t) => t._id}
                columns={[
                  {
                    key: 'name',
                    header: 'Họ tên',
                    render: (t) => (
                      <Link
                        className="font-medium text-teal-700 underline dark:text-teal-300"
                        to={R.OWNER_TENANTS + '/' + t._id}
                      >
                        {t.fullName}
                      </Link>
                    ),
                  },
                  { key: 'email', header: 'Email', render: (t) => t.email },
                  { key: 'phone', header: 'Điện thoại', render: (t) => t.phone },
                  { key: 'status', header: 'Trạng thái', render: status },
                ]}
              />
              {result.meta && <Pagination meta={result.meta} onPageChange={setPage} />}
            </>
          )}
        </CardBody>
      </Card>
    </section>
  );
}
export function TenantDetailPage() {
  const { id } = useParams();
  const { result, pending, retry } = useTenants<TenantSummary>(base + '/' + id);
  const [open, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  async function deactivate() {
    setBusy(true);
    fail('');
    try {
      await apiClient.patch(base + '/' + id + '/deactivate');
      retry();
    } catch (e) {
      fail(getApiErrorMessage(e));
    } finally {
      show(false);
      setBusy(false);
    }
  }
  const tenant = result?.data;
  return (
    <section className="space-y-5">
      <PageHeader title="Thông tin người thuê" backTo={R.OWNER_TENANTS} />
      {error && (
        <Alert variant="danger">
          {error}{' '}
          <Button
            onClick={() => {
              fail('');
              retry();
            }}
          >
            Tải lại
          </Button>
        </Alert>
      )}
      {!tenant ? (
        pending
      ) : (
        <Card>
          <CardBody>
            <div className="space-y-4 dark:text-zinc-100">
              <h2 className="text-xl font-semibold">{tenant.fullName}</h2>
              {status(tenant)}
              <p>{tenant.email}</p>
              <p>{tenant.phone}</p>
              {tenant.isActive && (
                <Button variant="danger" onClick={() => show(true)}>
                  Vô hiệu hóa
                </Button>
              )}
              <ConfirmDialog
                isOpen={open}
                title="Vô hiệu hóa tài khoản?"
                description={
                  tenant.fullName +
                  ' sẽ không thể đăng nhập. Lịch sử hợp đồng và hóa đơn được giữ lại.'
                }
                variant="danger"
                confirmLabel="Vô hiệu hóa"
                onClose={() => show(false)}
                onConfirm={deactivate}
                isLoading={busy}
              />
            </div>
          </CardBody>
        </Card>
      )}
    </section>
  );
}
