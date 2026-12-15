import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from '../rooms/room.model';
import { ContactRequestModel } from './contactRequest.model';
import {
  createContactRequest,
  listOwnerContactRequests,
  updateOwnerContactRequestStatus,
} from './contactRequest.service';
import { ERROR_CODES } from '../../utils/errorCodes';

describe('Contact request service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('uses the handbook collection name and status index', () => {
    expect(ContactRequestModel.collection.collectionName).toBe('contactrequests');
    expect(ContactRequestModel.schema.indexes()).toContainEqual([
      { propertyId: 1, status: 1, createdAt: -1 },
      {},
    ]);
  });

  it('returns 404 ROOM_NOT_FOUND when the requested room does not exist', async () => {
    vi.spyOn(RoomModel, 'findById').mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    } as never);

    await expect(createContactRequest({
      roomId: '507f1f77bcf86cd799439011',
      guestName: 'Guest',
      phone: '+84123456789',
    })).rejects.toMatchObject({ status: 404, code: ERROR_CODES.ROOM_NOT_FOUND });
  });

  it('returns 409 ROOM_NOT_AVAILABLE when the room is occupied', async () => {
    vi.spyOn(RoomModel, 'findById').mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({
        status: 'OCCUPIED',
        propertyId: { _id: new mongoose.Types.ObjectId() },
      }),
    } as never);

    await expect(createContactRequest({
      roomId: '507f1f77bcf86cd799439011',
      guestName: 'Guest',
      phone: '+84123456789',
    })).rejects.toMatchObject({ status: 409, code: ERROR_CODES.ROOM_NOT_AVAILABLE });
  });

  it('creates a NEW request with guestName only for an available room in an active property', async () => {
    const roomId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439011');
    const propertyId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439012');
    const query = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({
        _id: roomId,
        status: 'AVAILABLE',
        propertyId: { _id: propertyId },
      }),
    };
    vi.spyOn(RoomModel, 'findById').mockReturnValue(query as never);
    const create = vi.spyOn(ContactRequestModel, 'create').mockResolvedValue({ _id: 'request-id' } as never);

    await createContactRequest({
      roomId: String(roomId),
      guestName: 'Guest',
      phone: '+84123456789',
      email: 'guest@example.com',
      message: 'I would like to visit.',
    });

    expect(query.populate).toHaveBeenCalledWith({
      path: 'propertyId',
      match: { isActive: true },
      select: '_id',
    });
    expect(create).toHaveBeenCalledWith({
      roomId,
      propertyId,
      guestName: 'Guest',
      phone: '+84123456789',
      email: 'guest@example.com',
      message: 'I would like to visit.',
      status: 'NEW',
    });
  });

  it('filters owner listings by property ownership and optional status', async () => {
    const propertyId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439013');
    vi.spyOn(PropertyModel, 'find').mockReturnValue({
      distinct: vi.fn().mockResolvedValue([propertyId]),
    } as never);
    const query = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    vi.spyOn(ContactRequestModel, 'find').mockReturnValue(query as never);
    vi.spyOn(ContactRequestModel, 'countDocuments').mockResolvedValue(0 as never);

    await listOwnerContactRequests('507f1f77bcf86cd799439014', {
      page: 1,
      limit: 10,
      status: 'CONTACTED',
    });

    expect(ContactRequestModel.find).toHaveBeenCalledWith({
      propertyId: { $in: [propertyId] },
      status: 'CONTACTED',
    });
  });

  it('updates status only for requests belonging to the owner', async () => {
    const propertyId = new mongoose.Types.ObjectId('507f1f77bcf86cd799439013');
    const contactRequest = {
      propertyId,
      status: 'NEW',
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(ContactRequestModel, 'findById').mockResolvedValue(contactRequest as never);
    vi.spyOn(PropertyModel, 'exists').mockResolvedValue({ _id: propertyId } as never);

    await updateOwnerContactRequestStatus(
      '507f1f77bcf86cd799439014',
      '507f1f77bcf86cd799439015',
      'CONTACTED'
    );

    expect(contactRequest.status).toBe('CONTACTED');
    expect(contactRequest.save).toHaveBeenCalledOnce();
    expect(PropertyModel.exists).toHaveBeenCalledWith({
      _id: propertyId,
      ownerId: '507f1f77bcf86cd799439014',
    });
  });
});
