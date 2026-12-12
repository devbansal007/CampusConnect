import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { eventsApi } from '../services/api.ts';
import { EVENT_CATEGORIES, type CampusEvent } from '../types/index.ts';

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  Technical: 'Engineering showcases, robotics trials, and hardware demonstrations.',
  Hackathons: 'Overnight product sprints, buildathons, and team coding marathons.',
  Cultural: 'Amphitheater galas, performing arts, and student heritage festivals.',
  Sports: 'Inter-collegiate athletics, indoor tournaments, and esports arena finals.',
  Workshops: 'Hands-on skill labs covering graphics, systems, and design craft.',
  Seminars: 'Faculty colloquia, guest keynotes, and academic research symposia.',
  Entrepreneurship: 'Founder pitch nights, venture clinics, and startup demo days.',
  'Music and Entertainment': 'Acoustic nights, live ensembles, and campus stage concerts.',
};

export function CategoriesPage() {
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    eventsApi
      .list({ limit: 50 })
      .then((res) => setEvents(res.events))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
      <div className="max-w-2xl border-b border-white/[0.09] pb-8">
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          Campus Event Categories
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#A5ADC0]">
          Explore all eight official activity tracks hosted by university clubs, academic
          departments, and student organizations.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {EVENT_CATEGORIES.map((category, idx) => {
          const matching = events.filter((e) => e.category === category);
          const totalSeats = matching.reduce((acc, e) => acc + e.availableSeats, 0);
          return (
            <Link
              key={category}
              to={`/events?category=${encodeURIComponent(category)}`}
              className="group flex flex-col justify-between rounded-xl border border-white/[0.09] bg-[#151A2B] p-6 transition-colors hover:border-[#815BFF]/60"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#A5ADC0]">
                  <span className="font-mono-num text-[#42C8F5]">0{idx + 1}</span>
                  <span className="font-mono-num">
                    {loading
                      ? '—'
                      : `${matching.length} event${matching.length === 1 ? '' : 's'} · ${totalSeats} seats open`}
                  </span>
                </div>
                <h2 className="mt-3 font-display text-xl font-semibold text-white">{category}</h2>
                <p className="mt-2 text-sm text-[#A5ADC0]">
                  {CATEGORY_DESCRIPTIONS[category] || 'Explore campus sessions in this track.'}
                </p>
              </div>
              <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-white group-hover:text-[#42C8F5]">
                Browse {category}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
