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

export interface User {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  department: string;
  academicYear: string;
  role: 'student' | 'admin';
  createdAt: string;
}

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory | string;
  posterUrl: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  registrationDeadline: string;
  maxParticipants: number;
  registeredCount: number;
  availableSeats: number;
  organizer: string;
  isFree: boolean;
  price: number;
  featured: boolean;
  rules: string[];
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface Registration {
  id: string;
  studentId: string;
  eventId: string;
  registrationDate: string;
  status: 'confirmed' | 'cancelled';
  event?: CampusEvent | null;
  student?: User | null;
  calendarUrl?: string | null;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  eventId: string | null;
  eventTitle?: string | null;
  createdBy: string;
  createdByName?: string;
  publishedAt: string;
}

export interface AdminAnalytics {
  summary: {
    totalEvents: number;
    upcomingEvents: number;
    totalStudents: number;
    confirmedRegistrations: number;
    totalCapacity: number;
    totalOccupied: number;
    occupancyRate: number;
    announcementsCount: number;
  };
  categoryBreakdown: Array<{
    category: string;
    events: number;
    registrations: number;
    capacity: number;
  }>;
  departmentBreakdown: Array<{
    department: string;
    count: number;
  }>;
  topEvents: Array<{
    id: string;
    title: string;
    category: string;
    registeredCount: number;
    maxParticipants: number;
    occupancyPercent: number;
  }>;
}

export interface IntegrationStatus {
  database: string;
  cloudinary: boolean;
  resend: boolean;
  googleCalendarOAuth: boolean;
  googleCalendarLinks: boolean;
  googleCalendar?: {
    oauthConfigured: boolean;
    templateLinksSupported: boolean;
    icsSupported: boolean;
    message: string;
  };
}
