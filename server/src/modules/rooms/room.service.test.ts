import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContractModel } from '../contracts/contract.model';
import { InvoiceModel } from '../invoices/invoice.model';
import { PropertyModel } from '../properties/property.model';
import { RoomModel } from './room.model';
import {
  createRoom,
  deleteRoom,
  getPublicRoom,
  listOwnerRooms,
} from './room.service';
import { ERROR_CODES } from '../../utils/errorCodes';

const OWNER_ID = '507f1f77bcf86cd799439011';
const OTHER_OWNER_ID = '507f1f77bcf86cd799439012';
const PROPERTY_ID = '507f1f77bcf86cd799439013';
const ROOM_ID = '507f1f77bcf86cd799439014';

const ROOM_INPUT = {
  propertyId: PROPERTY_ID,
  name: 'Room 101',
  area: 24,
  rentPrice: 3000000,
  electricityUnitPrice: 3500,
  waterUnitPrice: 25000,
  serviceFee: 100000,
};

function mockProperty(property: Record<string, unknown> | null) {
  vi.spyOn(PropertyModel, 'findById').mockReturnValue({
    lean: vi.fn().mockResolvedValue(property),
  } as never);
}

describe('Room service ownership and history checks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a room for the owning owner', async () => {
    mockProperty({ _id: PROPERTY_ID, ownerId: OWNER_ID, isActive: true });
    vi.spyOn(RoomModel, 'exists').mockResolvedValue(null as never);
    const created = { _id: ROOM_ID, ...ROOM_INPUT, status: 'AVAILABLE' };
    const create = vi.spyOn(RoomModel, 'create').mockResolvedValue(created as never);

    await expect(createRoom(OWNER_ID, ROOM_INPUT)).resolves.toEqual(created);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      propertyId: PROPERTY_ID,
      name: ROOM_INPUT.name,
      status: 'AVAILABLE',
    }));
  });

  it('returns 404 for a missing property and 403 for another owner property', async () => {
    mockProperty(null);
    await expect(createRoom(OWNER_ID, ROOM_INPUT)).rejects.toMatchObject({
      status: 404,
      code: ERROR_CODES.PROPERTY_NOT_FOUND,
    });

    mockProperty({ _id: PROPERTY_ID, ownerId: OTHER_OWNER_ID, isActive: true });
    await expect(createRoom(OWNER_ID, ROOM_INPUT)).rejects.toMatchObject({
      status: 403,
      code: ERROR_CODES.PROPERTY_FORBIDDEN,
    });
  });

  it('returns 409 for a duplicate room name within the property', async () => {
    mockProperty({ _id: PROPERTY_ID, ownerId: OWNER_ID, isActive: true });
    vi.spyOn(RoomModel, 'exists').mockResolvedValue({ _id: ROOM_ID } as never);

    await expect(createRoom(OWNER_ID, ROOM_INPUT)).rejects.toMatchObject({
      status: 409,
      code: ERROR_CODES.ROOM_DUPLICATE_NAME,
    });
  });

  it('returns 404 when filtering rooms by a property that does not exist', async () => {
    vi.spyOn(PropertyModel, 'find').mockReturnValue({
      distinct: vi.fn().mockResolvedValue([]),
    } as never);
    vi.spyOn(PropertyModel, 'findById').mockReturnValue({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    } as never);

    await expect(listOwnerRooms(OWNER_ID, {
      page: 1,
      limit: 10,
      propertyId: PROPERTY_ID,
    })).rejects.toMatchObject({ status: 404, code: ERROR_CODES.PROPERTY_NOT_FOUND });
  });

  it('returns 403 when filtering rooms by another owner property', async () => {
    vi.spyOn(PropertyModel, 'find').mockReturnValue({
      distinct: vi.fn().mockResolvedValue([]),
    } as never);
    vi.spyOn(PropertyModel, 'findById').mockReturnValue({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({ _id: PROPERTY_ID, ownerId: OTHER_OWNER_ID }),
    } as never);

    await expect(listOwnerRooms(OWNER_ID, {
      page: 1,
      limit: 10,
      propertyId: PROPERTY_ID,
    })).rejects.toMatchObject({ status: 403, code: ERROR_CODES.PROPERTY_FORBIDDEN });
  });

  it.each([
    ['contract history', true, false],
    ['invoice history', false, true],
  ] as const)('blocks deletion when the room has %s', async (_label, hasContract, hasInvoice) => {
    vi.spyOn(RoomModel, 'findById').mockResolvedValue({
      _id: ROOM_ID,
      propertyId: PROPERTY_ID,
      status: 'AVAILABLE',
    } as never);
    vi.spyOn(PropertyModel, 'exists').mockResolvedValue({ _id: PROPERTY_ID } as never);
    const contracts = vi.spyOn(ContractModel, 'exists').mockResolvedValue(null as never);
    if (hasContract) {
      contracts.mockResolvedValueOnce(null as never);
      contracts.mockResolvedValueOnce({ _id: 'ended-contract' } as never);
    }
    vi.spyOn(InvoiceModel, 'exists').mockResolvedValue(hasInvoice ? { _id: 'invoice' } as never : null as never);

    await expect(deleteRoom(OWNER_ID, ROOM_ID)).rejects.toMatchObject({
      status: 409,
      code: ERROR_CODES.ROOM_NOT_AVAILABLE,
    });
  });

  it('returns 404 for an occupied room on the public detail endpoint', async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    };
    vi.spyOn(RoomModel, 'findOne').mockReturnValue(query as never);

    await expect(getPublicRoom(ROOM_ID)).rejects.toMatchObject({
      status: 404,
      code: ERROR_CODES.ROOM_NOT_FOUND,
    });
    expect(RoomModel.findOne).toHaveBeenCalledWith({ _id: ROOM_ID, status: 'AVAILABLE' });
  });
});
