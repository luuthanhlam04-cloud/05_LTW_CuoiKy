import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { ContactRequestModel } from './contactRequest.model';
import type { ContactRequestListQuery, CreateContactRequestInput } from './contactRequest.validation';

export async function createContactRequest(input: CreateContactRequestInput) {
  const room = await RoomModel.findById(input.roomId)
    .populate({ path: 'propertyId', match: { isActive: true }, select: '_id' })
    .lean();

  if (!room) throw new AppError(404, ERROR_CODES.ROOM_NOT_FOUND, 'Room not found');
  if (room.status !== 'AVAILABLE' || !room.propertyId) {
    throw new AppError(409, ERROR_CODES.ROOM_NOT_AVAILABLE, 'Room is not available for contact requests');
  }

  const propertyId = room.propertyId as unknown as { _id?: unknown };
  if (!propertyId._id || !mongoose.Types.ObjectId.isValid(String(propertyId._id))) {
    throw new AppError(409, ERROR_CODES.ROOM_NOT_AVAILABLE, 'Room is not available for contact requests');
  }
  return ContactRequestModel.create({
    roomId: room._id,
    propertyId: new mongoose.Types.ObjectId(String(propertyId._id)),
    guestName: input.guestName,
    phone: input.phone,
    ...(input.email ? { email: input.email } : {}),
    ...(input.message ? { message: input.message } : {}),
    status: 'NEW',
  });
}

export async function listOwnerContactRequests(ownerId: string, query: ContactRequestListQuery) {
  const propertyIds = await PropertyModel.find({ ownerId }).distinct('_id');
  const filter = { propertyId: { $in: propertyIds } };
  if (query.status) Object.assign(filter, { status: query.status });
  const [items, total] = await Promise.all([
    ContactRequestModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate('roomId', 'name')
      .populate('propertyId', 'name')
      .lean(),
    ContactRequestModel.countDocuments(filter),
  ]);
  return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
}

export async function updateOwnerContactRequestStatus(
  ownerId: string,
  requestId: string,
  status: 'NEW' | 'CONTACTED' | 'CLOSED'
) {
  const contactRequest = await ContactRequestModel.findById(requestId);
  if (!contactRequest) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Contact request not found');
  }
  const property = await PropertyModel.exists({ _id: contactRequest.propertyId, ownerId });
  if (!property) {
    throw new AppError(403, ERROR_CODES.PROPERTY_FORBIDDEN, 'Contact request is not owned by this owner');
  }
  contactRequest.status = status;
  await contactRequest.save();
  return contactRequest;
}
