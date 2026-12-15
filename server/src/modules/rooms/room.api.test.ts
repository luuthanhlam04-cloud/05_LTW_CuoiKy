import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../app';
import { env } from '../../config/env';
import { UserModel } from '../users/user.model';
import * as roomService from './room.service';

const OWNER_ID = '507f1f77bcf86cd799439011';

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

describe('Room API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a room and returns 201', async () => {
    mockOwnerLookup();
    vi.spyOn(roomService, 'createRoom').mockResolvedValue({
      _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439014'),
      propertyId: new mongoose.Types.ObjectId('507f1f77bcf86cd799439013'),
      name: 'Room 101',
      area: 24,
      rentPrice: 3000000,
      electricityUnitPrice: 3500,
      waterUnitPrice: 25000,
      serviceFee: 100000,
      images: [],
      status: 'AVAILABLE',
    } as never);
    const token = jwt.sign({ sub: OWNER_ID, role: 'OWNER' }, env.JWT_SECRET, { expiresIn: '1h' });

    const response = await request(app)
      .post('/api/v1/rooms')
      .set('Authorization', `Bearer ${token}`)
      .send({
        propertyId: '507f1f77bcf86cd799439013',
        name: 'Room 101',
        area: 24,
        rentPrice: 3000000,
        electricityUnitPrice: 3500,
        waterUnitPrice: 25000,
        serviceFee: 100000,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.status).toBe('AVAILABLE');
  });
});
