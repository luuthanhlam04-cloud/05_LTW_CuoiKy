export interface DashboardOverview {
  propertyCount: number;
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  roomStatusesConsistent: boolean;
  unpaidInvoiceCount: number;
  overdueInvoiceCount: number;
  overdueAmount: number;
}

export interface DashboardRoomStats {
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
  roomStatusesConsistent: boolean;
}

export interface MonthlyRevenue {
  monthKey: string;
  revenue: number;
}

export interface DashboardOverdueInvoice {
  id: string;
  period: string;
  dueDate: string;
  totalAmount: number;
  roomId: string | { name: string };
  tenantId: string | { fullName: string };
}
