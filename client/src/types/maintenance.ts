export type MaintenanceStatus = 'NEW' | 'PROCESSING' | 'DONE';

export interface MaintenanceRoomRef {
  _id: string;
  name: string;
  propertyId?: string | { name: string };
}

export interface MaintenanceTenantRef {
  _id: string;
  fullName: string;
  phone?: string;
}

export interface MaintenanceRequest {
  id: string;
  _id: string;
  roomId: string | MaintenanceRoomRef;
  tenantId?: string | MaintenanceTenantRef;
  title: string;
  description: string;
  images: string[];
  status: MaintenanceStatus;
  ownerNote?: string;
  createdAt: string;
  completedAt?: string;
}

export interface MaintenanceListQuery {
  page?: number;
  limit?: number;
  status?: MaintenanceStatus;
}
