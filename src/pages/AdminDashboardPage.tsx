import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarPlus,
  Edit3,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  adminApi,
  announcementsApi,
  eventsApi,
  registrationsApi,
} from '../services/api.ts';
import {
  EVENT_CATEGORIES,
  type AdminAnalytics,
  type Announcement,
  type CampusEvent,
  type IntegrationStatus,
  type Registration,
  type User,
} from '../types/index.ts';
import { TactileButton } from '../components/ui/TactileButton.tsx';
import { triggerHaptic } from '../utils/haptics.ts';

const BUILTIN_POSTERS = [
  { label: 'Hackathon Atrium', url: '/src/assets/images/poster_hackathon_1797094360259.jpg' },
  { label: 'Robotics Lab', url: '/src/assets/images/poster_robotics_1797094360259.jpg' },
  { label: 'Cultural Amphitheater', url: '/src/assets/images/poster_cultural_night_1797094361387.jpg' },
  { label: 'Founders Pitch', url: '/src/assets/images/poster_startup_pitch_1797094360663.jpg' },
  { label: 'Arena Sports', url: '/src/assets/images/poster_sports_esports_1797094360361.jpg' },
];

function defaultEventForm() {
  const futureDate = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };
  return {
    title: '',
    description: '',
    category: 'Technical',
    posterUrl: BUILTIN_POSTERS[0].url,
    date: futureDate(10),
    startTime: '10:00',
    endTime: '13:00',
    venue: '',
    registrationDeadline: futureDate(9),
    maxParticipants: 100,
    organizer: '',
    status: 'upcoming' as CampusEvent['status'],
    isFree: true,
    price: 0,
    featured: false,
    rulesText: 'Valid student ID required at entry.',
  };
}

export function AdminDashboardPage() {
  const { user, loading: authLoading, adminClaimed, claimAdmin } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'analytics' | 'events' | 'announcements' | 'students'>('analytics');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Admin Claim State (First-run bootstrap)
  const [claimForm, setClaimForm] = useState({
    name: 'Campus Events Director',
    email: 'admin@campusconnect.edu',
    password: '',
  });
  const [claiming, setClaiming] = useState(false);

  // Event Form Modal State
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventForm, setEventForm] = useState(defaultEventForm);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);

  // Event Participants Drawer
  const [selectedEventForRoster, setSelectedEventForRoster] = useState<CampusEvent | null>(null);
  const [roster, setRoster] = useState<Registration[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);

  // Announcement Form
  const [annForm, setAnnForm] = useState({
    title: '',
    message: '',
    eventId: '',
    notifyByEmail: false,
  });
  const [savingAnn, setSavingAnn] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, eventsRes, annRes, usersRes] = await Promise.all([
        adminApi.dashboard(),
        eventsApi.list({ limit: 50 }),
        announcementsApi.list(),
        adminApi.users(studentSearch.trim() || undefined),
      ]);
      setAnalytics(dashRes.analytics);
      setIntegrations(dashRes.integrations);
      setEvents(eventsRes.events);
      setAnnouncements(annRes.announcements);
      setStudents(usersRes.users);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [studentSearch]);

  useEffect(() => {
    if (!authLoading && user?.role === 'admin') {
      loadAdminData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, loadAdminData]);

  const handleClaimAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setClaiming(true);
    try {
      await claimAdmin({
        name: claimForm.name.trim(),
        email: claimForm.email.trim(),
        password: claimForm.password,
      });
      setFeedback('Administrator account created and signed in.');
    } catch (err) {
      triggerHaptic('error');
      setErrorMsg(err instanceof Error ? err.message : 'Unable to claim admin account.');
    } finally {
      setClaiming(false);
    }
  };

  const handlePosterUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPoster(true);
    setErrorMsg(null);
    try {
      const uploaded = await adminApi.uploadPoster(file);
      setEventForm((prev) => ({ ...prev, posterUrl: uploaded.url }));
      triggerHaptic('success');
      setFeedback('Poster uploaded to Cloudinary.');
    } catch (err) {
      triggerHaptic('error');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Cloudinary upload unavailable. Select a built-in campus poster or enter an HTTPS image URL.'
      );
    } finally {
      setUploadingPoster(false);
    }
  };

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);
    setErrorMsg(null);
    setFeedback(null);

    const payload = {
      title: eventForm.title.trim(),
      description: eventForm.description.trim(),
      category: eventForm.category,
      posterUrl: eventForm.posterUrl.trim(),
      date: eventForm.date,
      startTime: eventForm.startTime,
      endTime: eventForm.endTime,
      venue: eventForm.venue.trim(),
      registrationDeadline: eventForm.registrationDeadline,
      maxParticipants: Number(eventForm.maxParticipants),
      organizer: eventForm.organizer.trim(),
      status: eventForm.status,
      isFree: eventForm.isFree,
      price: eventForm.isFree ? 0 : Number(eventForm.price),
      featured: eventForm.featured,
      rules: eventForm.rulesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
    };

    try {
      if (editingEventId) {
        await eventsApi.update(editingEventId, payload);
        setFeedback(`Updated "${payload.title}".`);
      } else {
        await eventsApi.create(payload);
        setFeedback(`Published new event "${payload.title}".`);
      }
      triggerHaptic('success');
      setShowEventForm(false);
      setEditingEventId(null);
      setEventForm(defaultEventForm());
      await loadAdminData();
    } catch (err) {
      triggerHaptic('error');
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save event.');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (ev: CampusEvent) => {
    setErrorMsg(null);
    setFeedback(null);
    try {
      await eventsApi.remove(ev.id);
      triggerHaptic('medium');
      setFeedback(`Deleted "${ev.title}".`);
      await loadAdminData();
    } catch (err) {
      triggerHaptic('error');
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete event.');
    }
  };

  const openRoster = async (ev: CampusEvent) => {
    setSelectedEventForRoster(ev);
    setLoadingRoster(true);
    try {
      const res = await registrationsApi.eventRegistrations(ev.id);
      setRoster(res.registrations);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load participant roster.');
    } finally {
      setLoadingRoster(false);
    }
  };

  const handlePublishAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAnn(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await announcementsApi.create({
        title: annForm.title.trim(),
        message: annForm.message.trim(),
        eventId: annForm.eventId || null,
        notifyByEmail: annForm.notifyByEmail,
      });
      triggerHaptic('success');
      setAnnForm({ title: '', message: '', eventId: '', notifyByEmail: false });
      const emailNote = res.emailDelivery ? ` (${res.emailDelivery.message})` : '';
      setFeedback(`Announcement published.${emailNote}`);
      await loadAdminData();
    } catch (err) {
      triggerHaptic('error');
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish announcement.');
    } finally {
      setSavingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      await announcementsApi.remove(id);
      triggerHaptic('medium');
      setFeedback('Announcement deleted.');
      await loadAdminData();
    } catch (err) {
      triggerHaptic('error');
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete announcement.');
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
        <div className="h-64 animate-pulse rounded-xl bg-[#151A2B]" />
      </div>
    );
  }

  // First-run Admin Claim Flow when no admin exists yet
  if (!user && !adminClaimed) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
        <div className="w-full rounded-2xl border border-[#815BFF]/40 bg-[#151A2B] p-7">
          <div className="flex items-center gap-2 text-[#42C8F5]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold">Initial Workspace Setup</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-white">
            Claim Admin Console
          </h1>
          <p className="mt-1.5 text-sm text-[#A5ADC0]">
            No administrator password has been configured yet. Create the initial CampusConnect
            administrator account below to lock setup and manage campus events.
          </p>

          {errorMsg && (
            <div role="alert" className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleClaimAdmin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="claim-name" className="block text-xs font-medium text-[#A5ADC0]">
                Administrator Name
              </label>
              <input
                id="claim-name"
                type="text"
                required
                value={claimForm.name}
                onChange={(e) => setClaimForm({ ...claimForm, name: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="claim-email" className="block text-xs font-medium text-[#A5ADC0]">
                Administrator Email
              </label>
              <input
                id="claim-email"
                type="email"
                required
                value={claimForm.email}
                onChange={(e) => setClaimForm({ ...claimForm, email: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="claim-pass" className="block text-xs font-medium text-[#A5ADC0]">
                Password (min 8 characters)
              </label>
              <input
                id="claim-pass"
                type="password"
                required
                value={claimForm.password}
                onChange={(e) => setClaimForm({ ...claimForm, password: e.target.value })}
                placeholder="Choose a strong admin password"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>
            <TactileButton type="submit" className="w-full" disabled={claiming}>
              {claiming ? 'Initializing Admin...' : 'Initialize Admin Account'}
            </TactileButton>
          </form>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#42C8F5]" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-bold text-white">
          Administrator Sign In Required
        </h1>
        <p className="mt-2 text-sm text-[#A5ADC0]">
          Sign in with an administrator account to create events, inspect registrations, and publish
          announcements.
        </p>
        <TactileButton className="mt-6" onClick={() => navigate('/login?redirect=/admin')}>
          Sign In
        </TactileButton>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-400" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-bold text-white">Access Restricted</h1>
        <p className="mt-2 text-sm text-[#A5ADC0]">
          Signed in as {user.email} ({user.role}). Administrator privileges are enforced on the
          server and required to open the Admin Console.
        </p>
        <TactileButton className="mt-6" variant="outline" onClick={() => navigate('/dashboard')}>
          Return to Student Dashboard
        </TactileButton>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-white/[0.09] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#42C8F5]">
            CampusConnect Administration · {user.email}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">
            Event Operations Console
          </h1>
          <p className="mt-1 text-sm text-[#A5ADC0]">
            Manage campus events, capacities, participant rosters, and official announcements.
          </p>
        </div>

        <TactileButton
          onClick={() => {
            setEditingEventId(null);
            setEventForm(defaultEventForm());
            setShowEventForm(true);
          }}
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          Create Event
        </TactileButton>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
        {[
          { id: 'analytics', label: 'Analytics Overview', icon: BarChart3 },
          { id: 'events', label: `Events (${events.length})`, icon: CalendarPlus },
          { id: 'announcements', label: `Announcements (${announcements.length})`, icon: Bell },
          { id: 'students', label: `Student Directory (${students.length})`, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                triggerHaptic('light');
                setActiveTab(tab.id as typeof activeTab);
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#815BFF] text-white'
                  : 'border border-white/[0.09] bg-[#151A2B] text-[#A5ADC0] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-3.5 text-sm text-emerald-200">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="mt-6 rounded-lg border border-rose-500/30 bg-rose-950/30 p-3.5 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Create / Edit Event Panel */}
      {showEventForm && (
        <section className="mt-6 rounded-xl border border-[#815BFF]/40 bg-[#151A2B] p-6">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
            <h2 className="font-display text-xl font-semibold text-white">
              {editingEventId ? 'Edit Campus Event' : 'Create Campus Event'}
            </h2>
            <button
              type="button"
              onClick={() => setShowEventForm(false)}
              className="text-xs text-[#A5ADC0] hover:text-white"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSaveEvent} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="ev-title" className="block text-xs font-medium text-[#A5ADC0]">
                Event Title
              </label>
              <input
                id="ev-title"
                type="text"
                required
                value={eventForm.title}
                onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                placeholder="AI Systems Build Sprint"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-category" className="block text-xs font-medium text-[#A5ADC0]">
                Category
              </label>
              <select
                id="ev-category"
                value={eventForm.category}
                onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ev-organizer" className="block text-xs font-medium text-[#A5ADC0]">
                Organizer / Club
              </label>
              <input
                id="ev-organizer"
                type="text"
                required
                value={eventForm.organizer}
                onChange={(e) => setEventForm({ ...eventForm, organizer: e.target.value })}
                placeholder="Computer Science Society"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-venue" className="block text-xs font-medium text-[#A5ADC0]">
                Venue
              </label>
              <input
                id="ev-venue"
                type="text"
                required
                value={eventForm.venue}
                onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                placeholder="Innovation Hall B"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-capacity" className="block text-xs font-medium text-[#A5ADC0]">
                Max Participants
              </label>
              <input
                id="ev-capacity"
                type="number"
                min={1}
                max={10000}
                required
                value={eventForm.maxParticipants}
                onChange={(e) => setEventForm({ ...eventForm, maxParticipants: Number(e.target.value) })}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-date" className="block text-xs font-medium text-[#A5ADC0]">
                Event Date
              </label>
              <input
                id="ev-date"
                type="date"
                required
                value={eventForm.date}
                onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-deadline" className="block text-xs font-medium text-[#A5ADC0]">
                Registration Deadline
              </label>
              <input
                id="ev-deadline"
                type="date"
                required
                value={eventForm.registrationDeadline}
                onChange={(e) => setEventForm({ ...eventForm, registrationDeadline: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ev-start" className="block text-xs font-medium text-[#A5ADC0]">
                  Start Time
                </label>
                <input
                  id="ev-start"
                  type="time"
                  required
                  value={eventForm.startTime}
                  onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ev-end" className="block text-xs font-medium text-[#A5ADC0]">
                  End Time
                </label>
                <input
                  id="ev-end"
                  type="time"
                  required
                  value={eventForm.endTime}
                  onChange={(e) => setEventForm({ ...eventForm, endTime: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ev-status" className="block text-xs font-medium text-[#A5ADC0]">
                Status
              </label>
              <select
                id="ev-status"
                value={eventForm.status}
                onChange={(e) =>
                  setEventForm({ ...eventForm, status: e.target.value as CampusEvent['status'] })
                }
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ev-poster" className="block text-xs font-medium text-[#A5ADC0]">
                Poster Image URL (Cloudinary Upload or Campus Preset)
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  id="ev-poster"
                  type="text"
                  required
                  value={eventForm.posterUrl}
                  onChange={(e) => setEventForm({ ...eventForm, posterUrl: e.target.value })}
                  className="flex-1 rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
                />
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#101626] px-4 py-2 text-xs font-medium text-white hover:border-[#42C8F5]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploadingPoster ? 'Uploading...' : 'Upload to Cloudinary'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => handlePosterUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {BUILTIN_POSTERS.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setEventForm({ ...eventForm, posterUrl: p.url })}
                    className={`rounded px-2.5 py-1 text-[11px] ${
                      eventForm.posterUrl === p.url
                        ? 'bg-[#815BFF] text-white'
                        : 'bg-[#101626] text-[#A5ADC0] hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ev-desc" className="block text-xs font-medium text-[#A5ADC0]">
                Event Description
              </label>
              <textarea
                id="ev-desc"
                rows={3}
                required
                value={eventForm.description}
                onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                placeholder="Provide agenda, speaker background, and key takeaways..."
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ev-rules" className="block text-xs font-medium text-[#A5ADC0]">
                Rules &amp; Requirements (one per line)
              </label>
              <textarea
                id="ev-rules"
                rows={2}
                value={eventForm.rulesText}
                onChange={(e) => setEventForm({ ...eventForm, rulesText: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-xs text-white">
                <input
                  type="checkbox"
                  checked={eventForm.isFree}
                  onChange={(e) => setEventForm({ ...eventForm, isFree: e.target.checked })}
                  className="h-4 w-4 accent-[#815BFF]"
                />
                Free Entry
              </label>
              {!eventForm.isFree && (
                <input
                  type="number"
                  min={1}
                  aria-label="Ticket price in USD"
                  value={eventForm.price}
                  onChange={(e) => setEventForm({ ...eventForm, price: Number(e.target.value) })}
                  className="w-24 rounded-lg border border-white/10 bg-[#101626] px-2.5 py-1.5 text-xs text-white"
                />
              )}
              <label className="flex items-center gap-2 text-xs text-white">
                <input
                  type="checkbox"
                  checked={eventForm.featured}
                  onChange={(e) => setEventForm({ ...eventForm, featured: e.target.checked })}
                  className="h-4 w-4 accent-[#815BFF]"
                />
                Featured on Homepage
              </label>
            </div>

            <div className="flex justify-end gap-3 md:col-span-2">
              <TactileButton variant="outline" onClick={() => setShowEventForm(false)}>
                Cancel
              </TactileButton>
              <TactileButton type="submit" disabled={savingEvent}>
                {savingEvent ? 'Saving...' : editingEventId ? 'Update Event' : 'Publish Event'}
              </TactileButton>
            </div>
          </form>
        </section>
      )}

      {/* TAB 1: Analytics Overview */}
      {activeTab === 'analytics' && (
        <div className="mt-8 space-y-8">
          {loading || !analytics ? (
            <div className="h-48 animate-pulse rounded-xl bg-[#151A2B]" />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-5">
                  <div className="text-xs text-[#A5ADC0]">Total Events</div>
                  <div className="mt-2 font-mono-num text-3xl font-bold text-white">
                    {analytics.summary.totalEvents}
                  </div>
                  <div className="mt-1 text-xs text-[#A5ADC0] tabular-nums">
                    {analytics.summary.upcomingEvents} upcoming
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-5">
                  <div className="text-xs text-[#A5ADC0]">Confirmed Registrations</div>
                  <div className="mt-2 font-mono-num text-3xl font-bold text-[#42C8F5]">
                    {analytics.summary.confirmedRegistrations}
                  </div>
                  <div className="mt-1 text-xs text-[#A5ADC0] tabular-nums">
                    Across {analytics.summary.totalOccupied} occupied seats
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-5">
                  <div className="text-xs text-[#A5ADC0]">Registered Students</div>
                  <div className="mt-2 font-mono-num text-3xl font-bold text-white">
                    {analytics.summary.totalStudents}
                  </div>
                  <div className="mt-1 text-xs text-[#A5ADC0]">Verified campus accounts</div>
                </div>
                <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-5">
                  <div className="text-xs text-[#A5ADC0]">Campus Seat Occupancy</div>
                  <div className="mt-2 font-mono-num text-3xl font-bold text-white">
                    {analytics.summary.occupancyRate}%
                  </div>
                  <div className="mt-1 text-xs text-[#A5ADC0] tabular-nums">
                    {analytics.summary.totalOccupied}/{analytics.summary.totalCapacity} capacity
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6 lg:col-span-7">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Registration Breakdown by Category
                  </h2>
                  <div className="mt-5 space-y-4">
                    {analytics.categoryBreakdown.map((item) => {
                      const pct =
                        item.capacity > 0
                          ? Math.min(100, Math.round((item.registrations / item.capacity) * 100))
                          : 0;
                      return (
                        <div key={item.category}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-white">{item.category}</span>
                            <span className="font-mono-num text-[#A5ADC0]">
                              {item.registrations}/{item.capacity} seats ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#080B16]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#815BFF] to-[#42C8F5]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6 lg:col-span-5">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Top Events &amp; Integrations
                  </h2>
                  <div className="mt-4 divide-y divide-white/[0.08]">
                    {analytics.topEvents.map((ev) => (
                      <div key={ev.id} className="flex items-center justify-between py-2.5 text-xs">
                        <span className="truncate pr-3 font-medium text-white">{ev.title}</span>
                        <span className="font-mono-num shrink-0 text-[#42C8F5]">
                          {ev.registeredCount}/{ev.maxParticipants}
                        </span>
                      </div>
                    ))}
                  </div>

                  {integrations && (
                    <div className="mt-6 border-t border-white/[0.08] pt-4 text-xs text-[#A5ADC0] space-y-1.5">
                      <div className="flex justify-between">
                        <span>Database Engine</span>
                        <span className="text-white">{integrations.database}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Cloudinary Posters</span>
                        <span className={integrations.cloudinary ? 'text-emerald-400' : 'text-amber-300'}>
                          {integrations.cloudinary ? 'Configured' : 'Needs Keys'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Resend Emails</span>
                        <span className={integrations.resend ? 'text-emerald-400' : 'text-amber-300'}>
                          {integrations.resend ? 'Configured' : 'Needs Keys'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Calendar Sync</span>
                        <span className="text-emerald-400">Active (Links &amp; .ics)</span>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: Events Management */}
      {activeTab === 'events' && (
        <div className="mt-8 space-y-6">
          <div className="overflow-x-auto rounded-xl border border-white/[0.09] bg-[#151A2B]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#101626] text-xs text-[#A5ADC0]">
                <tr>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium text-right">Seats</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-white">{ev.title}</td>
                    <td className="px-4 py-3 text-xs text-[#A5ADC0]">{ev.category}</td>
                    <td className="px-4 py-3 font-mono-num text-xs text-[#A5ADC0]">{ev.date}</td>
                    <td className="px-4 py-3 font-mono-num text-xs text-right text-white">
                      {ev.registeredCount}/{ev.maxParticipants}
                    </td>
                    <td className="px-4 py-3 text-xs capitalize text-[#42C8F5]">{ev.status}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openRoster(ev)}
                          aria-label={`View participants for ${ev.title}`}
                          className="rounded border border-white/10 bg-[#101626] px-2.5 py-1 text-xs text-white hover:border-[#42C8F5]"
                        >
                          Roster
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEventId(ev.id);
                            setEventForm({
                              title: ev.title,
                              description: ev.description,
                              category: ev.category,
                              posterUrl: ev.posterUrl,
                              date: ev.date,
                              startTime: ev.startTime,
                              endTime: ev.endTime,
                              venue: ev.venue,
                              registrationDeadline: ev.registrationDeadline,
                              maxParticipants: ev.maxParticipants,
                              organizer: ev.organizer,
                              status: ev.status,
                              isFree: ev.isFree,
                              price: ev.price,
                              featured: ev.featured,
                              rulesText: ev.rules.join('\n'),
                            });
                            setShowEventForm(true);
                          }}
                          aria-label={`Edit ${ev.title}`}
                          className="rounded border border-white/10 bg-[#101626] p-1.5 text-[#A5ADC0] hover:text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev)}
                          aria-label={`Delete ${ev.title}`}
                          className="rounded border border-rose-500/30 bg-rose-950/30 p-1.5 text-rose-300 hover:bg-rose-900/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedEventForRoster && (
            <section className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <h3 className="font-display text-lg font-semibold text-white">
                  Participant Roster — {selectedEventForRoster.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedEventForRoster(null)}
                  className="text-xs text-[#A5ADC0] hover:text-white"
                >
                  Close
                </button>
              </div>
              {loadingRoster ? (
                <p className="mt-4 text-sm text-[#A5ADC0]">Loading participants...</p>
              ) : roster.length === 0 ? (
                <p className="mt-4 text-sm text-[#A5ADC0]">No students have registered yet.</p>
              ) : (
                <div className="mt-4 divide-y divide-white/[0.08]">
                  {roster.map((r) => (
                    <div key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <span className="font-medium text-white">
                          {r.student?.name || 'Student'}
                        </span>
                        <span className="mx-2 text-[#A5ADC0]">·</span>
                        <span className="text-[#A5ADC0]">{r.student?.rollNumber}</span>
                        <span className="mx-2 text-[#A5ADC0]">·</span>
                        <span className="text-[#A5ADC0]">{r.student?.email}</span>
                      </div>
                      <span
                        className={
                          r.status === 'confirmed' ? 'text-emerald-400' : 'text-rose-400'
                        }
                      >
                        {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 3: Announcements */}
      {activeTab === 'announcements' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <section className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6 lg:col-span-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Publish Announcement
            </h2>
            <form onSubmit={handlePublishAnnouncement} className="mt-4 space-y-4">
              <div>
                <label htmlFor="ann-title" className="block text-xs font-medium text-[#A5ADC0]">
                  Announcement Title
                </label>
                <input
                  id="ann-title"
                  type="text"
                  required
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  placeholder="Schedule update for North Atrium"
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="ann-event" className="block text-xs font-medium text-[#A5ADC0]">
                  Related Event (optional)
                </label>
                <select
                  id="ann-event"
                  value={annForm.eventId}
                  onChange={(e) => setAnnForm({ ...annForm, eventId: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
                >
                  <option value="">General Campus Notice</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ann-msg" className="block text-xs font-medium text-[#A5ADC0]">
                  Message
                </label>
                <textarea
                  id="ann-msg"
                  rows={4}
                  required
                  value={annForm.message}
                  onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })}
                  placeholder="Write clear instructions for students..."
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#A5ADC0]">
                <input
                  type="checkbox"
                  checked={annForm.notifyByEmail}
                  onChange={(e) => setAnnForm({ ...annForm, notifyByEmail: e.target.checked })}
                  className="h-4 w-4 accent-[#815BFF]"
                />
                Broadcast via Resend email (when configured)
              </label>
              <TactileButton type="submit" className="w-full" disabled={savingAnn}>
                {savingAnn ? 'Publishing...' : 'Publish Announcement'}
              </TactileButton>
            </form>
          </section>

          <section className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6 lg:col-span-7">
            <h2 className="font-display text-lg font-semibold text-white">
              Published Bulletins
            </h2>
            <div className="mt-4 divide-y divide-white/[0.08]">
              {announcements.map((ann) => (
                <div key={ann.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                  <div>
                    <div className="text-xs text-[#A5ADC0] tabular-nums">
                      {new Date(ann.publishedAt).toLocaleDateString()}
                      {ann.eventTitle ? ` · ${ann.eventTitle}` : ''}
                    </div>
                    <h3 className="mt-1 font-display text-sm font-semibold text-white">
                      {ann.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#A5ADC0]">{ann.message}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete announcement ${ann.title}`}
                    onClick={() => handleDeleteAnnouncement(ann.id)}
                    className="rounded border border-rose-500/30 bg-rose-950/30 p-1.5 text-rose-300 hover:bg-rose-900/40 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Student Directory */}
      {activeTab === 'students' && (
        <div className="mt-8 space-y-4">
          <div className="relative max-w-md">
            <label htmlFor="admin-student-search" className="sr-only">
              Search students
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A5ADC0]"
              aria-hidden="true"
            />
            <input
              id="admin-student-search"
              type="search"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Search by name, roll number, or department..."
              className="w-full rounded-lg border border-white/10 bg-[#151A2B] py-2.5 pl-9 pr-3 text-sm text-white focus:border-[#815BFF] focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/[0.09] bg-[#151A2B]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#101626] text-xs text-[#A5ADC0]">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Roll Number</th>
                  <th className="px-4 py-3 font-medium">Department</th>
                  <th className="px-4 py-3 font-medium">Year</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-white">{s.name}</td>
                    <td className="px-4 py-3 text-xs text-[#A5ADC0]">{s.email}</td>
                    <td className="px-4 py-3 font-mono-num text-xs text-white">{s.rollNumber}</td>
                    <td className="px-4 py-3 text-xs text-[#A5ADC0]">{s.department}</td>
                    <td className="px-4 py-3 text-xs text-[#A5ADC0]">{s.academicYear}</td>
                    <td className="px-4 py-3 text-xs capitalize text-[#42C8F5]">{s.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
