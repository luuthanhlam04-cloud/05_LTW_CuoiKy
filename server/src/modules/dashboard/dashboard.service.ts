import mongoose from 'mongoose';
import { APP_TIMEZONE } from '../../utils/date';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { reconcileOwnerRoomStatuses } from '../contracts/contract.service';
import { InvoiceModel } from '../invoices/invoice.model';
import { PaymentModel } from '../payments/payment.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

interface RoomCount {
  totalRooms: number;
  availableRooms: number;
  occupiedRooms: number;
}

function getTodayStartInVietnam(now = new Date()) {
  const vietnamNow = new Date(now.getTime() + VN_OFFSET_MS);
  return new Date(
    Date.UTC(
      vietnamNow.getUTCFullYear(),
      vietnamNow.getUTCMonth(),
      vietnamNow.getUTCDate()
    ) - VN_OFFSET_MS
  );
}

function getLastTwelveMonthKeys(now = new Date()) {
  const vietnamNow = new Date(now.getTime() + VN_OFFSET_MS);
  const currentYear = vietnamNow.getUTCFullYear();
  const currentMonth = vietnamNow.getUTCMonth();
  const months: Array<{ monthKey: string; startDate: Date }> = [];

  for (let offset = 11; offset >= 0; offset -= 1) {
    const monthStart = new Date(Date.UTC(currentYear, currentMonth - offset, 1));
    const monthKey = `${monthStart.getUTCFullYear()}-${String(
      monthStart.getUTCMonth() + 1
    ).padStart(2, '0')}`;
    months.push({
      monthKey,
      startDate: new Date(monthStart.getTime() - VN_OFFSET_MS),
    });
  }
  return months;
}

export async function getOwnerRoomStats(ownerId: string) {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
  const propertyIds = await PropertyModel.find({ ownerId: ownerObjectId }).distinct('_id');
  const [counts, reconciliation] = await Promise.all([
    RoomModel.aggregate<RoomCount>([
      { $match: { propertyId: { $in: propertyIds } } },
      {
        $group: {
          _id: null,
          totalRooms: { $sum: 1 },
          availableRooms: {
            $sum: { $cond: [{ $eq: ['$status', 'AVAILABLE'] }, 1, 0] },
          },
          occupiedRooms: {
            $sum: { $cond: [{ $eq: ['$status', 'OCCUPIED'] }, 1, 0] },
          },
        },
      },
    ]),
    reconcileOwnerRoomStatuses(ownerId),
  ]);
  return {
    totalRooms: counts[0]?.totalRooms ?? 0,
    availableRooms: counts[0]?.availableRooms ?? 0,
    occupiedRooms: counts[0]?.occupiedRooms ?? 0,
    roomStatusesConsistent: reconciliation.isConsistent,
  };
}

async function getOverdueSummary(ownerId: string) {
  const overdue = await InvoiceModel.aggregate<{
    count: number;
    totalAmount: number;
  }>([
    {
      $match: {
        ownerId: new mongoose.Types.ObjectId(ownerId),
        status: 'UNPAID',
        dueDate: { $lt: getTodayStartInVietnam() },
      },
    },
    {
      $group: {
        _id: null,
        count: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' },
      },
    },
  ]);
  return overdue[0] ?? { count: 0, totalAmount: 0 };
}

export async function getOwnerDashboardOverview(ownerId: string) {
  const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
  const [propertyCount, roomStats, unpaidInvoiceCount, overdue] = await Promise.all([
    PropertyModel.countDocuments({ ownerId: ownerObjectId }),
    getOwnerRoomStats(ownerId),
    InvoiceModel.countDocuments({ ownerId: ownerObjectId, status: 'UNPAID' }),
    getOverdueSummary(ownerId),
  ]);

  return {
    propertyCount,
    ...roomStats,
    unpaidInvoiceCount,
    overdueInvoiceCount: overdue.count,
    overdueAmount: overdue.totalAmount,
  };
}

export async function getOwnerRevenueByMonth(ownerId: string) {
  const months = getLastTwelveMonthKeys();
  const firstMonth = months[0];
  if (!firstMonth) return [];

  const revenueRows = await PaymentModel.aggregate<{
    _id: { monthKey: string };
    revenue: number;
  }>([
    {
      $match: {
        ownerId: new mongoose.Types.ObjectId(ownerId),
        paidAt: { $gte: firstMonth.startDate },
      },
    },
    {
      $group: {
        _id: {
          monthKey: {
            $dateToString: {
              date: '$paidAt',
              format: '%Y-%m',
              timezone: APP_TIMEZONE,
            },
          },
        },
        revenue: { $sum: '$amount' },
      },
    },
  ]);
  const revenueByMonth = new Map(
    revenueRows.map((row) => [row._id.monthKey, row.revenue])
  );

  return months.map(({ monthKey }) => ({
    monthKey,
    revenue: revenueByMonth.get(monthKey) ?? 0,
  }));
}

export async function listOwnerOverdueInvoices(
  ownerId: string,
  page: number,
  limit: number
) {
  const filter = {
    ownerId: new mongoose.Types.ObjectId(ownerId),
    status: 'UNPAID' as const,
    dueDate: { $lt: getTodayStartInVietnam() },
  };
  const [summary, invoices, total] = await Promise.all([
    getOverdueSummary(ownerId),
    InvoiceModel.find(filter)
      .sort({ dueDate: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('roomId', 'name')
      .populate('tenantId', 'fullName phone')
      .lean(),
    InvoiceModel.countDocuments(filter),
  ]);

  return {
    items: invoices.map((invoice) => ({
      ...invoice,
      id: String(invoice._id),
    })),
    summary: { count: summary.count, totalAmount: summary.totalAmount },
    meta: buildPaginationMeta(page, limit, total),
  };
}
