import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../../utils/AppError';
import { ContractModel } from '../contracts/contract.model';
import { MaintenanceRequestModel } from './maintenance.model';
import {
  createTenantMaintenanceRequest,
  updateOwnerMaintenanceRequest,
} from './maintenance.service';

const OWNER_ID = '507f1f77bcf86cd799439001';
const OTHER_OWNER_ID = '507f1f77bcf86cd799439002';
const TENANT_ID = '507f1f77bcf86cd799439003';
const ROOM_ID = '507f1f77bcf86cd799439004';
const REQUEST_ID = '507f1f77bcf86cd799439005';

function requestDocument(status: 'NEW' | 'PROCESSING' | 'DONE', ownerId = OWNER_ID) {
  return {
    _id: new mongoose.Types.ObjectId(REQUEST_ID),
    ownerId: new mongoose.Types.ObjectId(ownerId),
    status,
    ownerNote: undefined as string | undefined,
    completedAt: undefined as Date | undefined,
    save: vi.fn().mockResolvedValue(undefined),
  };
}

describe('Maintenance service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('only lets tenants with an active contract create a request', async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(null),
    };
    vi.spyOn(ContractModel, 'findOne').mockReturnValue(query as never);
    const createSpy = vi.spyOn(MaintenanceRequestModel, 'create');

    await expect(
      createTenantMaintenanceRequest(
        TENANT_ID,
        { roomId: ROOM_ID, title: 'Rò nước', description: 'Vòi nước đang rò.' },
        []
      )
    ).rejects.toMatchObject({ status: 403, code: 'MAINTENANCE_FORBIDDEN' });

    expect(createSpy).not.toHaveBeenCalled();
  });

  it('does not let an unrelated owner update a request', async () => {
    vi.spyOn(MaintenanceRequestModel, 'findById').mockResolvedValue(
      requestDocument('NEW', OTHER_OWNER_ID) as never
    );

    await expect(
      updateOwnerMaintenanceRequest(OWNER_ID, REQUEST_ID, { status: 'PROCESSING' })
    ).rejects.toMatchObject({ status: 403, code: 'MAINTENANCE_FORBIDDEN' });
  });

  it('does not allow skipping directly from NEW to DONE', async () => {
    const request = requestDocument('NEW');
    vi.spyOn(MaintenanceRequestModel, 'findById').mockResolvedValue(request as never);

    await expect(
      updateOwnerMaintenanceRequest(OWNER_ID, REQUEST_ID, { status: 'DONE' })
    ).rejects.toBeInstanceOf(AppError);
    expect(request.save).not.toHaveBeenCalled();
  });

  it('records completion time when the owner moves a request to DONE', async () => {
    const request = requestDocument('PROCESSING');
    const populatedQuery = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({
        _id: new mongoose.Types.ObjectId(REQUEST_ID),
        ownerId: new mongoose.Types.ObjectId(OWNER_ID),
        status: 'DONE',
        completedAt: request.completedAt,
      }),
    };
    vi.spyOn(MaintenanceRequestModel, 'findById')
      .mockResolvedValueOnce(request as never)
      .mockReturnValueOnce(populatedQuery as never);

    const result = await updateOwnerMaintenanceRequest(OWNER_ID, REQUEST_ID, {
      status: 'DONE',
    });

    expect(request.save).toHaveBeenCalledTimes(1);
    expect(request.completedAt).toBeInstanceOf(Date);
    expect(result.id).toBe(REQUEST_ID);
  });
});
