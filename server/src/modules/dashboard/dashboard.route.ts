import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  getDashboardOverviewController,
  getDashboardOverdueInvoicesController,
  getDashboardRevenueController,
  getDashboardRoomsController,
} from './dashboard.controller';
import { overdueInvoicesQuerySchema } from './dashboard.validation';

export const dashboardRouter = Router();
dashboardRouter.use(authenticate, authorize('OWNER'));
dashboardRouter.get('/overview', asyncHandler(getDashboardOverviewController));
dashboardRouter.get('/revenue', asyncHandler(getDashboardRevenueController));
dashboardRouter.get('/rooms', asyncHandler(getDashboardRoomsController));
dashboardRouter.get(
  '/overdue-invoices',
  validate({ query: overdueInvoicesQuerySchema }),
  asyncHandler(getDashboardOverdueInvoicesController)
);
