import { z } from 'zod';
import { DEFAULT_LIMIT, DEFAULT_PAGE, MAX_LIMIT } from '../../utils/apiResponse';
import { objectIdSchema } from '../../utils/objectId';

export const maintenanceIdParamSchema = z.object({ id: objectIdSchema }).strict();

export const createMaintenanceBodySchema = z
  .object({
    roomId: objectIdSchema,
    title: z.string().trim().min(1).max(150),
    description: z.string().trim().min(1).max(2000),
  })
  .strict();

export const updateMaintenanceBodySchema = z
  .object({
    status: z.enum(['NEW', 'PROCESSING', 'DONE']),
    ownerNote: z.string().trim().max(1000).optional(),
  })
  .strict();

export const listMaintenanceQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
  status: z.enum(['NEW', 'PROCESSING', 'DONE']).optional(),
});
