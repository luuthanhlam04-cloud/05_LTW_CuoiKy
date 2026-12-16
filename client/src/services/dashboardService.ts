import { apiClient } from './apiClient';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api';
import type {
  DashboardOverdueInvoice,
  DashboardOverview,
  DashboardRoomStats,
  MonthlyRevenue,
} from '../types/dashboard';

export const dashboardService = {
  async getOverview() {
    const response = await apiClient.get<ApiSuccessResponse<DashboardOverview>>(
      '/dashboard/overview'
    );
    return response.data.data;
  },

  async getRevenue() {
    const response = await apiClient.get<ApiSuccessResponse<MonthlyRevenue[]>>(
      '/dashboard/revenue'
    );
    return response.data.data;
  },

  async getRoomStats() {
    const response = await apiClient.get<ApiSuccessResponse<DashboardRoomStats>>(
      '/dashboard/rooms'
    );
    return response.data.data;
  },

  async getOverdueInvoices(page = 1, limit = 5) {
    const response = await apiClient.get<
      ApiSuccessResponse<
        DashboardOverdueInvoice[],
        PaginationMeta & { summary: { count: number; totalAmount: number } }
      >
    >('/dashboard/overdue-invoices', { params: { page, limit } });
    return {
      items: response.data.data,
      meta: response.data.meta,
    };
  },
};
