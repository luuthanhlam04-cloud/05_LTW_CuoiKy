import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../app';
import { env } from '../../config/env';
import { ERROR_CODES } from '../../utils/errorCodes';
import { UserModel } from '../users/user.model';
import { ContactRequestModel } from './contactRequest.model';
import { PropertyModel } from '../properties/property.model';

const OWNER_ID = '507f1f77bcf86cd799439011';
const CONTACT_REQUEST_ID = '507f1f77bcf86cd799439012';
const PROPERTY_ID = '507f1f77bcf86cd799439013';

function mockOwnerLookup() {
  vi.spyOn(UserModel, 'findById').mockReturnValue({
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue({
      _id: new mongoose.Types.ObjectId(OWNER_ID),
      role: 'OWNER',
      isActive: true,
      mustChangePassword: false,
    }),
  } as never);
}

describe('Contact request rate limit', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('lets an owner update a contact request status', async () => {
    mockOwnerLookup();
    const requestDocument = {
      _id: new mongoose.Types.ObjectId(CONTACT_REQUEST_ID),
      propertyId: new mongoose.Types.ObjectId(PROPERTY_ID),
      status: 'NEW',
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(ContactRequestModel, 'findById').mockResolvedValue(requestDocument as never);
    vi.spyOn(PropertyModel, 'exists').mockResolvedValue({ _id: requestDocument.propertyId } as never);
    const token = jwt.sign({ sub: OWNER_ID, role: 'OWNER' }, env.JWT_SECRET, { expiresIn: '1h' });

    const response = await request(app)
      .patch(`/api/v1/contact-requests/${CONTACT_REQUEST_ID}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'CONTACTED' });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('CONTACTED');
    expect(requestDocument.save).toHaveBeenCalledOnce();
  });

  it('limits unauthenticated contact submissions to ten requests per hour and IP', async () => {
    let response: request.Response | undefined;
    for (let attempt = 0; attempt < 11; attempt += 1) {
      response = await request(app).post('/api/v1/contact-requests').send({});
    }

    expect(response?.status).toBe(429);
    expect(response?.body.error.code).toBe(ERROR_CODES.VALIDATION_ERROR);
  });
});
