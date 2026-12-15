import { it, expect, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import app from '../../app';
import { env } from '../../config/env';
import { UserModel } from '../users/user.model';
import { ContractModel } from '../contracts/contract.model';

const id = '507f1f77bcf86cd799439001';
const tenantId = '507f1f77bcf86cd799439002';
const credentials = { email: 'demo@example.com', password: 'demo-password' };
const account = {
  _id: id,
  role: 'TENANT',
  fullName: 'Minh',
  phone: '0901234567',
  isActive: true,
  email: credentials.email,
  passwordHash: bcrypt.hashSync(credentials.password, 4),
  mustChangePassword: false,
};
const auth = '/api/v1/auth';
const tenants = '/api/v1/users/tenants';
function token(role = 'TENANT', expiresIn = 120) {
  return 'Bearer ' + jwt.sign({ sub: id, role }, env.JWT_SECRET, { expiresIn });
}
function session(role = 'TENANT', mustChangePassword = false) {
  const user = { ...account, role, mustChangePassword };
  vi.spyOn(UserModel, 'findById').mockReturnValue({
    select: () => ({ lean: async () => user }),
  } as never);
  return token(role);
}
function login(user: unknown, input = credentials) {
  vi.spyOn(UserModel, 'findOne').mockReturnValue({ select: async () => user } as never);
  return request(app)
    .post(auth + '/login')
    .send(input);
}
it('returns a two-hour HS256 JWT and a safe account', async () => {
  const { body } = await login(account).expect(200);
  const payload = jwt.verify(body.data.token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  }) as jwt.JwtPayload;
  expect(payload.sub).toBe(id);
  expect(payload.exp! - payload.iat!).toBe(7200);
  expect(body.data.user).not.toHaveProperty('passwordHash');
});
it('rejects wrong password', () =>
  login(account, { ...credentials, password: 'wrong' }).expect(401));
it('rejects unknown email', () => login(null).expect(401));
it('checks password before reporting inactive account', async () => {
  await login({ ...account, isActive: false }, { ...credentials, password: 'wrong' }).expect(
    401,
  );
  await login({ ...account, isActive: false }).expect(403);
});
it('rejects expired token', () =>
  request(app)
    .get(auth + '/me')
    .set('Authorization', token('TENANT', -30))
    .expect(401));
it('requires token', () =>
  request(app)
    .get(auth + '/me')
    .expect(401));
it('forbids tenant on owner endpoint', () =>
  request(app).get(tenants).set('Authorization', session()).expect(403));
it('blocks first-login profile edits', () =>
  request(app)
    .patch(auth + '/profile')
    .set('Authorization', session('TENANT', true))
    .send({ fullName: 'An' })
    .expect(403));
it('rejects extra profile fields', async () => {
  const { body } = await request(app)
    .patch(auth + '/profile')
    .set('Authorization', session())
    .send({ fullName: 'An', role: 'OWNER' })
    .expect(400);
  expect(body.error.code).toBe('VALIDATION_ERROR');
});
it('returns direct me data for first login', async () => {
  const header = session('TENANT', true);
  vi.mocked(UserModel.findById)
    .mockReturnValueOnce({ select: () => ({ lean: async () => account }) } as never)
    .mockReturnValueOnce(Promise.resolve({ ...account, mustChangePassword: true }) as never);
  const { body } = await request(app)
    .get(auth + '/me')
    .set('Authorization', header)
    .expect(200);
  expect(body.data).toMatchObject({ id, mustChangePassword: true });
  expect(body.data).not.toHaveProperty('passwordHash');
});
it('creates a tenant with creator scope and one-time password', async () => {
  const create = vi
    .spyOn(UserModel, 'create')
    .mockResolvedValue({ ...account, _id: tenantId, mustChangePassword: true } as never);
  const { fullName, phone, email } = account;
  const { body } = await request(app)
    .post(tenants)
    .set('Authorization', session('OWNER'))
    .send({ fullName, phone, email })
    .expect(201);
  expect(body.data.temporaryPassword).toHaveLength(12);
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      createdByOwnerId: id,
      role: 'TENANT',
      mustChangePassword: true,
    }),
  );
  expect(body.data.tenant._id).toBe(tenantId);
  expect(body.data.tenant).not.toHaveProperty('passwordHash');
});
it('scopes contract-free tenants by creator and returns pagination', async () => {
  vi.spyOn(ContractModel, 'distinct').mockResolvedValue([] as never);
  const find = vi.spyOn(UserModel, 'find').mockReturnValue({
    sort: () => ({ skip: () => ({ limit: async () => [account] }) }),
  } as never);
  vi.spyOn(UserModel, 'countDocuments').mockResolvedValue(1);
  const { body } = await request(app)
    .get(tenants + '?isActive=true')
    .set('Authorization', session('OWNER'))
    .expect(200);
  expect(find).toHaveBeenCalledWith(
    expect.objectContaining({
      isActive: true,
      $or: [{ createdByOwnerId: id }, { _id: { $in: [] } }],
    }),
  );
  expect(body.meta.total).toBe(1);
  expect(body.data[0]).not.toHaveProperty('passwordHash');
});
it('prevents deactivation of shared or active tenant', async () => {
  vi.spyOn(ContractModel, 'distinct').mockResolvedValue([] as never);
  vi.spyOn(UserModel, 'findOne').mockResolvedValue({
    ...account,
    createdByOwnerId: id,
  } as never);
  vi.spyOn(ContractModel, 'exists').mockResolvedValue({ _id: tenantId } as never);
  await request(app)
    .patch(tenants + '/' + tenantId + '/deactivate')
    .set('Authorization', session('OWNER'))
    .expect(403);
});
it('clears the first-login flag and returns safe account data after changing password', async () => {
  const header = session('TENANT', true);
  vi.mocked(UserModel.findById)
    .mockReturnValueOnce({
      select: () => ({ lean: async () => ({ ...account, mustChangePassword: true }) }),
    } as never)
    .mockReturnValueOnce({ select: async () => account } as never);
  const write = vi.spyOn(UserModel, 'findOneAndUpdate').mockResolvedValue(account as never);
  const { body } = await request(app)
    .patch(auth + '/change-password')
    .set('Authorization', header)
    .send({ currentPassword: credentials.password, newPassword: 'updated-password' })
    .expect(200);
  expect(write).toHaveBeenCalledWith(
    expect.objectContaining({ _id: id }),
    { $set: { passwordHash: expect.any(String), mustChangePassword: false } },
    expect.anything(),
  );
  expect(body.data.mustChangePassword).toBe(false);
  expect(body.data).not.toHaveProperty('passwordHash');
});
