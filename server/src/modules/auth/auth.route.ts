import { publicUser } from '../users/publicUser';
import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { sendSuccess } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES as codes } from '../../utils/errorCodes';
import { UserModel } from '../users/user.model';
import { email, profile } from '../users/user.validation';

const password = z
  .string()
  .min(1)
  .max(128)
  .refine((v) => Buffer.byteLength(v) <= 72);
const login = z.strictObject({ email, password });
const change = z.strictObject({ currentPassword: password, newPassword: password.min(8) });
const edit = profile.partial().refine((v) => Object.keys(v).length > 0);
const limiter = rateLimit({
  windowMs: 60000,
  limit: 5,
  skip: () => env.NODE_ENV === 'test',
  handler: (_req, _res, next) =>
    next(new AppError(429, codes.AUTH_FORBIDDEN, 'Vui lòng thử lại sau một phút.')),
});
export const authRouter = Router();
authRouter.post('/login', limiter, validate({ body: login }), async (req, res) => {
  const input = req.validated!.body as z.infer<typeof login>;
  const user = await UserModel.findOne({ email: input.email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash)))
    throw new AppError(401, codes.AUTH_INVALID_CREDENTIALS, 'Email hoặc mật khẩu không đúng.');
  if (!user.isActive) throw new AppError(403, codes.USER_INACTIVE, 'Tài khoản đã bị khóa.');
  const token = jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
  sendSuccess(res, { data: { user: publicUser(user), token } });
});
function missing() {
  return new AppError(404, codes.USER_NOT_FOUND, 'Không tìm thấy tài khoản.');
}
authRouter.get('/me', authenticate, async (req, res) => {
  const user = await UserModel.findById(req.user!.sub);
  if (!user) throw missing();
  sendSuccess(res, { data: publicUser(user) });
});
authRouter.patch(
  '/profile',
  authenticate,
  authorize('OWNER', 'TENANT'),
  validate({ body: edit }),
  async (req, res) => {
    const { fullName, phone } = req.validated!.body as z.infer<typeof edit>;
    const updates: Record<string, string> = {};
    if (fullName !== undefined) updates.fullName = fullName;
    if (phone !== undefined) updates.phone = phone;
    const user = await UserModel.findOneAndUpdate(
      { _id: req.user!.sub, isActive: true },
      { $set: updates },
      { returnDocument: 'after', runValidators: true },
    );
    if (!user) throw missing();
    sendSuccess(res, { data: publicUser(user) });
  },
);
authRouter.patch(
  '/change-password',
  authenticate,
  validate({ body: change }),
  async (req, res) => {
    const { currentPassword, newPassword } = req.validated!.body as z.infer<typeof change>;
    const user = await UserModel.findById(req.user!.sub).select('+passwordHash');
    if (!user) throw missing();
    if (!(await bcrypt.compare(currentPassword, user.passwordHash)))
      throw new AppError(400, codes.AUTH_INVALID_CREDENTIALS, 'Mật khẩu hiện tại không đúng.');
    if (currentPassword === newPassword)
      throw new AppError(400, codes.VALIDATION_ERROR, 'Hãy chọn mật khẩu khác.');
    const updated = await UserModel.findOneAndUpdate(
      { _id: user._id, passwordHash: user.passwordHash, isActive: true },
      {
        $set: { passwordHash: await bcrypt.hash(newPassword, 12), mustChangePassword: false },
      },
      { returnDocument: 'after' },
    );
    if (!updated)
      throw new AppError(
        409,
        codes.AUTH_FORBIDDEN,
        'Tài khoản đã thay đổi. Vui lòng đăng nhập lại.',
      );
    sendSuccess(res, { data: publicUser(updated) });
  },
);
