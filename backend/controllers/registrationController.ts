import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  cancelRegistration,
  listMyRegistrations,
  listRegistrationsByEvent,
  registerStudentForEvent,
} from '../repositories/store.ts';
import { sendRegistrationConfirmationEmail } from '../services/emailService.ts';
import { buildGoogleCalendarTemplateUrl } from '../services/calendarService.ts';

export async function createRegistration(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Please sign in to register for events.' });
      return;
    }
    const eventId = typeof req.body?.eventId === 'string' ? req.body.eventId.trim() : '';
    if (!eventId) {
      res.status(400).json({ success: false, message: 'Event ID is required.' });
      return;
    }

    const { registration, event, student } = await registerStudentForEvent(req.user.id, eventId);

    const emailStatus = await sendRegistrationConfirmationEmail({
      studentEmail: student.email,
      studentName: student.name,
      eventTitle: event.title,
      eventDate: event.date,
      startTime: event.startTime,
      venue: event.venue,
    });

    res.status(201).json({
      success: true,
      data: {
        registration,
        event,
        calendarUrl: buildGoogleCalendarTemplateUrl(event),
        emailDelivery: emailStatus,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyRegistrations(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }
    const registrations = await listMyRegistrations(req.user.id);
    const enriched = registrations.map((r) => ({
      ...r,
      calendarUrl: r.event ? buildGoogleCalendarTemplateUrl(r.event) : null,
    }));
    res.json({ success: true, data: { registrations: enriched } });
  } catch (err) {
    next(err);
  }
}

export async function getEventRegistrations(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const registrations = await listRegistrationsByEvent(req.params.eventId);
    res.json({ success: true, data: { registrations } });
  } catch (err) {
    next(err);
  }
}

export async function deleteRegistration(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }
    const cancelled = await cancelRegistration(req.params.id, req.user.id, req.user.role);
    res.json({ success: true, data: { registration: cancelled } });
  } catch (err) {
    next(err);
  }
}
