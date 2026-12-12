import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGoogleCalendarTemplateUrl, buildIcsContent } from './calendarService.ts';

test('buildGoogleCalendarTemplateUrl encodes event details and UTC dates', () => {
  const url = buildGoogleCalendarTemplateUrl({
    id: 'evt-1',
    title: 'Horizon Hack 2026',
    description: 'Buildathon event',
    date: '2026-12-20',
    startTime: '09:00',
    endTime: '18:00',
    venue: 'North Atrium',
    organizer: 'ACM Chapter',
  });

  assert.ok(url.startsWith('https://calendar.google.com/calendar/render?'));
  assert.ok(url.includes('action=TEMPLATE'));
  assert.ok(url.includes('Horizon+Hack+2026'));
  assert.ok(url.includes('20261220T090000Z%2F20261220T180000Z'));
});

test('buildIcsContent produces valid VCALENDAR structure', () => {
  const ics = buildIcsContent({
    id: 'evt-99',
    title: 'AI Symposium',
    description: 'Research keynote',
    date: '2026-12-22',
    startTime: '14:30',
    endTime: '16:00',
    venue: 'Auditorium 101',
    organizer: 'CS Dept',
  });

  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('UID:evt-99@campusconnect.edu'));
  assert.ok(ics.includes('DTSTART:20261222T143000Z'));
  assert.ok(ics.includes('DTEND:20261222T160000Z'));
  assert.ok(ics.includes('END:VCALENDAR'));
});
