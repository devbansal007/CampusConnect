import type { NextFunction, Request, Response } from 'express';
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  updateEvent,
} from '../repositories/store.ts';
import { validateEventInput } from '../utils/validation.ts';
import { buildGoogleCalendarTemplateUrl, buildIcsContent } from '../services/calendarService.ts';

export async function getEvents(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await listEvents({
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      availability: typeof req.query.availability === 'string' ? req.query.availability : undefined,
      pricing: typeof req.query.pricing === 'string' ? req.query.pricing : undefined,
      dateFilter: typeof req.query.dateFilter === 'string' ? req.query.dateFilter : undefined,
      featured: typeof req.query.featured === 'string' ? req.query.featured : undefined,
      sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 12,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getEvent(req: Request, res: Response, next: NextFunction) {
  try {
    const event = await getEventById(req.params.id);
    if (!event) {
      res.status(404).json({ success: false, message: 'Event not found.' });
      return;
    }
    res.json({
      success: true,
      data: {
        event,
        calendarUrl: buildGoogleCalendarTemplateUrl(event),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function downloadEventIcs(req: Request, res: Response, next: NextFunction) {
  try {
    const event = await getEventById(req.params.id);
    if (!event) {
      res.status(404).json({ success: false, message: 'Event not found.' });
      return;
    }
    const ics = buildIcsContent(event);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="campusconnect-${event.id}.ics"`);
    res.send(ics);
  } catch (err) {
    next(err);
  }
}

export async function addEvent(req: Request, res: Response, next: NextFunction) {
  try {
    const validation = validateEventInput(req.body || {});
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        message: 'Please correct the event fields.',
        errors: validation.errors,
      });
      return;
    }
    const created = await createEvent(validation.data);
    res.status(201).json({ success: true, data: { event: created } });
  } catch (err) {
    next(err);
  }
}

export async function editEvent(req: Request, res: Response, next: NextFunction) {
  try {
    const existing = await getEventById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Event not found.' });
      return;
    }
    const merged = {
      title: req.body?.title ?? existing.title,
      description: req.body?.description ?? existing.description,
      category: req.body?.category ?? existing.category,
      posterUrl: req.body?.posterUrl ?? existing.posterUrl,
      date: req.body?.date ?? existing.date,
      startTime: req.body?.startTime ?? existing.startTime,
      endTime: req.body?.endTime ?? existing.endTime,
      venue: req.body?.venue ?? existing.venue,
      registrationDeadline: req.body?.registrationDeadline ?? existing.registrationDeadline,
      maxParticipants: req.body?.maxParticipants ?? existing.maxParticipants,
      organizer: req.body?.organizer ?? existing.organizer,
      status: req.body?.status ?? existing.status,
      isFree: req.body?.isFree ?? existing.isFree,
      price: req.body?.price ?? existing.price,
      featured: req.body?.featured ?? existing.featured,
      rules: req.body?.rules ?? existing.rules,
    };

    const validation = validateEventInput(merged);
    if (!validation.valid) {
      res.status(400).json({
        success: false,
        message: 'Please correct the event fields.',
        errors: validation.errors,
      });
      return;
    }

    if (validation.data.maxParticipants < existing.registeredCount) {
      res.status(400).json({
        success: false,
        message: `Capacity cannot be reduced below current confirmed registrations (${existing.registeredCount}).`,
      });
      return;
    }

    const updated = await updateEvent(req.params.id, validation.data);
    res.json({ success: true, data: { event: updated } });
  } catch (err) {
    next(err);
  }
}

export async function removeEvent(req: Request, res: Response, next: NextFunction) {
  try {
    const ok = await deleteEvent(req.params.id);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Event not found.' });
      return;
    }
    res.json({ success: true, message: 'Event deleted successfully.' });
  } catch (err) {
    next(err);
  }
}
