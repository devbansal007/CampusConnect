import type { NextFunction, Request, Response } from 'express';
import { getIntegrationStatus } from '../config/env.ts';
import {
  getAdminAnalytics,
  listAnnouncements,
  listEvents,
  listUsersForAdmin,
} from '../repositories/store.ts';
import { getGoogleCalendarConfigStatus } from '../services/calendarService.ts';
import { isCloudinaryConfigured, uploadPosterToCloudinary } from '../services/cloudinaryService.ts';

export async function getAdminDashboard(_req: Request, res: Response, next: NextFunction) {
  try {
    const [analytics, eventsResult, announcements] = await Promise.all([
      getAdminAnalytics(),
      listEvents({ limit: 50 }),
      listAnnouncements(),
    ]);
    res.json({
      success: true,
      data: {
        analytics,
        recentEvents: eventsResult.events.slice(0, 8),
        recentAnnouncements: announcements.slice(0, 5),
        integrations: getIntegrationStatus(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const users = await listUsersForAdmin(search);
    res.json({ success: true, data: { users } });
  } catch (err) {
    next(err);
  }
}

export async function getAnalytics(_req: Request, res: Response, next: NextFunction) {
  try {
    const analytics = await getAdminAnalytics();
    res.json({ success: true, data: analytics });
  } catch (err) {
    next(err);
  }
}

export async function uploadPoster(req: Request, res: Response, next: NextFunction) {
  try {
    if (!isCloudinaryConfigured()) {
      res.status(503).json({
        success: false,
        configured: false,
        message:
          'Cloudinary upload is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET on the server, or choose a built-in campus poster.',
      });
      return;
    }
    const file = req.file;
    if (!file) {
      res.status(400).json({ success: false, message: 'No image file provided.' });
      return;
    }
    const uploaded = await uploadPosterToCloudinary(file.buffer, file.originalname);
    res.status(201).json({ success: true, data: uploaded });
  } catch (err) {
    next(err);
  }
}

export async function getIntegrationsStatus(_req: Request, res: Response) {
  res.json({
    success: true,
    data: {
      ...getIntegrationStatus(),
      googleCalendar: getGoogleCalendarConfigStatus(),
    },
  });
}
