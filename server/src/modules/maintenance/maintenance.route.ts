import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { imageUpload } from '../../utils/cloudinaryUpload';
import {
  createMaintenanceBodySchema,
  listMaintenanceQuerySchema,
  maintenanceIdParamSchema,
  updateMaintenanceBodySchema,
} from './maintenance.validation';
import {
  createTenantMaintenanceController,
  getOwnerMaintenanceController,
  listOwnerMaintenanceController,
  listTenantMaintenanceController,
  updateOwnerMaintenanceController,
} from './maintenance.controller';

export const maintenanceRouter = Router();

maintenanceRouter.get(
  '/',
  authenticate,
  authorize('OWNER'),
  validate({ query: listMaintenanceQuerySchema }),
  asyncHandler(listOwnerMaintenanceController)
);
maintenanceRouter.get(
  '/:id',
  authenticate,
  authorize('OWNER'),
  validate({ params: maintenanceIdParamSchema }),
  asyncHandler(getOwnerMaintenanceController)
);
maintenanceRouter.post(
  '/',
  authenticate,
  authorize('TENANT'),
  imageUpload,
  validate({ body: createMaintenanceBodySchema }),
  asyncHandler(createTenantMaintenanceController)
);
maintenanceRouter.patch(
  '/:id/status',
  authenticate,
  authorize('OWNER'),
  validate({ params: maintenanceIdParamSchema, body: updateMaintenanceBodySchema }),
  asyncHandler(updateOwnerMaintenanceController)
);

export const tenantMaintenanceRouter = Router();
tenantMaintenanceRouter.get(
  '/',
  authenticate,
  authorize('TENANT'),
  validate({ query: listMaintenanceQuerySchema }),
  asyncHandler(listTenantMaintenanceController)
);
