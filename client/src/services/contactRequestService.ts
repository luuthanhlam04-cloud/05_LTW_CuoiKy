import { apiClient } from './apiClient';
import type { ApiSuccessResponse } from '../types/api';

export interface ContactRequest {
  _id: string;
  roomId: { _id?: string; id?: string; name: string };
  propertyId: { _id?: string; id?: string; name: string };
  guestName: string;
  phone: string;
  email?: string;
  message?: string;
  status: 'NEW' | 'CONTACTED' | 'CLOSED';
  createdAt: string;
}

export interface CreateContactRequest {
  roomId: string;
  guestName: string;
  phone: string;
  email?: string;
  message?: string;
}

export const contactRequestService = {
  async create(payload: CreateContactRequest) {
    const res = await apiClient.post<ApiSuccessResponse<ContactRequest>>('/contact-requests', payload);
    return res.data.data;
  },

  async getPage(params: { page: number; limit: number; status?: ContactRequest['status'] }) {
    const res = await apiClient.get<ApiSuccessResponse<ContactRequest[]>>('/contact-requests', { params });
    return { items: res.data.data, meta: res.data.meta };
  },

  async updateStatus(id: string, status: ContactRequest['status']) {
    const res = await apiClient.patch<ApiSuccessResponse<ContactRequest>>(
      `/contact-requests/${id}/status`,
      { status }
    );
    return res.data.data;
  },
};
