import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, Calendar, Compass, Layers, ShieldCheck } from 'lucide-react';
import { announcementsApi, eventsApi } from '../services/api.ts';
import { EVENT_CATEGORIES, type Announcement, type CampusEvent } from '../types/index.ts';
import { EventCard } from '../components/ui/EventCard.tsx';
import { TactileButton } from '../components/ui/TactileButton.tsx';

const HeroCampusScene = lazy(() =>
  import('../components/three/HeroCampusScene.tsx').then((m) => ({ default: m.HeroCampusScene }))
);

export function HomePage() {
  const navigate = useNavigate();
  const [featuredEvents, setFeaturedEvents] = useState<CampusEvent[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<CampusEvent[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [totalEventsCount, setTotalEventsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [featuredRes, upcomingRes, annRes] = await Promise.all([
          eventsApi.list({ featured: 'true', limit: 3 }),
          eventsApi.list({ limit: 6, sort: 'date' }),
          announcementsApi.list(),
        ]);
        if (!active) return;
        setFeaturedEvents(featuredRes.events);
        setUpcomingEvents(upcomingRes.events);
        setTotalEventsCount(upcomingRes.total);
        setAnnouncements(annRes.announcements.slice(0, 3));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.09] bg-[#080B16] py-12 lg:py-20">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-stretch gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-[#42C8F5]">
              Discover · Connect · Participate · Experience
            </p>
            <h1 className="mt-4 font-display text-4xl font-bold leading-[1.1] tracking-tight text-white text-balance sm:text-5xl">
              Your Campus. Your Events. Your Experience.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A5ADC0]">
              Discover what&apos;s happening on your campus. Find your community, explore new
              opportunities, and make every college moment count.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <TactileButton size="lg" onClick={() => navigate('/events')}>
                Explore Events
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </TactileButton>
              <TactileButton variant="outline" size="lg" onClick={() => navigate('/about')}>
                Discover CampusConnect
              </TactileButton>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/[0.09] pt-6">
              <div>
                <div className="font-mono-num text-2xl font-bold text-white">
                  {loading ? '—' : totalEventsCount}
                </div>
                <div className="mt-1 text-xs text-[#A5ADC0]">Active Campus Events</div>
              </div>
              <div>
                <div className="font-mono-num text-2xl font-bold text-white">
                  {EVENT_CATEGORIES.length}
                </div>
                <div className="mt-1 text-xs text-[#A5ADC0]">Campus Disciplines</div>
              </div>
              <div>
                <div className="font-mono-num text-2xl font-bold text-white">
                  {loading ? '—' : announcements.length}
                </div>
                <div className="mt-1 text-xs text-[#A5ADC0]">Live Bulletins</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-[380px] w-full overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101626] lg:h-[480px]">
              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center text-sm text-[#A5ADC0]">
                    Loading 3D Campus Showcase...
                  </div>
                }
              >
                <HeroCampusScene />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="py-16 border-b border-white/[0.09] bg-[#101626]/40">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Featured Campus Events
              </h2>
              <p className="mt-1 text-sm text-[#A5ADC0]">
                Flagship hackathons, technical showcases, and cultural evenings across campus.
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#42C8F5] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              View All Events
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-96 animate-pulse rounded-xl border border-white/[0.08] bg-[#151A2B]"
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {featuredEvents.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Event Categories */}
      <section className="py-16 border-b border-white/[0.09] bg-[#080B16]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Explore by Category
              </h2>
              <p className="mt-1 text-sm text-[#A5ADC0]">
                Browse activities tailored to your academic, creative, and athletic interests.
              </p>
            </div>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#42C8F5] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Category Directory
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {EVENT_CATEGORIES.map((category, idx) => {
              const count = upcomingEvents.filter((e) => e.category === category).length;
              return (
                <Link
                  key={category}
                  to={`/events?category=${encodeURIComponent(category)}`}
                  className="group flex flex-col justify-between rounded-xl border border-white/[0.09] bg-[#151A2B] p-5 transition-colors hover:border-[#815BFF]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#42C8F5]"
                >
                  <div className="flex items-center justify-between text-xs text-[#A5ADC0]">
                    <span className="font-mono-num">0{idx + 1}</span>
                    <ArrowRight
                      className="h-4 w-4 text-[#A5ADC0] transition-transform group-hover:translate-x-1 group-hover:text-[#42C8F5]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-5">
                    <h3 className="font-display text-base font-semibold text-white">{category}</h3>
                    <p className="mt-1 text-xs text-[#A5ADC0] tabular-nums">
                      {count > 0 ? `${count} active listing${count > 1 ? 's' : ''}` : 'View schedule'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Upcoming Events + Recently Announced */}
      <section className="py-16 border-b border-white/[0.09] bg-[#101626]/30">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="flex items-end justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Upcoming Schedule</h2>
                  <p className="mt-1 text-sm text-[#A5ADC0]">
                    Sorted chronologically with real-time seat availability.
                  </p>
                </div>
                <Link
                  to="/events"
                  className="text-sm font-medium text-[#42C8F5] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Explore More
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                {upcomingEvents.slice(0, 4).map((ev) => (
                  <EventCard key={ev.id} event={ev} />
                ))}
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-[#42C8F5]" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-white">Recent Announcements</h2>
              </div>
              <p className="mt-1 text-sm text-[#A5ADC0]">
                Official notices from organizers and Student Affairs.
              </p>

              <div className="mt-6 divide-y divide-white/[0.08] rounded-xl border border-white/[0.09] bg-[#151A2B]">
                {announcements.length === 0 ? (
                  <div className="p-6 text-sm text-[#A5ADC0]">No recent announcements.</div>
                ) : (
                  announcements.map((ann) => (
                    <div key={ann.id} className="p-5">
                      <div className="flex items-center gap-2 text-xs text-[#A5ADC0]">
                        <span className="tabular-nums">
                          {new Date(ann.publishedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        {ann.eventTitle && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate text-[#42C8F5]">{ann.eventTitle}</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-sm font-semibold text-white">
                        {ann.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#A5ADC0]">
                        {ann.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-[#080B16]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Built for Every Stage of Campus Life
            </h2>
            <p className="mt-2 text-sm text-[#A5ADC0]">
              From discovering niche technical workshops to coordinating campus-wide festivals.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
              <Compass className="h-6 w-6 text-[#815BFF]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                01. Discover Events
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A5ADC0]">
                Filter upcoming campus programs by category, date window, pricing, and live seat
                counts without digging through scattered group chats.
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
              <Calendar className="h-6 w-6 text-[#42C8F5]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                02. Reserve &amp; Sync
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A5ADC0]">
                Claim seats with atomic capacity protection, receive email confirmations, and add
                schedules directly to Google Calendar or .ics calendars.
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
              <Layers className="h-6 w-6 text-[#815BFF]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                03. Manage at Scale
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A5ADC0]">
                Organizers and administrators publish posters, track real-time attendance analytics,
                and broadcast updates from a role-protected console.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-white/[0.09] bg-[#101626] p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 shrink-0 text-[#42C8F5]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Ready to join upcoming campus activities?
                </h3>
                <p className="text-sm text-[#A5ADC0]">
                  Create your student profile in seconds or explore the full event schedule.
                </p>
              </div>
            </div>
            <TactileButton onClick={() => navigate('/register')}>Create Student Account</TactileButton>
          </div>
        </div>
      </section>
    </div>
  );
}
