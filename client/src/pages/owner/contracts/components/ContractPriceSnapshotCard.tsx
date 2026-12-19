import { Card, CardBody, CardHeader } from '../../../../components/ui/Card';
import { formatVnd } from '../../../../utils/format';

export interface ContractPriceSnapshotCardProps {
  rentPrice: number;
  electricityUnitPrice: number;
  waterUnitPrice: number;
  serviceFee: number;
  depositAmount?: number;
  isPreview?: boolean;
}

export function ContractPriceSnapshotCard({
  rentPrice,
  electricityUnitPrice,
  waterUnitPrice,
  serviceFee,
  depositAmount,
  isPreview = false,
}: ContractPriceSnapshotCardProps) {
  const rows = [
    { label: 'Tiền thuê phòng / tháng', value: formatVnd(rentPrice) },
    { label: 'Đơn giá điện / kWh', value: formatVnd(electricityUnitPrice) },
    { label: 'Đơn giá nước / m³', value: formatVnd(waterUnitPrice) },
    { label: 'Phí dịch vụ cố định / tháng', value: formatVnd(serviceFee) },
    ...(depositAmount !== undefined
      ? [{ label: 'Tiền đặt cọc', value: formatVnd(depositAmount) }]
      : []),
  ];

  return (
    <Card>
      <CardHeader
        title={isPreview ? 'Đơn giá áp dụng theo phòng hiện tại' : 'Đơn giá đã chốt theo hợp đồng'}
        subtitle={
          isPreview
            ? 'Lưu cố định vào hợp đồng khi tạo.'
            : 'Không đổi khi sửa giá phòng sau này.'
        }
        action={
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Giá cố định
          </span>
        }
      />
      <CardBody>
        <dl className="divide-y divide-gray-200 dark:divide-gray-800">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0"
            >
              <dt className="text-sm text-gray-600 dark:text-gray-400">{row.label}</dt>
              <dd className="text-sm font-semibold text-gray-900 tabular-nums dark:text-gray-100">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </CardBody>
    </Card>
  );
}
