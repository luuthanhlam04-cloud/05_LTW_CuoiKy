import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../../../components/common/EmptyState';
import { Loading } from '../../../components/common/Loading';
import { StatusLabel } from '../../../components/common/StatusLabel';
import { PageHeader } from '../../../components/layout/PageHeader';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { ROUTES } from '../../../constants/routes';
import { useModal } from '../../../hooks/useModal';
import { useAppDispatch, useAppSelector } from '../../../store';
import {
  clearSelectedContract,
  endContractThunk,
  fetchContractById,
} from '../../../store/slices/contractSlice';
import {
  formatDateTimeVN,
  formatDateVN,
  formatNumberVN,
} from '../../../utils/format';
import { ContractPriceSnapshotCard } from './components/ContractPriceSnapshotCard';
import { EndContractModal } from './components/EndContractModal';

export function ContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { selectedContract: contract, detailStatus, mutationStatus, error } =
    useAppSelector((state) => state.contracts);

  const endModal = useModal();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      void dispatch(fetchContractById(id));
    }
    return () => {
      dispatch(clearSelectedContract());
    };
  }, [dispatch, id]);

  const handleConfirmEnd = async (note?: string) => {
    if (!id) return;
    const resultAction = await dispatch(
      endContractThunk({ id, payload: note ? { note } : {} })
    );
    if (endContractThunk.fulfilled.match(resultAction)) {
      endModal.close();
      setSuccessMessage(
        'Hợp đồng đã kết thúc và phòng đã chuyển về trạng thái trống.'
      );
    }
  };

  if (detailStatus === 'loading') {
    return <Loading label="Đang tải chi tiết hợp đồng..." />;
  }

  if (detailStatus === 'failed' || !contract) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Chi tiết hợp đồng"
          backTo={ROUTES.OWNER_CONTRACTS}
          backLabel="Quay lại danh sách hợp đồng"
        />
        {error ? (
          <Alert variant="danger" title="Không thể tải hợp đồng">
            {error}
          </Alert>
        ) : (
          <EmptyState
            title="Không tìm thấy hợp đồng"
            description="Hợp đồng không tồn tại hoặc bạn không có quyền truy cập."
            action={
              <Button onClick={() => navigate(ROUTES.OWNER_CONTRACTS)}>
                Về danh sách hợp đồng
              </Button>
            }
          />
        )}
      </div>
    );
  }

  const room = typeof contract.roomId === 'string' ? null : contract.roomId;
  const property =
    room && typeof room.propertyId !== 'string' ? room.propertyId : null;
  const tenant = typeof contract.tenantId === 'string' ? null : contract.tenantId;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hợp đồng phòng ${room ? room.name : String(contract.roomId)}`}
        subtitle={`Mã hợp đồng: ${contract.id || contract._id}`}
        backTo={ROUTES.OWNER_CONTRACTS}
        backLabel="Quay lại danh sách hợp đồng"
        action={
          <div className="flex items-center gap-3">
            <StatusLabel status={contract.status} />
            {contract.status === 'ACTIVE' && (
              <Button variant="danger" size="sm" onClick={() => endModal.open()}>
                Kết thúc hợp đồng
              </Button>
            )}
          </div>
        }
      />

      {successMessage && (
        <Alert variant="success" onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {contract.status === 'ENDED' && (
        <Alert variant="info" title="Hợp đồng đã thanh lý">
          Hợp đồng kết thúc vào{' '}
          <strong className="tabular-nums">{formatDateTimeVN(contract.actualEndDate)}</strong>{' '}
          và được lưu ở chế độ chỉ đọc để đối chiếu lịch sử. Nếu cho thuê lại phòng này, hãy
          tạo hợp đồng mới.
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Thông tin phòng & Người thuê" />
          <CardBody className="space-y-3 text-sm">
            <div className="rounded border border-gray-200 p-3 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Phòng thuê</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {room ? `${room.name} (${room.area} m²)` : String(contract.roomId)}
                </p>
                {room && <StatusLabel status={room.status} />}
              </div>
              {property && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {property.name} — {property.address}
                </p>
              )}
            </div>

            <div className="rounded border border-gray-200 p-3 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Người thuê</p>
              {tenant ? (
                <div className="mt-1 space-y-0.5">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">
                    {tenant.fullName}
                  </p>
                  <p className="text-xs text-gray-500 tabular-nums dark:text-gray-400">
                    SĐT: {tenant.phone} · Email: {tenant.email}
                  </p>
                </div>
              ) : (
                <p className="mt-1 font-mono text-xs">{String(contract.tenantId)}</p>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Thời hạn & Ghi chú" />
          <CardBody className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className="rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">Ngày bắt đầu</p>
                <p className="mt-0.5 font-semibold text-gray-900 dark:text-gray-100">
                  {formatDateVN(contract.startDate)}
                </p>
              </div>
              <div className="rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Ngày kết thúc dự kiến
                </p>
                <p className="mt-0.5 font-semibold text-gray-900 dark:text-gray-100">
                  {formatDateVN(contract.expectedEndDate)}
                </p>
              </div>
              <div className="rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Ngày kết thúc thực tế
                </p>
                <p className="mt-0.5 font-semibold text-gray-900 dark:text-gray-100">
                  {formatDateTimeVN(contract.actualEndDate)}
                </p>
              </div>
              <div className="rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/50">
                <p className="text-xs text-gray-500 dark:text-gray-400">Ngày tạo bản ghi</p>
                <p className="mt-0.5 font-semibold text-gray-900 dark:text-gray-100">
                  {formatDateTimeVN(contract.createdAt)}
                </p>
              </div>
            </div>

            <div className="rounded border border-gray-200 p-3 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Ghi chú</p>
              <p className="mt-1 whitespace-pre-wrap text-gray-700 dark:text-gray-200">
                {contract.note || 'Không có ghi chú.'}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      <ContractPriceSnapshotCard
        rentPrice={contract.rentPrice}
        electricityUnitPrice={contract.electricityUnitPrice}
        waterUnitPrice={contract.waterUnitPrice}
        serviceFee={contract.serviceFee}
        depositAmount={contract.depositAmount}
      />

      <Card>
        <CardHeader title="Chỉ số điện nước bàn giao" />
        <CardBody>
          {contract.baseline ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/40">
                <p className="text-xs text-gray-500 dark:text-gray-400">Chỉ số điện ban đầu</p>
                <p className="mt-1 text-lg font-semibold text-gray-900 tabular-nums dark:text-gray-100">
                  {formatNumberVN(contract.baseline.electricityCurrent)} kWh
                </p>
              </div>
              <div className="rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/40">
                <p className="text-xs text-gray-500 dark:text-gray-400">Chỉ số nước ban đầu</p>
                <p className="mt-1 text-lg font-semibold text-gray-900 tabular-nums dark:text-gray-100">
                  {formatNumberVN(contract.baseline.waterCurrent)} m³
                </p>
              </div>
              <div className="rounded border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/40">
                <p className="text-xs text-gray-500 dark:text-gray-400">Thời điểm bàn giao</p>
                <p className="mt-1 text-sm font-semibold text-gray-900 tabular-nums dark:text-gray-100">
                  {formatDateTimeVN(contract.baseline.recordedAt)}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Chưa có dữ liệu chỉ số bàn giao cho hợp đồng này.
            </p>
          )}
        </CardBody>
      </Card>

      <EndContractModal
        contract={contract}
        isOpen={endModal.isOpen}
        isSubmitting={mutationStatus === 'loading'}
        onClose={endModal.close}
        onConfirm={handleConfirmEnd}
      />
    </div>
  );
}
