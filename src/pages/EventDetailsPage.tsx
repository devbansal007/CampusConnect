import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Users,
} from 'lucide-react';
import { announcementsApi, eventsApi, registrationsApi } from '../services/api.ts';
import type { Announcement, CampusEvent, Registration } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { EventPoster } from '../components/ui/EventPoster.tsx';
import { TactileButton } from '../components/ui/TactileButton.tsx';
import { triggerHaptic } from '../utils/haptics.ts';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [event, setEvent] = useState<CampusEvent | null>(null);
  const [calendarUrl, setCalendarUrl] = useState<string>('');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [existingReg, setExistingReg] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationModal, setConfirmationModal] = useState<{
    eventTitle: string;
    calendarUrl: string;
    emailMessage?: string;
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      eventsApi.get(id),
      announcementsApi.list(id),
      user ? registrationsApi.myRegistrations().catch(() => ({ registrations: [] })) : Promise.resolve({ registrations: [] }),
    ])
      .then(([evRes, annRes, regRes]) => {
        if (!active) return;
        setEvent(evRes.event);
        setCalendarUrl(evRes.calendarUrl);
        setAnnouncements(annRes.announcements);
        const found = regRes.registrations.find(
          (r) => r.eventId === id && r.status === 'confirmed'
        );
        setExistingReg(found || null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load event.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user]);

  const handleRegister = async () => {
    if (!event) return;
    if (!user) {
      navigate(`/login?redirect=/events/${event.id}`);
      return;
    }
    setRegistering(true);
    setError(null);
    try {
      const res = await registrationsApi.register(event.id);
      triggerHaptic('success');
      setEvent(res.event);
      setExistingReg(res.registration);
      setCalendarUrl(res.calendarUrl);
      setConfirmationModal({
        eventTitle: res.event.title,
        calendarUrl: res.calendarUrl,
        emailMessage: res.emailDelivery?.message,
      });
    } catch (err) {
      triggerHaptic('error');
      setError(err instanceof Error ? err.message : 'Registration could not be completed.');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
        <div className="h-80 animate-pulse rounded-2xl bg-[#151A2B]" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Event Not Found</h1>
        <p className="mt-2 text-sm text-[#A5ADC0]">{error || 'This event may have been removed.'}</p>
        <TactileButton className="mt-6" onClick={() => navigate('/events')}>
          Back to Explore Events
        </TactileButton>
      </div>
    );
  }

  const deadlinePassed = new Date(`${event.registrationDeadline}T23:59:59`).getTime() < Date.now();
  const isClosed =
    event.status === 'cancelled' ||
    event.status === 'completed' ||
    event.availableSeats <= 0 ||
    deadlinePassed;

  const fillPct =
    event.maxParticipants > 0
      ? Math.min(100, Math.round((event.registeredCount / event.maxParticipants) * 100))
      : 0;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm text-[#A5ADC0] hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Explore Events
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Main Content */}
        <div className="lg:col-span-8">
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#151A2B]">
            <EventPoster
              src={event.posterUrl}
              alt={event.title}
              category={event.category}
              className="h-full w-full"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B16]/90 via-[#080B16]/25 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#42C8F5]">
                <span>{event.category}</span>
                <span aria-hidden="true">·</span>
                <span className="text-white">{event.isFree ? 'Free Entry' : `$${event.price} Ticket`}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize text-[#A5ADC0]">{event.status}</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-4xl text-balance">
                {event.title}
              </h1>
            </div>
          </div>

          <section className="mt-8 rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
            <h2 className="font-display text-xl font-semibold text-white">About This Event</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#A5ADC0]">
              {event.description}
            </p>
          </section>

          {event.rules.length > 0 && (
            <section className="mt-6 rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
              <h2 className="font-display text-xl font-semibold text-white">
                Rules &amp; Requirements
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-[#A5ADC0]">
                {event.rules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono-num text-xs text-[#42C8F5] pt-0.5">
                      0{idx + 1}.
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {announcements.length > 0 && (
            <section className="mt-6 rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
              <h2 className="font-display text-xl font-semibold text-white">
                Event Updates &amp; Notices
              </h2>
              <div className="mt-4 divide-y divide-white/[0.08]">
                {announcements.map((a) => (
                  <div key={a.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="text-xs text-[#A5ADC0] tabular-nums">
                      {new Date(a.publishedAt).toLocaleDateString()}
                    </div>
                    <h3 className="mt-1 font-display text-sm font-semibold text-white">{a.title}</h3>
                    <p className="mt-1 text-sm text-[#A5ADC0]">{a.message}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
            <h2 className="font-display text-lg font-semibold text-white">Event Schedule &amp; Seats</h2>

            <dl className="mt-5 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#42C8F5]" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-[#A5ADC0]">Date</dt>
                  <dd className="font-medium text-white tabular-nums">
                    {new Date(`${event.date}T00:00:00`).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#42C8F5]" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-[#A5ADC0]">Time</dt>
                  <dd className="font-mono-num font-medium text-white">
                    {event.startTime} – {event.endTime}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#42C8F5]" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-[#A5ADC0]">Venue</dt>
                  <dd className="font-medium text-white">{event.venue}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#42C8F5]" aria-hidden="true" />
                <div className="w-full">
                  <dt className="text-xs text-[#A5ADC0]">Capacity</dt>
                  <dd className="mt-0.5 flex items-center justify-between font-mono-num text-white">
                    <span>{event.availableSeats} seats left</span>
                    <span className="text-xs text-[#A5ADC0]">
                      {event.registeredCount}/{event.maxParticipants}
                    </span>
                  </dd>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#080B16]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#815BFF] to-[#42C8F5]"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </dl>

            <div className="mt-5 border-t border-white/[0.08] pt-4 text-xs text-[#A5ADC0]">
              <div>Organizer: <span className="text-white">{event.organizer}</span></div>
              <div className="mt-1 tabular-nums">
                Registration Deadline: <span className="text-white">{event.registrationDeadline}</span>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200"
              >
                {error}
              </div>
            )}

            <div className="mt-6 space-y-3">
              {existingReg ? (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Seat Reserved
                  </div>
                  <p className="mt-1 text-xs text-[#A5ADC0]">
                    You are registered for this event. Manage or cancel from your dashboard.
                  </p>
                  <TactileButton
                    variant="outline"
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => navigate('/dashboard')}
                  >
                    Open Student Dashboard
                  </TactileButton>
                </div>
              ) : (
                <TactileButton
                  className="w-full"
                  size="lg"
                  disabled={registering || isClosed}
                  onClick={handleRegister}
                >
                  {registering
                    ? 'Reserving Seat...'
                    : isClosed
                    ? event.availableSeats <= 0
                      ? 'Event Capacity Full'
                      : 'Registration Closed'
                    : user
                    ? 'Register for Event'
                    : 'Sign In to Register'}
                </TactileButton>
              )}

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#101626] px-3 py-2 text-xs font-medium text-white hover:border-[#42C8F5]/60 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Google Cal
                </a>
                <a
                  href={`/api/events/${event.id}/ics`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#101626] px-3 py-2 text-xs font-medium text-white hover:border-[#42C8F5]/60 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download .ics
                </a>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Animated Registration Confirmation Modal */}
      <AnimatePresence>
        {confirmationModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reg-confirm-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md rounded-2xl border border-white/15 bg-[#151A2B] p-6"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 id="reg-confirm-title" className="mt-4 font-display text-xl font-bold text-white">
                Registration Confirmed
              </h2>
              <p className="mt-2 text-sm text-[#A5ADC0]">
                Your seat for <strong className="text-white">{confirmationModal.eventTitle}</strong>{' '}
                is locked in.
              </p>
              {confirmationModal.emailMessage && (
                <p className="mt-3 rounded-lg border border-white/[0.08] bg-[#101626] p-3 text-xs text-[#A5ADC0]">
                  {confirmationModal.emailMessage}
                </p>
              )}
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <a
                  href={confirmationModal.calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#101626] px-4 py-2.5 text-sm font-medium text-white hover:border-[#42C8F5]"
                >
                  Add to Google Calendar
                </a>
                <TactileButton
                  className="flex-1"
                  onClick={() => {
                    setConfirmationModal(null);
                    navigate('/dashboard');
                  }}
                >
                  View Dashboard
                </TactileButton>
              </div>
              <button
                type="button"
                onClick={() => setConfirmationModal(null)}
                className="mt-3 w-full py-1.5 text-xs text-[#A5ADC0] hover:text-white"
              >
                Stay on Event Page
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
