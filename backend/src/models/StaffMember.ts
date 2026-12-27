import mongoose, { Document, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export type StaffRole = 'admin' | 'analyst' | 'viewer';

export interface IStaffMember extends Document {
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  isEmailVerified: boolean;
  emailVerifiedAt?: Date;
  emailOtpHash?: string;
  emailOtpExpires?: Date;
  emailOtpAttempts: number;
  resetOtpHash?: string;
  resetOtpExpires?: Date;
  resetOtpAttempts: number;
  firstLoginCompleted: boolean;
  firstLoginOtpHash?: string;
  firstLoginOtpExpires?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  matchPassword(enteredPassword: string): Promise<boolean>;
}

const staffMemberSchema = new Schema<IStaffMember>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'analyst', 'viewer'],
      default: 'viewer',
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerifiedAt: {
      type: Date,
    },
    emailOtpHash: {
      type: String,
      select: false,
    },
    emailOtpExpires: {
      type: Date,
      select: false,
    },
    emailOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    resetOtpHash: {
      type: String,
      select: false,
    },
    resetOtpExpires: {
      type: Date,
      select: false,
    },
    resetOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    firstLoginCompleted: {
      type: Boolean,
      default: false,
    },
    firstLoginOtpHash: {
      type: String,
      select: false,
    },
    firstLoginOtpExpires: {
      type: Date,
      select: false,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    collection: 'staff_members',
    timestamps: true,
  }
);

staffMemberSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

staffMemberSchema.methods.matchPassword = async function (enteredPassword: string): Promise<boolean> {
  return bcrypt.compare(enteredPassword, this.password);
};

const StaffMember: Model<IStaffMember> = mongoose.model<IStaffMember>(
  'StaffMember',
  staffMemberSchema
);

export default StaffMember;
