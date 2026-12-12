import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.09] bg-[#080B16] py-12">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="font-display text-lg font-bold text-white">CampusConnect</div>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[#A5ADC0]">
              Your Campus. Your Events. Your Experience. Centralized event discovery, capacity-safe
              student registration, and administrative coordination for university communities.
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white">Explore</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#A5ADC0]">
              <li>
                <Link to="/events" className="hover:text-white transition-colors">
                  All Campus Events
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-white transition-colors">
                  Event Categories
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white">Portals</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#A5ADC0]">
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Student Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Create Student Account
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/[0.08] pt-6 text-xs text-[#A5ADC0] sm:flex-row sm:items-center sm:justify-between">
          <span>CampusConnect University Events Platform · Discover. Connect. Participate. Experience.</span>
          <span>© {new Date().getFullYear()} CampusConnect</span>
        </div>
      </div>
    </footer>
  );
}
