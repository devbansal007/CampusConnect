import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Calendar, Download, ExternalLink, Smartphone, Trash2, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { announcementsApi, authApi, registrationsApi } from '../services/api.ts';
import type { Announcement, Registration } from '../types/index.ts';
import { TactileButton } from '../components/ui/TactileButton.tsx';
import { isHapticsSupported, triggerHaptic } from '../utils/haptics.ts';

export function StudentDashboardPage() {
  const { user, loading: authLoading, hapticsEnabled, toggleHaptics, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [profileForm, setProfileForm] = useState({
    name: '',
    department: '',
    academicYear: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    try {
      const [regRes, annRes] = await Promise.all([
        registrationsApi.myRegistrations(),
        announcementsApi.list(),
      ]);
      setRegistrations(regRes.registrations);
      setAnnouncements(annRes.announcements);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=/dashboard');
      return;
    }
    if (user) {
      setProfileForm({
        name: user.name,
        department: user.department,
        academicYear: user.academicYear,
      });
      loadDashboard();
    }
  }, [authLoading, user, navigate, loadDashboard]);

  const handleCancelRegistration = async (regId: string, eventTitle: string) => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await registrationsApi.cancel(regId);
      triggerHaptic('medium');
      setStatusMessage(`Cancelled registration for ${eventTitle}.`);
      await loadDashboard();
    } catch (err) {
      triggerHaptic('error');
      setErrorMessage(err instanceof Error ? err.message : 'Unable to cancel registration.');
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await authApi.updateProfile({
        name: profileForm.name.trim(),
        department: profileForm.department.trim(),
        academicYear: profileForm.academicYear,
      });
      await refreshUser();
      triggerHaptic('success');
      setStatusMessage('Student profile updated.');
    } catch (err) {
      triggerHaptic('error');
      setErrorMessage(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
        <div className="h-64 animate-pulse rounded-xl bg-[#151A2B]" />
      </div>
    );
  }

  const confirmedRegs = registrations.filter((r) => r.status === 'confirmed');
  const upcomingRegs = confirmedRegs.filter((r) => r.event && r.event.status === 'upcoming');

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      {/* Welcome Header */}
      <div className="flex flex-col gap-4 border-b border-white/[0.09] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#42C8F5]">
            {user.rollNumber} · {user.department} · {user.academicYear}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">
            Welcome back, {user.name}
          </h1>
          <p className="mt-1 text-sm text-[#A5ADC0]">
            Manage your event passes, calendar sync, profile preferences, and campus bulletins.
          </p>
        </div>
        <TactileButton onClick={() => navigate('/events')}>Browse More Events</TactileButton>
      </div>

      {statusMessage && (
        <div className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-3.5 text-sm text-emerald-200">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div role="alert" className="mt-6 rounded-lg border border-rose-500/30 bg-rose-950/30 p-3.5 text-sm text-rose-200">
          {errorMessage}
        </div>
      )}

      {/* Metrics Summary */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-5">
          <div className="text-xs text-[#A5ADC0]">Active Registrations</div>
          <div className="mt-2 font-mono-num text-3xl font-bold text-white">
            {confirmedRegs.length}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-5">
          <div className="text-xs text-[#A5ADC0]">Upcoming Events</div>
          <div className="mt-2 font-mono-num text-3xl font-bold text-[#42C8F5]">
            {upcomingRegs.length}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-5">
          <div className="text-xs text-[#A5ADC0]">Campus Announcements</div>
          <div className="mt-2 font-mono-num text-3xl font-bold text-white">
            {announcements.length}
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Registered Events & History */}
        <div className="space-y-8 lg:col-span-8">
          <section className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-white">
                My Event Registrations
              </h2>
              <span className="font-mono-num text-xs text-[#A5ADC0]">
                {registrations.length} total record{registrations.length === 1 ? '' : 's'}
              </span>
            </div>

            {loadingData ? (
              <div className="mt-4 space-y-3">
                {[0, 1].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-lg bg-[#101626]" />
                ))}
              </div>
            ) : registrations.length === 0 ? (
              <div className="mt-6 rounded-lg border border-white/[0.08] bg-[#101626] p-8 text-center">
                <Calendar className="mx-auto h-7 w-7 text-[#42C8F5]" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-white">No event registrations yet</p>
                <p className="mt-1 text-xs text-[#A5ADC0]">
                  Explore upcoming hackathons, workshops, and showcases to reserve your seat.
                </p>
                <TactileButton size="sm" className="mt-4" onClick={() => navigate('/events')}>
                  Explore Events
                </TactileButton>
              </div>
            ) : (
              <div className="mt-5 divide-y divide-white/[0.08]">
                {registrations.map((reg) => (
                  <div
                    key={reg.id}
                    className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#A5ADC0]">
                        <span
                          className={
                            reg.status === 'confirmed'
                              ? 'font-medium text-emerald-400'
                              : 'font-medium text-rose-400'
                          }
                        >
                          {reg.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {reg.event ? `${reg.event.date} at ${reg.event.startTime}` : 'Event archived'}
                        </span>
                        {reg.event && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{reg.event.venue}</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-base font-semibold text-white">
                        {reg.event ? (
                          <Link
                            to={`/events/${reg.event.id}`}
                            className="hover:text-[#42C8F5] transition-colors"
                          >
                            {reg.event.title}
                          </Link>
                        ) : (
                          'Unavailable Event'
                        )}
                      </h3>
                    </div>

                    {reg.status === 'confirmed' && reg.event && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {reg.calendarUrl && (
                          <a
                            href={reg.calendarUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#101626] px-3 py-1.5 text-xs font-medium text-white hover:border-[#42C8F5]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            Google Calendar
                          </a>
                        )}
                        <a
                          href={`/api/events/${reg.event.id}/ics`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#101626] px-3 py-1.5 text-xs font-medium text-white hover:border-[#42C8F5]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          .ics
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCancelRegistration(reg.id, reg.event?.title || 'event')}
                          aria-label={`Cancel registration for ${reg.event.title}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Notification Center / Announcements */}
          <section className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#42C8F5]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-white">
                Announcements &amp; Notifications
              </h2>
            </div>

            <div className="mt-5 divide-y divide-white/[0.08]">
              {announcements.length === 0 ? (
                <p className="text-sm text-[#A5ADC0]">No announcements published yet.</p>
              ) : (
                announcements.map((ann) => (
                  <div key={ann.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2 text-xs text-[#A5ADC0]">
                      <span className="tabular-nums">
                        {new Date(ann.publishedAt).toLocaleDateString()}
                      </span>
                      {ann.eventTitle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#42C8F5]">{ann.eventTitle}</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-sm font-semibold text-white">
                      {ann.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#A5ADC0]">{ann.message}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right: Profile Settings & Haptics */}
        <aside className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
            <div className="flex items-center gap-2">
              <UserIcon className="h-5 w-5 text-[#815BFF]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-white">Student Profile</h2>
            </div>

            <form onSubmit={handleProfileSave} className="mt-5 space-y-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-[#A5ADC0]">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-dept" className="block text-xs font-medium text-[#A5ADC0]">
                  Department
                </label>
                <input
                  id="prof-dept"
                  type="text"
                  required
                  value={profileForm.department}
                  onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-year" className="block text-xs font-medium text-[#A5ADC0]">
                  Academic Year
                </label>
                <select
                  id="prof-year"
                  value={profileForm.academicYear}
                  onChange={(e) => setProfileForm({ ...profileForm, academicYear: e.target.value })}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3 py-2 text-sm text-white focus:border-[#815BFF] focus:outline-none"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="4th Year">4th Year</option>
                  <option value="Postgraduate">Postgraduate</option>
                  <option value="Faculty">Faculty</option>
                </select>
              </div>

              <TactileButton type="submit" size="sm" className="w-full" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </TactileButton>
            </form>
          </section>

          <section className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-[#42C8F5]" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-white">Haptic Feedback</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#A5ADC0]">
              Subtle tactile vibrations on button presses, seat confirmations, and alerts on
              supported mobile browsers.
            </p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm font-medium text-white">
                {hapticsEnabled ? 'Enabled' : 'Disabled'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={hapticsEnabled}
                aria-label="Toggle haptic feedback"
                onClick={() => toggleHaptics(!hapticsEnabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#42C8F5] ${
                  hapticsEnabled ? 'bg-[#815BFF]' : 'bg-white/20'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    hapticsEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="mt-3 text-[11px] text-[#A5ADC0]">
              {isHapticsSupported()
                ? 'Browser Vibration API detected on this device.'
                : 'Vibration API unavailable on this browser/OS (actions remain unaffected).'}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
