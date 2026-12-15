import { Router } from 'express';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { sendSuccess, buildPaginationMeta } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES as codes } from '../../utils/errorCodes';
import { ContractModel } from '../contracts/contract.model';
import { UserModel } from './user.model';
import { publicUser } from './publicUser';
import { createTenant, params, query } from './user.validation';

export const tenantRouter = Router();
tenantRouter.use(authenticate, authorize('OWNER'));
tenantRouter.post('/', validate({ body: createTenant }), async (req, res) => {
  const { fullName, phone, email } = req.validated!.body as z.infer<typeof createTenant>;
  const temporaryPassword = randomBytes(9).toString('base64url');
  const tenant = await UserModel.create({
    fullName,
    phone,
    email,
    role: 'TENANT',
    createdByOwnerId: req.user!.sub,
    isActive: true,
    mustChangePassword: true,
    passwordHash: await bcrypt.hash(temporaryPassword, 12),
  });
  res.set('Cache-Control', 'no-store');
  sendSuccess(res, { status: 201, data: { tenant: publicUser(tenant), temporaryPassword } });
});
async function scope(ownerId: string, id?: string) {
  const ids = await ContractModel.distinct('tenantId', {
    ownerId,
    ...(id ? { tenantId: id } : {}),
  });
  return {
    role: 'TENANT' as const,
    $or: [{ createdByOwnerId: ownerId }, { _id: { $in: ids } }],
  };
}
tenantRouter.get('/', validate({ query }), async (req, res) => {
  const { page, limit, isActive, search } = req.validated!.query as z.infer<typeof query>;
  const pattern = search?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = {
    ...(await scope(req.user!.sub)),
    ...(isActive !== undefined ? { isActive: isActive === 'true' } : {}),
    ...(pattern
      ? {
          $and: [
            {
              $or: ['fullName', 'phone', 'email'].map((key) => ({
                [key]: { $regex: pattern, $options: 'i' },
              })),
            },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    UserModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    UserModel.countDocuments(filter),
  ]);
  sendSuccess(res, {
    data: items.map(publicUser),
    meta: buildPaginationMeta(page, limit, total),
  });
});
function missing() {
  return new AppError(404, codes.USER_NOT_FOUND, 'Không tìm thấy người thuê.');
}
async function detail(owner: string, id: string) {
  const user = await UserModel.findOne({ _id: id, ...(await scope(owner, id)) });
  if (!user) throw missing();
  return user;
}
tenantRouter.get('/:id', validate({ params }), async (req, res) => {
  const { id } = req.validated!.params as z.infer<typeof params>;
  sendSuccess(res, { data: publicUser(await detail(req.user!.sub, id)) });
});
tenantRouter.patch('/:id/deactivate', validate({ params }), async (req, res) => {
  const { id } = req.validated!.params as z.infer<typeof params>;
  const owner = req.user!.sub;
  const user = await detail(owner, id);
  if (
    (user.createdByOwnerId && String(user.createdByOwnerId) !== owner) ||
    (await ContractModel.exists({
      tenantId: id,
      $or: [{ status: 'ACTIVE' }, { ownerId: { $ne: owner } }],
    }))
  )
    throw new AppError(
      403,
      codes.AUTH_FORBIDDEN,
      'Không thể khóa tài khoản còn hợp đồng hiệu lực hoặc liên quan đến chủ nhà khác.',
    );
  const updated = await UserModel.findOneAndUpdate(
    { _id: id, role: 'TENANT', __v: user.__v },
    { $set: { isActive: false }, $inc: { __v: 1 } },
    { returnDocument: 'after' },
  );
  if (!updated)
    throw new AppError(409, codes.VALIDATION_ERROR, 'Dữ liệu đã thay đổi. Hãy tải lại.');
  sendSuccess(res, { data: publicUser(updated) });
});
