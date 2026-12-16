import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { sendSuccess } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import * as dashboardService from './dashboard.service';

function requireOwnerId(req: Request) {
  if (!req.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
  }
  return req.user.sub;
}

export async function getDashboardOverviewController(req: Request, res: Response) {
  const data = await dashboardService.getOwnerDashboardOverview(requireOwnerId(req));
  return sendSuccess(res, { data });
}

export async function getDashboardRevenueController(req: Request, res: Response) {
  const data = await dashboardService.getOwnerRevenueByMonth(requireOwnerId(req));
  return sendSuccess(res, { data });
}

export async function getDashboardRoomsController(req: Request, res: Response) {
  const data = await dashboardService.getOwnerRoomStats(requireOwnerId(req));
  return sendSuccess(res, { data });
}

export async function getDashboardOverdueInvoicesController(req: Request, res: Response) {
  const { page, limit } = req.validated?.query as { page: number; limit: number };
  const result = await dashboardService.listOwnerOverdueInvoices(
    requireOwnerId(req),
    page,
    limit
  );
  return sendSuccess(res, {
    data: result.items,
    meta: { ...result.meta, summary: result.summary },
  });
}
