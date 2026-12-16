import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as contractService from '../contracts/contract.service';
import { PaymentModel } from '../payments/payment.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { InvoiceModel } from '../invoices/invoice.model';
import {
  getOwnerRevenueByMonth,
  getOwnerRoomStats,
  listOwnerOverdueInvoices,
} from './dashboard.service';

const OWNER_ID = '507f1f77bcf86cd799439001';

describe('Dashboard service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns twelve months of revenue using the owner-scoped payments and Vietnam timezone', async () => {
    const vietnamNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const currentMonth = `${vietnamNow.getUTCFullYear()}-${String(
      vietnamNow.getUTCMonth() + 1
    ).padStart(2, '0')}`;
    const aggregateSpy = vi
      .spyOn(PaymentModel, 'aggregate')
      .mockResolvedValue([{ _id: { monthKey: currentMonth }, revenue: 2500000 }] as never);

    const revenue = await getOwnerRevenueByMonth(OWNER_ID);
    const pipeline = aggregateSpy.mock.calls[0][0];

    expect(revenue).toHaveLength(12);
    expect(revenue.find((item) => item.monthKey === currentMonth)?.revenue).toBe(2500000);
    expect(pipeline[0]).toMatchObject({
      $match: { ownerId: new mongoose.Types.ObjectId(OWNER_ID) },
    });
    expect(JSON.stringify(pipeline)).toContain('Asia/Ho_Chi_Minh');
  });

  it('counts rooms only from the owner properties and checks contract reconciliation', async () => {
    const propertyQuery = {
      distinct: vi.fn().mockResolvedValue([
        new mongoose.Types.ObjectId('507f1f77bcf86cd799439002'),
      ]),
    };
    vi.spyOn(PropertyModel, 'find').mockReturnValue(propertyQuery as never);
    const roomAggregate = vi.spyOn(RoomModel, 'aggregate').mockResolvedValue([
      { totalRooms: 3, availableRooms: 1, occupiedRooms: 2 },
    ] as never);
    vi.spyOn(contractService, 'reconcileOwnerRoomStatuses').mockResolvedValue({
      ownerId: OWNER_ID,
      checkedRooms: 3,
      activeContracts: 2,
      isConsistent: false,
      mismatches: [],
      orphanActiveContractIds: [],
      duplicateActiveRoomIds: [],
    });

    const result = await getOwnerRoomStats(OWNER_ID);

    expect(result).toEqual({
      totalRooms: 3,
      availableRooms: 1,
      occupiedRooms: 2,
      roomStatusesConsistent: false,
    });
    expect(roomAggregate.mock.calls[0][0][0]).toMatchObject({
      $match: {
        propertyId: { $in: [new mongoose.Types.ObjectId('507f1f77bcf86cd799439002')] },
      },
    });
  });

  it('lists only the owner unpaid invoices past the Vietnam day boundary', async () => {
    const invoiceQuery = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    const invoiceFind = vi
      .spyOn(InvoiceModel, 'find')
      .mockReturnValue(invoiceQuery as never);
    vi.spyOn(InvoiceModel, 'countDocuments').mockResolvedValue(1 as never);
    vi.spyOn(InvoiceModel, 'aggregate').mockResolvedValue([
      { count: 1, totalAmount: 1200000 },
    ] as never);

    const result = await listOwnerOverdueInvoices(OWNER_ID, 1, 5);
    const filter = invoiceFind.mock.calls[0][0] as {
      ownerId: mongoose.Types.ObjectId;
      status: string;
      dueDate: { $lt: Date };
    };

    expect(filter.ownerId).toEqual(new mongoose.Types.ObjectId(OWNER_ID));
    expect(filter.status).toBe('UNPAID');
    expect(filter.dueDate.$lt).toBeInstanceOf(Date);
    expect(result.summary).toEqual({ count: 1, totalAmount: 1200000 });
  });
});
