import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { authApi } from '../services/api.ts';
import { TactileButton } from '../components/ui/TactileButton.tsx';
import { triggerHaptic } from '../utils/haptics.ts';

function isSafeRedirect(path: string | null): string | null {
  if (!path) return null;
  if (path.startsWith('/') && !path.startsWith('//')) return path;
  return null;
}

export function LoginPage() {
  const { login, adminClaimed } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = isSafeRedirect(searchParams.get('redirect'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      triggerHaptic('error');
      setError('Enter both your college email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const signedInUser = await login(email.trim(), password);
      if (redirectTarget) {
        navigate(redirectTarget);
      } else {
        navigate(signedInUser.role === 'admin' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      triggerHaptic('error');
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-white/[0.09] bg-[#151A2B] p-7">
        <h1 className="font-display text-2xl font-bold text-white">Sign in to CampusConnect</h1>
        <p className="mt-1.5 text-sm text-[#A5ADC0]">
          Access your registered events, tickets, and campus updates.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#A5ADC0]">
              College Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@campusconnect.edu"
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white placeholder-[#A5ADC0]/60 focus:border-[#815BFF] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-xs font-medium text-[#A5ADC0]">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs text-[#42C8F5] hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white placeholder-[#A5ADC0]/60 focus:border-[#815BFF] focus:outline-none"
            />
          </div>

          <TactileButton type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Signing In...' : 'Sign In'}
          </TactileButton>
        </form>

        <div className="mt-5 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              setEmail('aarav.sharma@campusconnect.edu');
              setPassword('Student@123');
            }}
            className="w-full rounded-lg border border-white/10 bg-[#101626] py-2 text-xs font-medium text-[#A5ADC0] hover:text-white transition-colors"
          >
            Fill Demo Student Credentials
          </button>
        </div>

        {!adminClaimed && (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-[#815BFF]/40 bg-[#815BFF]/10 px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 text-white">
              <ShieldCheck className="h-4 w-4 text-[#42C8F5]" aria-hidden="true" />
              First-run Admin setup open
            </span>
            <Link to="/admin" className="font-medium text-[#42C8F5] hover:underline">
              Claim Admin
            </Link>
          </div>
        )}

        <p className="mt-5 text-center text-xs text-[#A5ADC0]">
          New to CampusConnect?{' '}
          <Link to="/register" className="font-medium text-white hover:text-[#42C8F5]">
            Create a student account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    rollNumber: '',
    department: 'Computer Science',
    academicYear: '2nd Year',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      errs.email = 'Valid college email is required.';
    }
    if (form.rollNumber.trim().length < 3) errs.rollNumber = 'Roll number is required.';
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters.';
    if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      triggerHaptic('error');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        rollNumber: form.rollNumber.trim(),
        department: form.department,
        academicYear: form.academicYear,
        password: form.password,
      });
      navigate('/dashboard');
    } catch (err: any) {
      triggerHaptic('error');
      if (err?.errors) setFieldErrors(err.errors);
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-lg items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-white/[0.09] bg-[#151A2B] p-7">
        <h1 className="font-display text-2xl font-bold text-white">Create Student Account</h1>
        <p className="mt-1.5 text-sm text-[#A5ADC0]">
          Join CampusConnect to register for workshops, hackathons, and campus festivals.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#A5ADC0]">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Priya Nair"
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
            />
            {fieldErrors.name && <p className="mt-1 text-xs text-rose-400">{fieldErrors.name}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-[#A5ADC0]">
                College Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="priya@college.edu"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-roll" className="block text-xs font-medium text-[#A5ADC0]">
                Roll Number
              </label>
              <input
                id="reg-roll"
                type="text"
                required
                value={form.rollNumber}
                onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                placeholder="CS2026104"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
              {fieldErrors.rollNumber && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.rollNumber}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-dept" className="block text-xs font-medium text-[#A5ADC0]">
                Department
              </label>
              <select
                id="reg-dept"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              >
                <option value="Computer Science">Computer Science</option>
                <option value="Electronics & Robotics">Electronics &amp; Robotics</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Design & Architecture">Design &amp; Architecture</option>
                <option value="Business & Management">Business &amp; Management</option>
                <option value="Liberal Arts & Media">Liberal Arts &amp; Media</option>
              </select>
            </div>

            <div>
              <label htmlFor="reg-year" className="block text-xs font-medium text-[#A5ADC0]">
                Academic Year
              </label>
              <select
                id="reg-year"
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Postgraduate">Postgraduate</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-[#A5ADC0]">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 8 characters"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#A5ADC0]">
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type="password"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Repeat password"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
              />
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          <TactileButton type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Create Student Account'}
          </TactileButton>
        </form>

        <p className="mt-5 text-center text-xs text-[#A5ADC0]">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-white hover:text-[#42C8F5]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setResultMsg(null);
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      triggerHaptic('success');
      setResultMsg(res.data?.emailDelivery?.message || res.message);
    } catch (err) {
      triggerHaptic('error');
      setError(err instanceof Error ? err.message : 'Unable to process request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-white/[0.09] bg-[#151A2B] p-7">
        <h1 className="font-display text-2xl font-bold text-white">Forgot Password</h1>
        <p className="mt-1.5 text-sm text-[#A5ADC0]">
          Enter your registered college email to receive a password reset link via Resend.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
        {resultMsg && (
          <div className="mt-4 rounded-lg border border-[#42C8F5]/40 bg-[#101626] p-3 text-xs text-[#A5ADC0]">
            {resultMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-[#A5ADC0]">
              College Email
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@campusconnect.edu"
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
            />
          </div>
          <TactileButton type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Sending...' : 'Send Reset Instructions'}
          </TactileButton>
        </form>

        <p className="mt-5 text-center text-xs text-[#A5ADC0]">
          <Link to="/login" className="hover:text-white">
            Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(() => searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await authApi.resetPassword({ token: token.trim(), password });
      triggerHaptic('success');
      setMessage(res.message);
      window.setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      triggerHaptic('error');
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-white/[0.09] bg-[#151A2B] p-7">
        <h1 className="font-display text-2xl font-bold text-white">Set New Password</h1>
        <p className="mt-1.5 text-sm text-[#A5ADC0]">
          Enter your password reset token and choose a new password.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-3 text-xs text-emerald-200">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reset-token" className="block text-xs font-medium text-[#A5ADC0]">
              Reset Token
            </label>
            <input
              id="reset-token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="reset-password" className="block text-xs font-medium text-[#A5ADC0]">
              New Password
            </label>
            <input
              id="reset-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#101626] px-3.5 py-2.5 text-sm text-white focus:border-[#815BFF] focus:outline-none"
            />
          </div>
          <TactileButton type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Updating...' : 'Update Password'}
          </TactileButton>
        </form>
      </div>
    </div>
  );
}
