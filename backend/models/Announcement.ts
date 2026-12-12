import mongoose, { Schema, type Document } from 'mongoose';

export interface IAnnouncementDocument extends Document {
  title: string;
  message: string;
  eventId?: mongoose.Types.ObjectId | null;
  createdBy: mongoose.Types.ObjectId;
  publishedAt: Date;
}

const announcementSchema = new Schema<IAnnouncementDocument>({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', default: null, index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  publishedAt: { type: Date, default: Date.now, index: true },
});

export const AnnouncementModel =
  mongoose.models.Announcement ||
  mongoose.model<IAnnouncementDocument>('Announcement', announcementSchema);
