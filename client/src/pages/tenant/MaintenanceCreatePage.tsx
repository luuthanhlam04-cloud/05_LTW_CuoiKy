import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loading } from '../../components/common/Loading';
import { PageHeader } from '../../components/layout/PageHeader';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { ROUTES } from '../../constants/routes';
import { contractService } from '../../services/contractService';
import { maintenanceService } from '../../services/maintenanceService';
import type { Contract, ContractRoomRef } from '../../types/contract';
import { getApiErrorMessage } from '../../utils/format';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function MaintenanceCreatePage() {
  const navigate = useNavigate();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [roomId, setRoomId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadContracts() {
      setError(null);
      try {
        const result = await contractService.getTenantContracts({
          page: 1,
          limit: 100,
          status: 'ACTIVE',
        });
        setContracts(result.items);
      } catch (requestError) {
        setError(getApiErrorMessage(requestError, 'Không thể tải phòng đang thuê.'));
      } finally {
        setIsLoading(false);
      }
    }
    void loadContracts();
  }, []);

  const activeRooms = contracts
    .filter((contract) => contract.status === 'ACTIVE')
    .map((contract) =>
      typeof contract.roomId === 'object' ? (contract.roomId as ContractRoomRef) : null
    )
    .filter((room): room is ContractRoomRef => room !== null);

  function handleFilesChange(fileList: FileList | null) {
    const selectedFiles = Array.from(fileList ?? []);
    if (selectedFiles.length > 5) {
      setError('Bạn chỉ có thể gửi tối đa 5 ảnh.');
      setFiles([]);
      return;
    }
    if (selectedFiles.some((file) => file.size > MAX_FILE_SIZE)) {
      setError('Mỗi ảnh không được vượt quá 5 MB.');
      setFiles([]);
      return;
    }
    setError(null);
    setFiles(selectedFiles);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!roomId) {
      setError('Vui lòng chọn phòng đang thuê.');
      return;
    }

    setIsSaving(true);
    setError(null);
    const formData = new FormData();
    formData.append('roomId', roomId);
    formData.append('title', title);
    formData.append('description', description);
    files.forEach((file) => formData.append('images', file));

    try {
      await maintenanceService.createRequest(formData);
      navigate(ROUTES.TENANT_MAINTENANCE);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Không thể gửi yêu cầu bảo trì.'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gửi yêu cầu bảo trì"
        subtitle="Mô tả tình trạng phòng để chủ nhà có thể hỗ trợ."
        backTo={ROUTES.TENANT_MAINTENANCE}
        backLabel="Danh sách yêu cầu"
      />
      {error && <Alert variant="danger">{error}</Alert>}
      {isLoading ? (
        <Loading label="Đang tải hợp đồng..." />
      ) : activeRooms.length === 0 ? (
        <Alert variant="info">
          Bạn cần có hợp đồng đang hiệu lực để gửi yêu cầu bảo trì.{' '}
          <Link className="font-medium underline" to={ROUTES.TENANT_CONTRACT}>
            Xem hợp đồng
          </Link>
        </Alert>
      ) : (
        <Card>
          <CardBody>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <label className="block space-y-1.5 text-sm font-medium">
                Phòng đang thuê
                <Select
                  value={roomId}
                  onChange={(event) => setRoomId(event.target.value)}
                  placeholder="Chọn phòng"
                  required
                  options={activeRooms.map((room) => {
                    const property =
                      typeof room.propertyId === 'object' ? room.propertyId : null;
                    return {
                      value: room._id,
                      label: property ? `${room.name} · ${property.name}` : room.name,
                    };
                  })}
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Tiêu đề
                <Input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={150}
                  required
                  placeholder="Ví dụ: Vòi nước bị rò"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Mô tả
                <Textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={2000}
                  rows={5}
                  required
                  placeholder="Mô tả chi tiết vấn đề..."
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Ảnh minh họa (không bắt buộc)
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={(event) => handleFilesChange(event.target.files)}
                />
                <span className="block text-xs font-normal text-zinc-500">
                  Tối đa 5 ảnh, mỗi ảnh không quá 5 MB.
                </span>
              </label>
              {files.length > 0 && (
                <p className="text-sm text-zinc-500">
                  Đã chọn: {files.map((file) => file.name).join(', ')}
                </p>
              )}
              <div className="flex gap-2">
                <Button type="submit" isLoading={isSaving}>
                  Gửi yêu cầu
                </Button>
                <Link to={ROUTES.TENANT_MAINTENANCE}>
                  <Button variant="outline">Hủy</Button>
                </Link>
              </div>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
