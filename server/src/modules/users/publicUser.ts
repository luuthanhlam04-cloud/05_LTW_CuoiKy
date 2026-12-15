import type { IUser } from './user.model';
export function publicUser(u: IUser) {
  const { fullName, email, phone, role, isActive, mustChangePassword } = u;
  return {
    id: String(u._id),
    _id: String(u._id),
    fullName,
    email,
    phone,
    role,
    isActive,
    mustChangePassword,
  };
}
