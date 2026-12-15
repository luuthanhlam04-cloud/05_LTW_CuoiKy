import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { FormField } from '../../components/forms/FormField';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { PageHeader } from '../../components/layout/PageHeader';
import { ROUTES as R } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../utils/format';
import { apiClient } from '../../services/apiClient';
import type { ApiSuccessResponse } from '../../types/api';
import type { AuthUser } from '../../types/auth';

const contact = z.object({
  fullName: z.string().trim().min(1, 'Nhập họ tên').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{8,15}$/, 'Nhập từ 8 đến 15 chữ số'),
  email: z.string().trim().email('Email không hợp lệ').max(255),
});
export function ProfilePage() {
  return <ContactForm create={false} />;
}
export function CreateTenantPage() {
  return <ContactForm create />;
}
function ContactForm({ create }: { create: boolean }) {
  const { user, token, setSession } = useAuth();
  const go = useNavigate();
  const [error, fail] = useState('');
  const [saved, save] = useState(false);
  const [temporary, setTemporary] = useState('');
  const [feedback, notify] = useState('');
  const home = user?.role === 'OWNER' ? R.OWNER_DASHBOARD : R.TENANT_DASHBOARD;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof contact>>({
    resolver: zodResolver(contact),
    defaultValues: create
      ? {}
      : { email: user?.email, fullName: user?.fullName, phone: user?.phone },
  });
  const submit = handleSubmit(async (values) => {
    fail('');
    save(false);
    try {
      if (create) {
        const res = await apiClient.post<ApiSuccessResponse<{ temporaryPassword: string }>>(
          '/users/tenants',
          values,
        );
        setTemporary(res.data.data.temporaryPassword);
      } else {
        const { fullName, phone } = values;
        const res = await apiClient.patch<ApiSuccessResponse<AuthUser>>('/auth/profile', {
          fullName,
          phone,
        });
        setSession(res.data.data, token!);
        save(true);
      }
    } catch (e) {
      fail(getApiErrorMessage(e));
    }
  });
  async function copy() {
    try {
      await navigator.clipboard.writeText(temporary);
      notify('Đã sao chép mật khẩu.');
    } catch {
      notify('Không thể sao chép tự động. Hãy chọn mật khẩu và sao chép thủ công.');
    }
  }
  return (
    <section className="mx-auto max-w-xl space-y-5 py-6">
      <PageHeader
        title={create ? 'Thêm người thuê' : 'Hồ sơ cá nhân'}
        backTo={create ? R.OWNER_TENANTS : home}
      />
      <Card>
        <CardBody>
          {temporary ? (
            <div className="space-y-4">
              <Alert variant="success">
                Đã tạo tài khoản. Mật khẩu tạm chỉ hiển thị một lần. Hãy chuyển riêng cho người
                thuê.
              </Alert>
              <code className="block select-all text-xl dark:text-white">{temporary}</code>
              <Button onClick={copy}>Sao chép mật khẩu</Button>
              <p role="status" className="dark:text-white">
                {feedback}
              </p>
              <Button variant="outline" onClick={() => go(R.OWNER_TENANTS, { replace: true })}>
                Về danh sách
              </Button>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={submit}>
              {error && <Alert variant="danger">{error}</Alert>}
              {saved && <Alert variant="success">Đã lưu hồ sơ.</Alert>}
              {(['fullName', 'email', 'phone'] as const).map((key) => (
                <FormField
                  key={key}
                  htmlFor={key}
                  label={
                    { fullName: 'Họ và tên', email: 'Email', phone: 'Số điện thoại' }[key]
                  }
                  error={errors[key]?.message}
                >
                  <Input
                    id={key}
                    type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
                    readOnly={!create && key === 'email'}
                    {...register(key)}
                  />
                </FormField>
              ))}
              <div className="flex flex-wrap gap-3">
                <Button type="submit" isLoading={isSubmitting}>
                  {create ? 'Tạo tài khoản' : 'Lưu thay đổi'}
                </Button>
                {!create && (
                  <Button variant="outline" onClick={() => go(R.CHANGE_PASSWORD)}>
                    Đổi mật khẩu
                  </Button>
                )}
              </div>
            </form>
          )}
        </CardBody>
      </Card>
    </section>
  );
}
const password = z
  .object({
    currentPassword: z.string().min(1, 'Nhập mật khẩu hiện tại'),
    newPassword: z
      .string()
      .min(8, 'Cần ít nhất 8 ký tự')
      .refine((v) => new TextEncoder().encode(v).length <= 72, 'Tối đa 72 byte'),
    confirm: z.string(),
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ['newPassword'],
    message: 'Hãy chọn mật khẩu khác',
  })
  .refine((v) => v.confirm === v.newPassword, {
    path: ['confirm'],
    message: 'Mật khẩu chưa khớp',
  });
export function ChangePasswordPage() {
  const { user, token, setSession, logout } = useAuth();
  const go = useNavigate();
  const [error, fail] = useState('');
  const required = user?.role === 'TENANT' && user.mustChangePassword;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(password) });
  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    fail('');
    try {
      const res = await apiClient.patch<ApiSuccessResponse<AuthUser>>(
        '/auth/change-password',
        { currentPassword, newPassword },
      );
      setSession(res.data.data, token!);
      go(required ? R.TENANT_DASHBOARD : R.PROFILE, { replace: true });
    } catch (e) {
      fail(getApiErrorMessage(e));
    }
  });
  return (
    <section className="mx-auto max-w-xl space-y-5 py-6">
      <PageHeader title="Đổi mật khẩu" backTo={required ? undefined : R.PROFILE} />
      <Card>
        <CardBody>
          <form className="space-y-4" onSubmit={submit}>
            {required && <Alert>Hãy thay mật khẩu tạm trước khi tiếp tục.</Alert>}
            {error && <Alert variant="danger">{error}</Alert>}
            {(['currentPassword', 'newPassword', 'confirm'] as const).map((key) => (
              <FormField
                key={key}
                htmlFor={key}
                label={
                  {
                    currentPassword: 'Mật khẩu hiện tại',
                    newPassword: 'Mật khẩu mới',
                    confirm: 'Nhập lại mật khẩu mới',
                  }[key]
                }
                error={errors[key]?.message}
              >
                <Input
                  id={key}
                  type="password"
                  autoComplete={
                    key === 'currentPassword' ? 'current-password' : 'new-password'
                  }
                  {...register(key)}
                />
              </FormField>
            ))}
            <div className="flex gap-3">
              <Button type="submit" isLoading={isSubmitting}>
                Đổi mật khẩu
              </Button>
              <Button
                variant="outline"
                disabled={isSubmitting}
                onClick={() => {
                  logout();
                  go(R.LOGIN, { replace: true });
                }}
              >
                Đăng xuất
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </section>
  );
}
