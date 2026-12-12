import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import type { CampusEvent } from '../../types/index.ts';
import { Interactive3DCard } from './Interactive3DCard.tsx';
import { EventPoster } from './EventPoster.tsx';
import { triggerHaptic } from '../../utils/haptics.ts';

interface EventCardProps {
  event: CampusEvent;
}

export function EventCard({ event }: EventCardProps) {
  const isSoldOut = event.availableSeats <= 0;
  const statusLabel =
    event.status === 'cancelled'
      ? 'Cancelled'
      : event.status === 'completed'
      ? 'Completed'
      : isSoldOut
      ? 'Full'
      : `${event.availableSeats} seats left`;

  const formattedDate = new Date(`${event.date}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Interactive3DCard className="h-full">
      <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-white/[0.09] bg-[#151A2B] transition-colors duration-200 hover:border-[#815BFF]/50">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#101626]">
          <EventPoster
            src={event.posterUrl}
            alt={event.title}
            category={event.category}
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B16]/85 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs font-medium text-white">
            <span>{event.isFree ? 'Free Entry' : `$${event.price} Pass`}</span>
            <span className="font-mono-num text-[#42C8F5]">{statusLabel}</span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A5ADC0]">
            <span className="text-[#42C8F5] font-medium">{event.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formattedDate}</span>
          </div>

          <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-white line-clamp-2">
            {event.title}
          </h3>

          <div className="mt-3 flex items-center gap-1.5 text-xs text-[#A5ADC0]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A5ADC0]" aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </div>

          <div className="mt-1 text-xs text-[#A5ADC0] truncate">
            Hosted by {event.organizer}
          </div>

          <div className="mt-auto pt-4 flex items-center justify-between border-t border-white/[0.08]">
            <span className="font-mono-num text-xs text-[#A5ADC0]">
              {event.registeredCount}/{event.maxParticipants} joined
            </span>
            <Link
              to={`/events/${event.id}`}
              onClick={() => triggerHaptic('light')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-[#42C8F5] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#42C8F5] rounded"
            >
              View Details
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    </Interactive3DCard>
  );
}
