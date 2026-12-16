import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { sendSuccess } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import * as maintenanceService from './maintenance.service';

function requireUserId(req: Request) {
  if (!req.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
  }
  return req.user.sub;
}

export async function listOwnerMaintenanceController(req: Request, res: Response) {
  const result = await maintenanceService.listOwnerMaintenanceRequests(
    requireUserId(req),
    req.validated?.query as maintenanceService.MaintenanceListQuery
  );
  return sendSuccess(res, { data: result.items, meta: result.meta });
}

export async function getOwnerMaintenanceController(req: Request, res: Response) {
  const { id } = req.validated?.params as { id: string };
  const request = await maintenanceService.getOwnerMaintenanceRequest(requireUserId(req), id);
  return sendSuccess(res, { data: request });
}

export async function createTenantMaintenanceController(req: Request, res: Response) {
  const files = Array.isArray(req.files) ? req.files : [];
  const request = await maintenanceService.createTenantMaintenanceRequest(
    requireUserId(req),
    req.validated?.body as maintenanceService.NewMaintenanceRequest,
    files
  );
  return sendSuccess(res, {
    status: 201,
    message: 'Maintenance request created successfully',
    data: request,
  });
}

export async function updateOwnerMaintenanceController(req: Request, res: Response) {
  const { id } = req.validated?.params as { id: string };
  const request = await maintenanceService.updateOwnerMaintenanceRequest(
    requireUserId(req),
    id,
    req.validated?.body as maintenanceService.MaintenanceUpdate
  );
  return sendSuccess(res, { data: request });
}

export async function listTenantMaintenanceController(req: Request, res: Response) {
  const result = await maintenanceService.listTenantMaintenanceRequests(
    requireUserId(req),
    req.validated?.query as maintenanceService.MaintenanceListQuery
  );
  return sendSuccess(res, { data: result.items, meta: result.meta });
}
