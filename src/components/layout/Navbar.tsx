import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { triggerHaptic } from '../../utils/haptics.ts';
import { TactileButton } from '../ui/TactileButton.tsx';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
      isActive
        ? 'text-white border-[#815BFF]'
        : 'text-[#A5ADC0] border-transparent hover:text-white hover:border-white/30'
    }`;

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/[0.09] bg-[#080B16]/95">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          onClick={() => {
            triggerHaptic('light');
            setMobileOpen(false);
          }}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#42C8F5] rounded"
        >
          CampusConnect
        </Link>

        {/* Zone 2: 4-5 concise single-line navigation links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            Explore Events
          </NavLink>
          <NavLink to="/categories" className={navLinkClass}>
            Categories
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
          {!user ? (
            <NavLink to="/login" className={navLinkClass}>
              Login
            </NavLink>
          ) : (
            <NavLink
              to={user.role === 'admin' ? '/admin' : '/dashboard'}
              className={navLinkClass}
            >
              {user.role === 'admin' ? 'Admin' : 'Dashboard'}
            </NavLink>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {!user ? (
            <TactileButton
              size="sm"
              onClick={() => navigate('/register')}
            >
              Get Started
            </TactileButton>
          ) : (
            <TactileButton
              variant="outline"
              size="sm"
              onClick={handleLogout}
            >
              Sign Out
            </TactileButton>
          )}
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => {
            triggerHaptic('light');
            setMobileOpen((v) => !v);
          }}
          className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#101626] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#42C8F5]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-b border-white/[0.09] bg-[#101626] px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-sm font-medium text-white"
            >
              Home
            </Link>
            <Link
              to="/events"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-sm font-medium text-[#A5ADC0] hover:text-white"
            >
              Explore Events
            </Link>
            <Link
              to="/categories"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-sm font-medium text-[#A5ADC0] hover:text-white"
            >
              Categories
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-sm font-medium text-[#A5ADC0] hover:text-white"
            >
              About
            </Link>
            {!user ? (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="py-2 text-sm font-medium text-[#A5ADC0] hover:text-white"
                >
                  Login
                </Link>
                <TactileButton
                  className="w-full mt-2"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/register');
                  }}
                >
                  Get Started
                </TactileButton>
              </>
            ) : (
              <>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 text-sm font-medium text-[#42C8F5]"
                >
                  {user.role === 'admin' ? 'Admin Console' : 'Student Dashboard'}
                </Link>
                <TactileButton variant="outline" className="w-full mt-2" onClick={handleLogout}>
                  Sign Out
                </TactileButton>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
