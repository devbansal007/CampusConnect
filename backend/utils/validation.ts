export const EVENT_CATEGORIES = [
  'Technical',
  'Hackathons',
  'Cultural',
  'Sports',
  'Workshops',
  'Seminars',
  'Entrepreneurship',
  'Music and Entertainment',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_STATUSES = ['upcoming', 'ongoing', 'completed', 'cancelled'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export function sanitizeText(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isStrongPassword(password: string): boolean {
  return typeof password === 'string' && password.length >= 8 && password.length <= 128;
}

export function isSafeHttpOrLocalAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function containsNoSqlOperator(obj: unknown): boolean {
  if (obj === null || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) return obj.some(containsNoSqlOperator);
  for (const [key, val] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('.')) return true;
    if (containsNoSqlOperator(val)) return true;
  }
  return false;
}

export function computeAvailableSeats(maxParticipants: number, registeredCount: number): number {
  return Math.max(0, Math.floor(maxParticipants) - Math.max(0, Math.floor(registeredCount)));
}

export function isRegistrationOpen(
  event: {
    status: string;
    registrationDeadline: string;
    maxParticipants: number;
    registeredCount: number;
  },
  now: Date = new Date()
): { open: boolean; reason?: string } {
  if (event.status === 'cancelled') {
    return { open: false, reason: 'Event has been cancelled.' };
  }
  if (event.status === 'completed') {
    return { open: false, reason: 'Event has already concluded.' };
  }
  const deadline = new Date(event.registrationDeadline);
  if (!Number.isNaN(deadline.getTime()) && now.getTime() > deadline.getTime()) {
    return { open: false, reason: 'Registration deadline has passed.' };
  }
  if (computeAvailableSeats(event.maxParticipants, event.registeredCount) <= 0) {
    return { open: false, reason: 'Event has reached maximum participant capacity.' };
  }
  return { open: true };
}

export interface RegisterPayloadInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  rollNumber?: unknown;
  department?: unknown;
  academicYear?: unknown;
}

export function validateStudentRegistration(input: RegisterPayloadInput) {
  const errors: Record<string, string> = {};
  const name = sanitizeText(input.name, 100);
  const email = sanitizeText(input.email, 160).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const rollNumber = sanitizeText(input.rollNumber, 40).toUpperCase();
  const department = sanitizeText(input.department, 100);
  const academicYear = sanitizeText(input.academicYear, 40);

  if (name.length < 2) errors.name = 'Full name must be at least 2 characters.';
  if (!isValidEmail(email)) errors.email = 'Enter a valid college email address.';
  if (!isStrongPassword(password)) errors.password = 'Password must be at least 8 characters.';
  if (rollNumber.length < 3) errors.rollNumber = 'Roll number is required.';
  if (department.length < 2) errors.department = 'Department is required.';
  if (academicYear.length < 2) errors.academicYear = 'Academic year is required.';

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { name, email, password, rollNumber, department, academicYear },
  };
}

export interface EventPayloadInput {
  title?: unknown;
  description?: unknown;
  category?: unknown;
  posterUrl?: unknown;
  date?: unknown;
  startTime?: unknown;
  endTime?: unknown;
  venue?: unknown;
  registrationDeadline?: unknown;
  maxParticipants?: unknown;
  organizer?: unknown;
  status?: unknown;
  isFree?: unknown;
  price?: unknown;
  featured?: unknown;
  rules?: unknown;
}

export function validateEventInput(input: EventPayloadInput) {
  const errors: Record<string, string> = {};
  const title = sanitizeText(input.title, 140);
  const description = sanitizeText(input.description, 4000);
  const category = sanitizeText(input.category, 60);
  const posterUrl = sanitizeText(input.posterUrl, 600);
  const date = sanitizeText(input.date, 40);
  const startTime = sanitizeText(input.startTime, 20);
  const endTime = sanitizeText(input.endTime, 20);
  const venue = sanitizeText(input.venue, 160);
  const registrationDeadline = sanitizeText(input.registrationDeadline, 40);
  const maxParticipants = Number(input.maxParticipants);
  const organizer = sanitizeText(input.organizer, 120);
  const status = sanitizeText(input.status || 'upcoming', 30) as EventStatus;
  const isFree = input.isFree === undefined ? true : Boolean(input.isFree);
  const price = isFree ? 0 : Math.max(0, Number(input.price || 0));
  const featured = Boolean(input.featured);
  const rules = Array.isArray(input.rules)
    ? input.rules.map((r) => sanitizeText(r, 300)).filter(Boolean).slice(0, 15)
    : [];

  if (title.length < 3) errors.title = 'Event title must be at least 3 characters.';
  if (description.length < 15) errors.description = 'Description must be at least 15 characters.';
  if (!EVENT_CATEGORIES.includes(category as EventCategory)) {
    errors.category = 'Select a valid event category.';
  }
  if (!posterUrl || !isSafeHttpOrLocalAssetUrl(posterUrl)) {
    errors.posterUrl = 'Provide a valid event poster URL or uploaded image path.';
  }
  if (!date || Number.isNaN(new Date(date).getTime())) errors.date = 'Valid event date is required.';
  if (!startTime) errors.startTime = 'Start time is required.';
  if (!endTime) errors.endTime = 'End time is required.';
  if (venue.length < 2) errors.venue = 'Venue is required.';
  if (!registrationDeadline || Number.isNaN(new Date(registrationDeadline).getTime())) {
    errors.registrationDeadline = 'Valid registration deadline is required.';
  }
  if (!Number.isFinite(maxParticipants) || maxParticipants < 1 || maxParticipants > 10000) {
    errors.maxParticipants = 'Capacity must be between 1 and 10,000.';
  }
  if (organizer.length < 2) errors.organizer = 'Organizer name is required.';
  if (!EVENT_STATUSES.includes(status)) {
    errors.status = 'Invalid event status.';
  }
  if (!isFree && (!Number.isFinite(price) || price <= 0)) {
    errors.price = 'Paid events require a valid ticket price greater than 0.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      title,
      description,
      category: category as EventCategory,
      posterUrl,
      date,
      startTime,
      endTime,
      venue,
      registrationDeadline,
      maxParticipants: Math.floor(maxParticipants),
      organizer,
      status,
      isFree,
      price,
      featured,
      rules,
    },
  };
}
