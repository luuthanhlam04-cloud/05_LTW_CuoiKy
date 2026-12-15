import { z } from 'zod';
export const email = z.string().trim().email().max(255).toLowerCase();
export const profile = z.strictObject({
  fullName: z.string().trim().min(1).max(120),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{8,15}$/),
});
export const createTenant = profile.extend({ email });
export const params = z.strictObject({ id: z.string().regex(/^[a-f0-9]{24}$/i) });
export const query = z.strictObject({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(120).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});
