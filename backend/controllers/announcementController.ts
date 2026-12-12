import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  createAnnouncement,
  deleteAnnouncement,
  listAnnouncements,
  listUsersForAdmin,
  updateAnnouncement,
} from '../repositories/store.ts';
import { sendAnnouncementBroadcastEmail } from '../services/emailService.ts';
import { sanitizeText } from '../utils/validation.ts';

export async function getAnnouncements(req: Request, res: Response, next: NextFunction) {
  try {
    const eventId = typeof req.query.eventId === 'string' ? req.query.eventId : undefined;
    const announcements = await listAnnouncements(eventId);
    res.json({ success: true, data: { announcements } });
  } catch (err) {
    next(err);
  }
}

export async function addAnnouncement(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }
    const title = sanitizeText(req.body?.title, 160);
    const message = sanitizeText(req.body?.message, 2000);
    const eventId = typeof req.body?.eventId === 'string' && req.body.eventId.trim() ? req.body.eventId.trim() : null;
    const notifyByEmail = Boolean(req.body?.notifyByEmail);

    if (title.length < 3 || message.length < 8) {
      res.status(400).json({
        success: false,
        message: 'Title (min 3 chars) and message (min 8 chars) are required.',
      });
      return;
    }

    const created = await createAnnouncement({
      title,
      message,
      eventId,
      createdBy: req.user.id,
    });

    let emailDelivery = null;
    if (notifyByEmail) {
      const users = await listUsersForAdmin();
      const studentEmails = users.filter((u) => u.role === 'student').map((u) => u.email);
      emailDelivery = await sendAnnouncementBroadcastEmail({
        recipients: studentEmails,
        title,
        message,
      });
    }

    res.status(201).json({ success: true, data: { announcement: created, emailDelivery } });
  } catch (err) {
    next(err);
  }
}

export async function editAnnouncement(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const title = req.body?.title !== undefined ? sanitizeText(req.body.title, 160) : undefined;
    const message = req.body?.message !== undefined ? sanitizeText(req.body.message, 2000) : undefined;
    const eventId = req.body?.eventId !== undefined ? (req.body.eventId || null) : undefined;

    if ((title !== undefined && title.length < 3) || (message !== undefined && message.length < 8)) {
      res.status(400).json({ success: false, message: 'Announcement title and message cannot be empty.' });
      return;
    }

    const updated = await updateAnnouncement(req.params.id, { title, message, eventId });
    if (!updated) {
      res.status(404).json({ success: false, message: 'Announcement not found.' });
      return;
    }
    res.json({ success: true, data: { announcement: updated } });
  } catch (err) {
    next(err);
  }
}

export async function removeAnnouncement(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await deleteAnnouncement(req.params.id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Announcement not found.' });
      return;
    }
    res.json({ success: true, message: 'Announcement deleted.' });
  } catch (err) {
    next(err);
  }
}
