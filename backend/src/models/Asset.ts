import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type AssetClassification =
  | 'Restricted'
  | 'Confidential'
  | 'Internal'
  | 'Public'
  | 'Unclassified';

export type AssetCategoryType =
  | 'Database'
  | 'Server'
  | 'Application'
  | 'Cloud Storage'
  | 'Endpoint'
  | 'Network Device'
  | 'Document';

export interface IAsset extends Document {
  name: string;
  assetType: AssetCategoryType;
  owner: string;
  department: string;
  classification: AssetClassification;
  sensitivityScore: number;
  assetValue: number;
  description: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const assetSchema = new Schema<IAsset>(
  {
    name: {
      type: String,
      required: [true, 'Asset name is required'],
      trim: true,
      minlength: [2, 'Asset name must be at least 2 characters'],
      maxlength: [120, 'Asset name cannot exceed 120 characters'],
    },
    assetType: {
      type: String,
      enum: [
        'Database',
        'Server',
        'Application',
        'Cloud Storage',
        'Endpoint',
        'Network Device',
        'Document',
      ],
      default: 'Database',
    },
    owner: {
      type: String,
      required: [true, 'Asset owner is required'],
      trim: true,
      minlength: [2, 'Asset owner must be at least 2 characters'],
      maxlength: [100, 'Asset owner cannot exceed 100 characters'],
    },
    department: {
      type: String,
      trim: true,
      maxlength: [100, 'Department cannot exceed 100 characters'],
      default: 'General',
    },
    classification: {
      type: String,
      enum: ['Restricted', 'Confidential', 'Internal', 'Public', 'Unclassified'],
      default: 'Unclassified',
      index: true,
    },
    sensitivityScore: {
      type: Number,
      min: [1, 'Sensitivity score must be at least 1'],
      max: [5, 'Sensitivity score cannot exceed 5'],
      default: 3,
    },
    assetValue: {
      type: Number,
      min: [0, 'Asset value cannot be negative'],
      default: 50000,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'StaffMember',
      index: true,
    },
  },
  {
    collection: 'assets',
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

assetSchema.index({ createdAt: -1 });
assetSchema.index({ classification: 1, createdAt: -1 });
assetSchema.index({ name: 'text', owner: 'text', department: 'text' });

const Asset: Model<IAsset> =
  (mongoose.models.Asset as Model<IAsset>) ||
  mongoose.model<IAsset>('Asset', assetSchema);

export default Asset;
