import type {
  AdminAnalytics,
  Announcement,
  CampusEvent,
  IntegrationStatus,
  Registration,
  User,
} from '../types/index.ts';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

let inMemoryToken: string | null = null;

export function setInMemoryAuthToken(token: string | null) {
  inMemoryToken = token;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string>;
  configured?: boolean;
  constructor(status: number, message: string, errors?: Record<string, string>, configured?: boolean) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.configured = configured;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'CampusConnect');
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      res.status,
      payload.message || `Request failed with status ${res.status}`,
      payload.errors,
      payload.configured
    );
  }
  return payload.data as T;
}

export const authApi = {
  getAdminStatus: () => request<{ adminClaimed: boolean }>('/api/auth/admin-status'),
  setupAdmin: async (body: { name: string; email: string; password: string }) => {
    const data = await request<{ user: User; token: string }>('/api/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    setInMemoryAuthToken(data.token);
    return data;
  },
  register: async (body: {
    name: string;
    email: string;
    password: string;
    rollNumber: string;
    department: string;
    academicYear: string;
  }) => {
    const data = await request<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    setInMemoryAuthToken(data.token);
    return data;
  },
  login: async (body: { email: string; password: string }) => {
    const data = await request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    setInMemoryAuthToken(data.token);
    return data;
  },
  logout: async () => {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'CampusConnect' },
      });
    } finally {
      setInMemoryAuthToken(null);
    }
  },
  session: () => request<{ user: User | null }>('/api/auth/session'),
  me: () => request<{ user: User }>('/api/auth/me'),
  updateProfile: (body: { name?: string; department?: string; academicYear?: string }) =>
    request<{ user: User }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  forgotPassword: (email: string) =>
    fetch(`${API_BASE}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'CampusConnect' },
      credentials: 'include',
      body: JSON.stringify({ email }),
    }).then(async (r) => {
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new ApiError(r.status, json.message || 'Failed to submit request.');
      return json as { success: boolean; message: string; data?: { emailDelivery?: { configured: boolean; sent: boolean; message: string } } };
    }),
  resetPassword: (body: { token: string; password: string }) =>
    fetch(`${API_BASE}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'CampusConnect' },
      credentials: 'include',
      body: JSON.stringify(body),
    }).then(async (r) => {
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new ApiError(r.status, json.message || 'Password reset failed.');
      return json as { success: boolean; message: string };
    }),
};

export const eventsApi = {
  list: (params: Record<string, string | number | undefined> = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return request<{ events: CampusEvent[]; total: number; page: number; totalPages: number }>(
      `/api/events${qs ? `?${qs}` : ''}`
    );
  },
  get: (id: string) => request<{ event: CampusEvent; calendarUrl: string }>(`/api/events/${id}`),
  create: (body: Partial<CampusEvent>) =>
    request<{ event: CampusEvent }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: Partial<CampusEvent>) =>
    request<{ event: CampusEvent }>(`/api/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  remove: (id: string) =>
    request<unknown>(`/api/events/${id}`, {
      method: 'DELETE',
    }),
};

export const registrationsApi = {
  register: (eventId: string) =>
    request<{
      registration: Registration;
      event: CampusEvent;
      calendarUrl: string;
      emailDelivery?: { sent: boolean; configured: boolean; message: string };
    }>('/api/registrations', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    }),
  myRegistrations: () => request<{ registrations: Registration[] }>('/api/registrations/my'),
  eventRegistrations: (eventId: string) =>
    request<{ registrations: Registration[] }>(`/api/registrations/event/${eventId}`),
  cancel: (registrationId: string) =>
    request<{ registration: Registration }>(`/api/registrations/${registrationId}`, {
      method: 'DELETE',
    }),
};

export const announcementsApi = {
  list: (eventId?: string) =>
    request<{ announcements: Announcement[] }>(
      `/api/announcements${eventId ? `?eventId=${encodeURIComponent(eventId)}` : ''}`
    ),
  create: (body: { title: string; message: string; eventId?: string | null; notifyByEmail?: boolean }) =>
    request<{
      announcement: Announcement;
      emailDelivery?: { sent: boolean; configured: boolean; message: string } | null;
    }>('/api/announcements', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: { title?: string; message?: string; eventId?: string | null }) =>
    request<{ announcement: Announcement }>(`/api/announcements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  remove: (id: string) =>
    request<unknown>(`/api/announcements/${id}`, {
      method: 'DELETE',
    }),
};

export const adminApi = {
  dashboard: () =>
    request<{
      analytics: AdminAnalytics;
      recentEvents: CampusEvent[];
      recentAnnouncements: Announcement[];
      integrations: IntegrationStatus;
    }>('/api/admin/dashboard'),
  users: (search?: string) =>
    request<{ users: User[] }>(`/api/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  analytics: () => request<AdminAnalytics>('/api/admin/analytics'),
  uploadPoster: (file: File) => {
    const fd = new FormData();
    fd.append('poster', file);
    return request<{ url: string; publicId: string }>('/api/admin/upload-poster', {
      method: 'POST',
      body: fd,
    });
  },
  integrationsStatus: () => request<IntegrationStatus>('/api/integrations/status'),
};
