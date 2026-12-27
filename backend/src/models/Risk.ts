import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type RiskPriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';
export type RiskLifecycleStatus = 'Open' | 'Mitigating' | 'Accepted' | 'Closed';
export type ThreatCategoryType =
  | 'Data Breach'
  | 'Ransomware'
  | 'Unauthorized Access'
  | 'Service Outage'
  | 'Compliance Violation'
  | 'Insider Threat';

export interface IRisk extends Document {
  title: string;
  asset: Types.ObjectId;
  threatCategory: ThreatCategoryType;
  assetValue: number;
  exposureFactor: number;
  sle: number;
  aro: number;
  ale: number;
  priority: RiskPriorityLevel;
  status: RiskLifecycleStatus;
  mitigationPlan: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export function calculateRiskMetrics(
  assetValue: number,
  exposureFactor: number,
  aro: number
): { sle: number; ale: number; priority: RiskPriorityLevel } {
  const safeAssetValue = Number.isFinite(assetValue) && assetValue > 0 ? assetValue : 0;
  const safeEf =
    Number.isFinite(exposureFactor)
      ? Math.min(1, Math.max(0, exposureFactor))
      : 0;
  const safeAro = Number.isFinite(aro) && aro > 0 ? aro : 0;

  const sle = Number((safeAssetValue * safeEf).toFixed(2));
  const ale = Number((sle * safeAro).toFixed(2));

  let priority: RiskPriorityLevel = 'Low';
  if (ale >= 100000) {
    priority = 'Critical';
  } else if (ale >= 40000) {
    priority = 'High';
  } else if (ale >= 10000) {
    priority = 'Medium';
  }

  return { sle, ale, priority };
}

const riskSchema = new Schema<IRisk>(
  {
    title: {
      type: String,
      required: [true, 'Risk title is required'],
      trim: true,
      minlength: [3, 'Risk title must be at least 3 characters'],
      maxlength: [160, 'Risk title cannot exceed 160 characters'],
    },
    asset: {
      type: Schema.Types.ObjectId,
      ref: 'Asset',
      required: [true, 'Linked asset is required'],
      index: true,
    },
    threatCategory: {
      type: String,
      enum: [
        'Data Breach',
        'Ransomware',
        'Unauthorized Access',
        'Service Outage',
        'Compliance Violation',
        'Insider Threat',
      ],
      default: 'Unauthorized Access',
    },
    assetValue: {
      type: Number,
      required: [true, 'Asset value is required'],
      min: [0, 'Asset value cannot be negative'],
    },
    exposureFactor: {
      type: Number,
      required: [true, 'Exposure factor is required'],
      min: [0, 'Exposure factor must be at least 0'],
      max: [1, 'Exposure factor cannot exceed 1'],
    },
    sle: {
      type: Number,
      min: 0,
      default: 0,
    },
    aro: {
      type: Number,
      required: [true, 'ARO is required'],
      min: [0, 'ARO cannot be negative'],
    },
    ale: {
      type: Number,
      min: 0,
      default: 0,
      index: true,
    },
    priority: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'Low',
      index: true,
    },
    status: {
      type: String,
      enum: ['Open', 'Mitigating', 'Accepted', 'Closed'],
      default: 'Open',
      index: true,
    },
    mitigationPlan: {
      type: String,
      trim: true,
      maxlength: [600, 'Mitigation plan cannot exceed 600 characters'],
      default: '',
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'StaffMember',
      index: true,
    },
  },
  {
    collection: 'risks',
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

riskSchema.index({ status: 1, ale: -1 });
riskSchema.index({ priority: 1, createdAt: -1 });

riskSchema.pre('validate', function (next) {
  const computed = calculateRiskMetrics(
    Number(this.assetValue),
    Number(this.exposureFactor),
    Number(this.aro)
  );
  this.sle = computed.sle;
  this.ale = computed.ale;
  this.priority = computed.priority;
  next();
});

riskSchema.pre('findOneAndUpdate', async function (next) {
  const update = this.getUpdate() as
    | { $set?: Partial<IRisk> } & Partial<IRisk>
    | null;
  if (!update) {
    next();
    return;
  }

  const setFields = update.$set ?? update;
  const touchesMetrics =
    setFields.assetValue !== undefined ||
    setFields.exposureFactor !== undefined ||
    setFields.aro !== undefined;

  if (!touchesMetrics) {
    next();
    return;
  }

  const existing = await this.model.findOne(this.getQuery()).lean<IRisk | null>();
  if (!existing) {
    next();
    return;
  }

  const assetValue = Number(setFields.assetValue ?? existing.assetValue);
  const exposureFactor = Number(setFields.exposureFactor ?? existing.exposureFactor);
  const aro = Number(setFields.aro ?? existing.aro);
  const computed = calculateRiskMetrics(assetValue, exposureFactor, aro);

  if (update.$set) {
    update.$set.sle = computed.sle;
    update.$set.ale = computed.ale;
    update.$set.priority = computed.priority;
  } else {
    update.sle = computed.sle;
    update.ale = computed.ale;
    update.priority = computed.priority;
  }

  next();
});

const Risk: Model<IRisk> =
  (mongoose.models.Risk as Model<IRisk>) ||
  mongoose.model<IRisk>('Risk', riskSchema);

export default Risk;
