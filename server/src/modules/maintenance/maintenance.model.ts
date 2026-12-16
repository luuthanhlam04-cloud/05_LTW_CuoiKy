import mongoose, { Document, Model, Schema } from 'mongoose';

export type MaintenanceStatus = 'NEW' | 'PROCESSING' | 'DONE';

export interface IMaintenanceRequest extends Document {
  _id: mongoose.Types.ObjectId;
  roomId: mongoose.Types.ObjectId;
  tenantId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  images: string[];
  status: MaintenanceStatus;
  ownerNote?: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const maintenanceRequestSchema = new Schema<IMaintenanceRequest>(
  {
    roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    tenantId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    images: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['NEW', 'PROCESSING', 'DONE'],
      default: 'NEW',
      required: true,
    },
    ownerNote: { type: String, trim: true, maxlength: 1000 },
    completedAt: Date,
  },
  { timestamps: true, collection: 'maintenancerequests' }
);

maintenanceRequestSchema.index({ tenantId: 1, createdAt: -1 });
maintenanceRequestSchema.index({ ownerId: 1, status: 1 });

export const MaintenanceRequestModel: Model<IMaintenanceRequest> =
  (mongoose.models.MaintenanceRequest as Model<IMaintenanceRequest>) ||
  mongoose.model<IMaintenanceRequest>('MaintenanceRequest', maintenanceRequestSchema);
