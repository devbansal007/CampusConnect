import mongoose, { Schema, type Document } from 'mongoose';

export interface IUserDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  rollNumber: string;
  department: string;
  academicYear: string;
  role: 'student' | 'admin';
  resetTokenHash?: string;
  resetTokenExpires?: Date;
  createdAt: Date;
}

const userSchema = new Schema<IUserDocument>({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true },
  rollNumber: { type: String, required: true, trim: true, uppercase: true, index: true },
  department: { type: String, required: true, trim: true },
  academicYear: { type: String, required: true, trim: true },
  role: { type: String, enum: ['student', 'admin'], default: 'student', index: true },
  resetTokenHash: { type: String },
  resetTokenExpires: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

export const UserModel = mongoose.models.User || mongoose.model<IUserDocument>('User', userSchema);
