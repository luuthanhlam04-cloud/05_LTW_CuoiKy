import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError';
import { buildPaginationMeta } from '../../utils/apiResponse';
import { ERROR_CODES } from '../../utils/errorCodes';
import { cleanupImageAssets, uploadImages } from '../../utils/cloudinaryUpload';
import { ContractModel } from '../contracts/contract.model';
import { MaintenanceRequestModel } from './maintenance.model';

export interface MaintenanceListQuery {
  page: number;
  limit: number;
  status?: 'NEW' | 'PROCESSING' | 'DONE';
}

export interface NewMaintenanceRequest {
  roomId: string;
  title: string;
  description: string;
}

export interface MaintenanceUpdate {
  status: 'NEW' | 'PROCESSING' | 'DONE';
  ownerNote?: string;
}

function withId<T extends { _id: unknown }>(request: T) {
  return { ...request, id: String(request._id) };
}

function populateRequest(query: ReturnType<typeof MaintenanceRequestModel.findById>) {
  return query
    .populate({
      path: 'roomId',
      select: 'name propertyId',
      populate: { path: 'propertyId', select: 'name' },
    })
    .populate('tenantId', 'fullName phone')
    .lean();
}

export async function listOwnerMaintenanceRequests(
  ownerId: string,
  query: MaintenanceListQuery
) {
  const filter = {
    ownerId: new mongoose.Types.ObjectId(ownerId),
    ...(query.status ? { status: query.status } : {}),
  };
  const [requests, total] = await Promise.all([
    MaintenanceRequestModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate({
        path: 'roomId',
        select: 'name propertyId',
        populate: { path: 'propertyId', select: 'name' },
      })
      .populate('tenantId', 'fullName phone')
      .lean(),
    MaintenanceRequestModel.countDocuments(filter),
  ]);
  return {
    items: requests.map(withId),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function listTenantMaintenanceRequests(
  tenantId: string,
  query: MaintenanceListQuery
) {
  const filter = {
    tenantId: new mongoose.Types.ObjectId(tenantId),
    ...(query.status ? { status: query.status } : {}),
  };
  const [requests, total] = await Promise.all([
    MaintenanceRequestModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .populate({
        path: 'roomId',
        select: 'name propertyId',
        populate: { path: 'propertyId', select: 'name' },
      })
      .lean(),
    MaintenanceRequestModel.countDocuments(filter),
  ]);
  return {
    items: requests.map(withId),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getOwnerMaintenanceRequest(ownerId: string, requestId: string) {
  const request = await populateRequest(MaintenanceRequestModel.findById(requestId));
  if (!request) {
    throw new AppError(404, ERROR_CODES.MAINTENANCE_NOT_FOUND, 'Maintenance request not found');
  }
  if (String(request.ownerId) !== ownerId) {
    throw new AppError(403, ERROR_CODES.MAINTENANCE_FORBIDDEN, 'Maintenance request is not owned by this user');
  }
  return withId(request);
}

export async function createTenantMaintenanceRequest(
  tenantId: string,
  input: NewMaintenanceRequest,
  files: Array<{ buffer: Buffer; mimetype: string }>
) {
  const contract = await ContractModel.findOne({
    roomId: new mongoose.Types.ObjectId(input.roomId),
    tenantId: new mongoose.Types.ObjectId(tenantId),
    status: 'ACTIVE',
  })
    .select('ownerId')
    .lean();

  if (!contract) {
    throw new AppError(
      403,
      ERROR_CODES.MAINTENANCE_FORBIDDEN,
      'An active contract is required for this room'
    );
  }

  const uploadedImages = files.length > 0
    ? await uploadImages(files, 'maintenance', tenantId)
    : [];

  let createdRequest;
  try {
    createdRequest = await MaintenanceRequestModel.create({
      roomId: new mongoose.Types.ObjectId(input.roomId),
      tenantId: new mongoose.Types.ObjectId(tenantId),
      ownerId: contract.ownerId,
      title: input.title,
      description: input.description,
      images: uploadedImages.map((image) => image.url),
      status: 'NEW',
    });
  } catch (error) {
    try {
      await cleanupImageAssets(
        uploadedImages.map((image) => image.publicId),
        'maintenance',
        tenantId
      );
    } catch (cleanupError) {
      console.error('[CloudinaryCleanupError]', cleanupError);
    }
    throw error;
  }

  const savedRequest = await populateRequest(
    MaintenanceRequestModel.findById(createdRequest._id)
  );
  if (!savedRequest) {
    throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to load created maintenance request');
  }
  return withId(savedRequest);
}

export async function updateOwnerMaintenanceRequest(
  ownerId: string,
  requestId: string,
  input: MaintenanceUpdate
) {
  const request = await MaintenanceRequestModel.findById(requestId);
  if (!request) {
    throw new AppError(404, ERROR_CODES.MAINTENANCE_NOT_FOUND, 'Maintenance request not found');
  }
  if (String(request.ownerId) !== ownerId) {
    throw new AppError(403, ERROR_CODES.MAINTENANCE_FORBIDDEN, 'Maintenance request is not owned by this user');
  }

  const nextStatus: Record<string, string> = {
    NEW: 'PROCESSING',
    PROCESSING: 'DONE',
  };
  if (request.status !== input.status && nextStatus[request.status] !== input.status) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Maintenance status must move from NEW to PROCESSING to DONE'
    );
  }

  request.status = input.status;
  if (input.ownerNote !== undefined) request.ownerNote = input.ownerNote;
  if (input.status === 'DONE' && !request.completedAt) request.completedAt = new Date();
  await request.save();
  return getOwnerMaintenanceRequest(ownerId, requestId);
}
