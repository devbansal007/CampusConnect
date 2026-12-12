import mongoose, { Schema, type Document } from 'mongoose';

export interface IRegistrationDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  registrationDate: Date;
  status: 'confirmed' | 'cancelled';
}

const registrationSchema = new Schema<IRegistrationDocument>({
  studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  registrationDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed', index: true },
});

registrationSchema.index({ studentId: 1, eventId: 1 }, { unique: true });

export const RegistrationModel =
  mongoose.models.Registration ||
  mongoose.model<IRegistrationDocument>('Registration', registrationSchema);
