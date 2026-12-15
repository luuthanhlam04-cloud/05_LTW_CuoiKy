import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { FormField } from '../../components/forms/FormField';
import { Loading } from '../../components/common/Loading';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Textarea } from '../../components/ui/Textarea';
import { PageHeader } from '../../components/layout/PageHeader';
import { propertyService } from '../../services/propertyService';
import { roomService } from '../../services/roomService';
import type { Property } from '../../services/propertyService';
import type { UploadedImage } from '../../types/api';
import { getApiErrorMessage } from '../../utils/format';

const numericField = (label: string, minimum: number, integer = false) => z.string()
  .trim()
  .min(1, `${label} là bắt buộc`)
  .refine((value) => {
    const number = Number(value);
    return Number.isFinite(number) && number >= minimum && (!integer || Number.isInteger(number));
  }, integer ? `${label} phải là số nguyên từ ${minimum} trở lên` : `${label} phải từ ${minimum} trở lên`)
  .transform(Number);

const roomSchema = z.object({
  propertyId: z.string().min(1, 'Vui lòng chọn nhà trọ'),
  name: z.string().trim().min(1, 'Vui lòng nhập tên phòng').max(100),
  area: numericField('Diện tích', 0.01),
  rentPrice: numericField('Giá thuê', 0, true),
  electricityUnitPrice: numericField('Giá điện', 0, true),
  waterUnitPrice: numericField('Giá nước', 0, true),
  serviceFee: numericField('Phí dịch vụ', 0, true),
  description: z.string().trim().max(2000, 'Mô tả tối đa 2000 ký tự'),
});

type RoomFormInput = z.input<typeof roomSchema>;
type RoomFormValues = z.output<typeof roomSchema>;

export default function RoomFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [properties, setProperties] = useState<Property[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const pendingUploads = useRef<UploadedImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RoomFormInput, unknown, RoomFormValues>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      propertyId: '',
      name: '',
      area: '',
      rentPrice: '',
      electricityUnitPrice: '',
      waterUnitPrice: '',
      serviceFee: '',
      description: '',
    },
  });

  useEffect(() => {
    const loadForm = async () => {
      try {
        const propertyData = await propertyService.getAll({ isActive: true });
        if (id) {
          const room = await roomService.getById(id);
          const propertyId = typeof room.propertyId === 'object'
            ? room.propertyId.id || room.propertyId._id || ''
            : room.propertyId;
          if (!propertyData.some((property) => (property.id || property._id) === propertyId)) {
            const currentProperty = await propertyService.getById(propertyId);
            propertyData.push(currentProperty);
          }
          setProperties(propertyData);
          reset({
            propertyId,
            name: room.name,
            area: String(room.area),
            rentPrice: String(room.rentPrice),
            electricityUnitPrice: String(room.electricityUnitPrice),
            waterUnitPrice: String(room.waterUnitPrice),
            serviceFee: String(room.serviceFee),
            description: room.description ?? '',
          });
          setImages(room.images ?? []);
        } else {
          setProperties(propertyData);
        }
        if (!id && propertyData.length > 0) {
          reset((current) => ({ ...current, propertyId: propertyData[0].id || propertyData[0]._id || '' }));
        }
      } catch (error) {
        setPageError(getApiErrorMessage(error, 'Không thể tải dữ liệu nhà trọ/phòng.'));
      } finally {
        setInitialLoading(false);
      }
    };
    void loadForm();
  }, [id, reset]);

  const cleanupNewUploads = async (assets: UploadedImage[]) => {
    const ids = assets.map((asset) => asset.publicId);
    if (ids.length > 0) await roomService.cleanupImages(ids);
  };

  useEffect(() => () => {
    const assets = pendingUploads.current;
    if (assets.length > 0) {
      void cleanupNewUploads(assets).catch((error: unknown) => {
        console.error('Unable to clean up uncommitted room images', error);
      });
    }
  }, []);

  const onSubmit = handleSubmit(async (values) => {
    setPageError('');
    setLoading(true);
    const unreferencedUploads = pendingUploads.current.filter((asset) => !images.includes(asset.url));
    try {
      await cleanupNewUploads(unreferencedUploads);
      const removedIds = new Set(unreferencedUploads.map((asset) => asset.publicId));
      pendingUploads.current = pendingUploads.current.filter((asset) => !removedIds.has(asset.publicId));
    } catch (error) {
      setPageError(`Không thể dọn ảnh đã xóa: ${getApiErrorMessage(error)}.`);
      setLoading(false);
      return;
    }
    try {
      const payload = { ...values, images };
      if (id) await roomService.update(id, payload);
      else await roomService.create(payload);
      pendingUploads.current = [];
      navigate('/owner/rooms');
    } catch (error) {
      let cleanupMessage = '';
      const failedUploads = pendingUploads.current;
      setImages((current) => current.filter((url) => !failedUploads.some((asset) => asset.url === url)));
      try {
        await cleanupNewUploads(failedUploads);
        pendingUploads.current = [];
      } catch (cleanupError) {
        cleanupMessage = ` Ảnh tải lên chưa được dọn sạch: ${getApiErrorMessage(cleanupError)}.`;
      }
      setPageError(`${getApiErrorMessage(error, 'Không thể lưu thông tin phòng.')}${cleanupMessage}`);
    } finally {
      setLoading(false);
    }
  });

  const handleImageUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (selected.length + images.length > 5) {
      setPageError('Tổng số hình ảnh tối đa là 5.');
      return;
    }
    setUploading(true);
    setPageError('');
    try {
      const uploaded = await roomService.uploadImages(selected);
      setImages((current) => [...current, ...uploaded.map((asset) => asset.url)]);
      pendingUploads.current = [...pendingUploads.current, ...uploaded];
    } catch (error) {
      setPageError(getApiErrorMessage(error, 'Không thể tải hình ảnh lên.'));
    } finally {
      setUploading(false);
    }
  };

  const removeImage = async (url: string) => {
    setImages((current) => current.filter((image) => image !== url));
    const asset = pendingUploads.current.find((item) => item.url === url);
    if (!asset) return;
    try {
      await cleanupNewUploads([asset]);
      pendingUploads.current = pendingUploads.current.filter((item) => item.publicId !== asset.publicId);
    } catch (error) {
      setPageError(`Ảnh đã được bỏ khỏi biểu mẫu nhưng chưa thể xóa khỏi Cloudinary: ${getApiErrorMessage(error)}.`);
    }
  };

  const handleCancel = async () => {
    try {
      await cleanupNewUploads(pendingUploads.current);
      pendingUploads.current = [];
      navigate('/owner/rooms');
    } catch (error) {
      setPageError(`Không thể dọn ảnh mới tải lên: ${getApiErrorMessage(error)}.`);
    }
  };

  if (initialLoading) return <Loading />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={isEdit ? 'Chỉnh sửa phòng' : 'Thêm phòng mới'}
        subtitle="Nhập thông tin phòng và đơn giá áp dụng."
        backTo="/owner/rooms"
        backLabel="Danh sách phòng"
      />
      {pageError && <Alert variant="danger" className="mb-5">{pageError}</Alert>}
      {properties.length === 0 && (
        <Alert variant="warning" className="mb-5">
          Bạn cần tạo nhà trọ trước khi thêm phòng. <Link className="font-semibold underline" to="/owner/properties/new">Tạo nhà trọ</Link>
        </Alert>
      )}
      <form onSubmit={onSubmit} noValidate>
        <Card>
          <CardBody className="space-y-5">
            <FormField label="Nhà trọ" htmlFor="room-property" required error={errors.propertyId?.message}>
              <Select
                id="room-property"
                options={properties.map((property) => ({
                  value: property.id || property._id || '',
                  label: `${property.name}${property.isActive ? '' : ' (Đã ngừng)'}`,
                  disabled: !property.isActive,
                }))}
                placeholder="Chọn nhà trọ"
                hasError={Boolean(errors.propertyId)}
                {...register('propertyId')}
              />
            </FormField>
            <FormField label="Tên phòng" htmlFor="room-name" required error={errors.name?.message}>
              <Input id="room-name" {...register('name')} hasError={Boolean(errors.name)} />
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Diện tích (m²)" htmlFor="room-area" required error={errors.area?.message}>
                <Input id="room-area" type="number" min="0.01" step="any" {...register('area')} hasError={Boolean(errors.area)} />
              </FormField>
              <FormField label="Giá thuê (₫/tháng)" htmlFor="room-rent" required error={errors.rentPrice?.message}>
                <Input id="room-rent" type="number" min="0" step="1" {...register('rentPrice')} hasError={Boolean(errors.rentPrice)} />
              </FormField>
              <FormField label="Giá điện (₫/kWh)" htmlFor="room-electricity" required error={errors.electricityUnitPrice?.message}>
                <Input id="room-electricity" type="number" min="0" step="1" {...register('electricityUnitPrice')} hasError={Boolean(errors.electricityUnitPrice)} />
              </FormField>
              <FormField label="Giá nước (₫/m³)" htmlFor="room-water" required error={errors.waterUnitPrice?.message}>
                <Input id="room-water" type="number" min="0" step="1" {...register('waterUnitPrice')} hasError={Boolean(errors.waterUnitPrice)} />
              </FormField>
              <FormField label="Phí dịch vụ (₫)" htmlFor="room-service-fee" required error={errors.serviceFee?.message}>
                <Input id="room-service-fee" type="number" min="0" step="1" {...register('serviceFee')} hasError={Boolean(errors.serviceFee)} />
              </FormField>
            </div>
            <FormField label="Mô tả" htmlFor="room-description" error={errors.description?.message}>
              <Textarea id="room-description" rows={4} {...register('description')} hasError={Boolean(errors.description)} />
            </FormField>
            <FormField label="Hình ảnh" htmlFor="room-images" helperText="JPG, PNG hoặc WebP; tối đa 5 ảnh, 5 MB mỗi ảnh.">
              <Input
                id="room-images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading || images.length >= 5}
                onChange={(event) => {
                  void handleImageUpload(event.target.files);
                  event.target.value = '';
                }}
              />
              {uploading && <p className="text-xs text-zinc-500">Đang tải ảnh lên...</p>}
            </FormField>
            {images.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {images.map((url) => (
                  <div key={url} className="w-28">
                    <img src={url} alt="Ảnh phòng" className="h-20 w-28 rounded-lg object-cover" />
                    <Button type="button" variant="ghost" size="sm" disabled={uploading || loading} onClick={() => void removeImage(url)}>Xóa ảnh</Button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-3 border-t border-stone-200 pt-5 dark:border-zinc-800">
              <Button type="button" variant="outline" disabled={uploading || loading} onClick={() => void handleCancel()}>Hủy</Button>
              <Button type="submit" isLoading={loading} disabled={uploading || properties.length === 0}>Lưu phòng</Button>
            </div>
          </CardBody>
        </Card>
      </form>
    </div>
  );
}
