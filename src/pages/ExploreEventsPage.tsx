import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { eventsApi } from '../services/api.ts';
import { EVENT_CATEGORIES, type CampusEvent } from '../types/index.ts';
import { EventCard } from '../components/ui/EventCard.tsx';
import { TactileButton } from '../components/ui/TactileButton.tsx';
import { triggerHaptic } from '../utils/haptics.ts';

export function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || 'All');
  const [availability, setAvailability] = useState(() => searchParams.get('availability') || 'all');
  const [pricing, setPricing] = useState(() => searchParams.get('pricing') || 'all');
  const [dateFilter, setDateFilter] = useState(() => searchParams.get('dateFilter') || 'all');
  const [sort, setSort] = useState(() => searchParams.get('sort') || 'date');
  const [page, setPage] = useState(() => Number(searchParams.get('page') || 1));

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventsApi.list({
        search: search.trim() || undefined,
        category: category !== 'All' ? category : undefined,
        availability: availability !== 'all' ? availability : undefined,
        pricing: pricing !== 'all' ? pricing : undefined,
        dateFilter: dateFilter !== 'all' ? dateFilter : undefined,
        sort,
        page,
        limit: 6,
      });
      setEvents(data.events);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load campus events.');
    } finally {
      setLoading(false);
    }
  }, [search, category, availability, pricing, dateFilter, sort, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadEvents();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadEvents]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('search', search.trim());
    if (category !== 'All') next.set('category', category);
    if (availability !== 'all') next.set('availability', availability);
    if (pricing !== 'all') next.set('pricing', pricing);
    if (dateFilter !== 'all') next.set('dateFilter', dateFilter);
    if (sort !== 'date') next.set('sort', sort);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [search, category, availability, pricing, dateFilter, sort, page, setSearchParams]);

  const resetFilters = () => {
    triggerHaptic('light');
    setSearch('');
    setCategory('All');
    setAvailability('all');
    setPricing('all');
    setDateFilter('all');
    setSort('date');
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-3 border-b border-white/[0.09] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Explore Campus Events
          </h1>
          <p className="mt-2 text-sm text-[#A5ADC0]">
            Search workshops, hackathons, cultural showcases, and competitions across campus.
          </p>
        </div>
        <div className="font-mono-num text-sm text-[#A5ADC0]">
          {loading ? 'Loading...' : `${total} event${total === 1 ? '' : 's'} found`}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Event category filters">
        {['All', ...EVENT_CATEGORIES].map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                triggerHaptic('light');
                setCategory(cat);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#42C8F5] ${
                active
                  ? 'bg-[#815BFF] text-white'
                  : 'border border-white/[0.09] bg-[#151A2B] text-[#A5ADC0] hover:text-white'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Search & Select Filters */}
      <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-white/[0.09] bg-[#101626] p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <label htmlFor="event-search" className="sr-only">
            Search events
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A5ADC0]"
            aria-hidden="true"
          />
          <input
            id="event-search"
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, venue, or club..."
            className="w-full rounded-lg border border-white/10 bg-[#151A2B] py-2.5 pl-9 pr-3 text-sm text-white placeholder-[#A5ADC0]/70 focus:border-[#815BFF] focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="filter-date" className="sr-only">
            Filter by date window
          </label>
          <select
            id="filter-date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-white/10 bg-[#151A2B] px-3 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
          >
            <option value="all">Any Date</option>
            <option value="week">Next 7 Days</option>
            <option value="month">Next 30 Days</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="filter-availability" className="sr-only">
            Filter by availability
          </label>
          <select
            id="filter-availability"
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-white/10 bg-[#151A2B] px-3 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
          >
            <option value="all">All Availability</option>
            <option value="open">Open Seats Only</option>
            <option value="full">Full Capacity</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="filter-pricing" className="sr-only">
            Filter by pricing
          </label>
          <select
            id="filter-pricing"
            value={pricing}
            onChange={(e) => {
              setPricing(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-white/10 bg-[#151A2B] px-3 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
          >
            <option value="all">Free &amp; Paid</option>
            <option value="free">Free Entry</option>
            <option value="paid">Paid Pass</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="sort-events" className="sr-only">
            Sort events
          </label>
          <select
            id="sort-events"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-white/10 bg-[#151A2B] px-3 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
          >
            <option value="date">Upcoming Date</option>
            <option value="popular">Most Popular</option>
            <option value="seats">Most Seats Left</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {error && (
        <div className="mt-8 rounded-xl border border-rose-500/30 bg-rose-950/30 p-6 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-96 animate-pulse rounded-xl border border-white/[0.08] bg-[#151A2B]"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-xl border border-white/[0.09] bg-[#151A2B] p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-white">No matching events found</h2>
          <p className="mt-2 max-w-md text-sm text-[#A5ADC0]">
            Try clearing your search query or switching to another campus category.
          </p>
          <TactileButton variant="outline" className="mt-6" onClick={resetFilters}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Filters
          </TactileButton>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-4">
              <TactileButton
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </TactileButton>
              <span className="font-mono-num text-sm text-[#A5ADC0]">
                Page {page} of {totalPages}
              </span>
              <TactileButton
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </TactileButton>
            </div>
          )}
        </>
      )}
    </div>
  );
}
