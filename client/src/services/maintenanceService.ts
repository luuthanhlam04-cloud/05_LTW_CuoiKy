import { apiClient } from './apiClient';
import type { ApiSuccessResponse, PaginationMeta } from '../types/api';
import type {
  MaintenanceListQuery,
  MaintenanceRequest,
  MaintenanceStatus,
} from '../types/maintenance';

export const maintenanceService = {
  async getOwnerRequests(query: MaintenanceListQuery = {}) {
    const response = await apiClient.get<
      ApiSuccessResponse<MaintenanceRequest[], PaginationMeta>
    >('/maintenance-requests', { params: query });
    return {
      items: response.data.data,
      meta: response.data.meta,
    };
  },

  async getTenantRequests(query: MaintenanceListQuery = {}) {
    const response = await apiClient.get<
      ApiSuccessResponse<MaintenanceRequest[], PaginationMeta>
    >('/tenant/maintenance-requests', { params: query });
    return {
      items: response.data.data,
      meta: response.data.meta,
    };
  },

  async createRequest(formData: FormData) {
    const response = await apiClient.post<ApiSuccessResponse<MaintenanceRequest>>(
      '/maintenance-requests',
      formData
    );
    return response.data.data;
  },

  async updateRequest(
    id: string,
    input: { status: MaintenanceStatus; ownerNote?: string }
  ) {
    const response = await apiClient.patch<ApiSuccessResponse<MaintenanceRequest>>(
      `/maintenance-requests/${id}/status`,
      input
    );
    return response.data.data;
  },
};
