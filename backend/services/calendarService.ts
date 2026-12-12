import { env } from '../config/env.ts';

export interface CalendarEventInput {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  organizer: string;
}

function toCompactUtc(dateStr: string, timeStr: string): string {
  const baseDate = dateStr.slice(0, 10);
  const [hours = '09', minutes = '00'] = timeStr.split(':');
  const hh = hours.padStart(2, '0');
  const mm = minutes.padStart(2, '0');
  const d = new Date(`${baseDate}T${hh}:${mm}:00Z`);
  if (Number.isNaN(d.getTime())) {
    return `${baseDate.replace(/-/g, '')}T090000Z`;
  }
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function buildGoogleCalendarTemplateUrl(event: CalendarEventInput): string {
  const start = toCompactUtc(event.date, event.startTime);
  const end = toCompactUtc(event.date, event.endTime);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${start}/${end}`,
    details: `${event.description}\n\nOrganized by: ${event.organizer}\nManaged via CampusConnect`,
    location: event.venue,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildIcsContent(event: CalendarEventInput): string {
  const start = toCompactUtc(event.date, event.startTime);
  const end = toCompactUtc(event.date, event.endTime);
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const escapedDesc = event.description.replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
  const escapedTitle = event.title.replace(/[,;]/g, '\\$&');
  const escapedVenue = event.venue.replace(/[,;]/g, '\\$&');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CampusConnect//Event Calendar//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}@campusconnect.edu`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapedTitle}`,
    `DESCRIPTION:${escapedDesc}`,
    `LOCATION:${escapedVenue}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function getGoogleCalendarConfigStatus() {
  const oauthConfigured = Boolean(env.googleCalendar.clientId && env.googleCalendar.clientSecret);
  return {
    oauthConfigured,
    templateLinksSupported: true,
    icsSupported: true,
    message: oauthConfigured
      ? 'Google Calendar OAuth credentials detected.'
      : 'Direct Google Calendar event links and .ics exports are active. To enable automated server-side Google Calendar API pushes, set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
  };
}
