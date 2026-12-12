import mongoose, { Schema, type Document } from 'mongoose';
import { EVENT_CATEGORIES, EVENT_STATUSES } from '../utils/validation.ts';

export interface IEventDocument extends Document {
  title: string;
  description: string;
  category: string;
  posterUrl: string;
  date: Date;
  startTime: string;
  endTime: string;
  venue: string;
  registrationDeadline: Date;
  maxParticipants: number;
  registeredCount: number;
  organizer: string;
  isFree: boolean;
  price: number;
  featured: boolean;
  rules: string[];
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  createdAt: Date;
}

const eventSchema = new Schema<IEventDocument>({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, required: true, trim: true, maxlength: 4000 },
  category: { type: String, required: true, enum: EVENT_CATEGORIES, index: true },
  posterUrl: { type: String, required: true, trim: true },
  date: { type: Date, required: true, index: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  venue: { type: String, required: true, trim: true },
  registrationDeadline: { type: Date, required: true },
  maxParticipants: { type: Number, required: true, min: 1 },
  registeredCount: { type: Number, default: 0, min: 0 },
  organizer: { type: String, required: true, trim: true },
  isFree: { type: Boolean, default: true },
  price: { type: Number, default: 0, min: 0 },
  featured: { type: Boolean, default: false, index: true },
  rules: { type: [String], default: [] },
  status: { type: String, enum: EVENT_STATUSES, default: 'upcoming', index: true },
  createdAt: { type: Date, default: Date.now },
});

eventSchema.index({ title: 'text', description: 'text', venue: 'text', organizer: 'text' });

export const EventModel = mongoose.models.Event || mongoose.model<IEventDocument>('Event', eventSchema);
