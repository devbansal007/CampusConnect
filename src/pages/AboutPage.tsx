import { Link } from 'react-router-dom';
import { Calendar, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import { TactileButton } from '../components/ui/TactileButton.tsx';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6">
      <div className="max-w-3xl border-b border-white/[0.09] pb-8">
        <p className="text-sm font-medium text-[#42C8F5]">About CampusConnect</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl text-balance">
          A Unified Event Infrastructure for Modern Universities
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#A5ADC0]">
          CampusConnect replaces fragmented spreadsheets and social feed links with one reliable
          digital hub where students discover activities, reserve seats safely, and stay aligned with
          campus schedules.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
          <ShieldCheck className="h-6 w-6 text-[#815BFF]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-semibold text-white">
            Atomic Seat &amp; Role Protection
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#A5ADC0]">
            Every registration validates deadlines, duplicate entries, and real-time capacity
            atomically on the server so popular hackathons and workshops never overbook.
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
          <Calendar className="h-6 w-6 text-[#42C8F5]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-semibold text-white">
            Instant Calendar Synchronization
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#A5ADC0]">
            Add any registered event directly to Google Calendar or download standard .ics files
            with venue details, start times, and organizer notes included.
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
          <Mail className="h-6 w-6 text-[#815BFF]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-semibold text-white">
            Transactional Notifications &amp; Bulletins
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#A5ADC0]">
            Students receive in-portal announcements and Resend transactional emails for seat
            confirmations, schedule updates, and password recovery.
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.09] bg-[#151A2B] p-6">
          <Smartphone className="h-6 w-6 text-[#42C8F5]" aria-hidden="true" />
          <h2 className="mt-4 font-display text-lg font-semibold text-white">
            Adaptive 3D &amp; Tactile Feedback
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#A5ADC0]">
            Hardware-aware Three.js visuals and optional Vibration API haptics enhance desktop and
            mobile interactions while respecting reduced-motion preferences.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Link to="/events">
          <TactileButton>Explore Events</TactileButton>
        </Link>
        <Link to="/register">
          <TactileButton variant="outline">Create Student Account</TactileButton>
        </Link>
      </div>
    </div>
  );
}
