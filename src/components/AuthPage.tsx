import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Moon,
  Sun,
} from 'lucide-react';
import {
  AuthUser,
  DISTRICT_LIST,
  KarachiDistrict,
  ThemeMode,
  UserRole,
} from '../types';
import { HERO_IMAGE } from '../data/seedData';
import { loginAccount, registerAccount } from '../utils/auth';
import { signInWithGoogle } from '../lib/firebase';
import { ensureUserProfile } from '../lib/firestoreService';
import { ReportImage } from './ReportImage';
import { SaafKarachiLogo } from './SaafKarachiLogo';

interface AuthPageProps {
  initialMode?: 'login' | 'signup';
  theme: ThemeMode;
  onToggleTheme: () => void;
  onAuthenticated: (
    user: AuthUser,
    isNewAccount: boolean,
    isFirebaseSession?: boolean
  ) => void;
}

export function AuthPage({
  initialMode = 'login',
  theme,
  onToggleTheme,
  onAuthenticated,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [district, setDistrict] = useState<KarachiDistrict>(KarachiDistrict.South);
  const [role, setRole] = useState<UserRole>('citizen');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const fbUser = await signInWithGoogle();
      const profile = await ensureUserProfile({
        uid: fbUser.uid,
        displayName: fbUser.displayName || 'Karachi Resident',
        email: fbUser.email || '',
        emailVerified: fbUser.emailVerified,
        defaultDistrict: district,
      });
      onAuthenticated(profile, false, true);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('popup-closed-by-user')) {
        setError('Google sign-in popup was closed before completing.');
      } else if (message.includes('popup-blocked')) {
        setError('Popup was blocked by your browser. Allow popups and try again.');
      } else {
        setError('Could not complete Google sign-in. You can also continue with a local account below.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const switchMode = (nextMode: 'login' | 'signup') => {
    setMode(nextMode);
    setError(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setSubmitting(false);
          return;
        }
        const result = await registerAccount({
          name,
          email,
          password,
          district,
          role,
          remember,
        });
        if (result.error) {
          setError(result.error);
        } else if (result.user) {
          onAuthenticated(result.user, true);
        }
      } else {
        const result = await loginAccount({
          email,
          password,
          remember,
        });
        if (result.error) {
          setError(result.error);
        } else if (result.user) {
          onAuthenticated(result.user, false);
        }
      }
    } catch {
      setError('Unable to complete authentication in this browser. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink grid grid-cols-1 lg:grid-cols-12">
      {/* Left Photographic Editorial Panel */}
      <div className="relative lg:col-span-6 hidden lg:flex flex-col justify-between p-10 xl:p-14 overflow-hidden bg-[#0B1417]">
        <div className="absolute inset-0">
          <ReportImage
            src={HERO_IMAGE}
            alt="Sunlit heritage street corridor in Karachi"
            category="Saaf Karachi"
            className="h-full w-full opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081012]/95 via-[#081012]/60 to-[#081012]/45" />
        </div>

        <div className="relative z-10 inline-flex items-center gap-3">
          <SaafKarachiLogo size={38} />
          <span className="font-display text-xl font-bold tracking-tight text-white">
            Saaf Karachi
          </span>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-medium text-[#FDBA74] tracking-wide">
            Citizen Sanitation Portal
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white leading-[1.12] balance-text">
            One account to report, verify, and track every Karachi street.
          </h1>
          <p className="mt-4 text-sm text-[#D1DFE2] leading-relaxed">
            Sign in or create a resident account to submit photographed sanitation
            reports, upvote urgent neighborhood hazards, inspect district maps,
            and join weekend cleanup drives.
          </p>

          <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-3 gap-6 text-xs">
            <div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                7
              </div>
              <div className="mt-0.5 text-[#BDD0D4]">Karachi districts</div>
            </div>
            <div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                100%
              </div>
              <div className="mt-0.5 text-[#BDD0D4]">Public tracking</div>
            </div>
            <div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                24/7
              </div>
              <div className="mt-0.5 text-[#BDD0D4]">Resident reporting</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:col-span-6 flex flex-col min-h-screen">
        {/* Minimal top bar for theme toggle & mobile brand */}
        <div className="flex items-center justify-between px-6 sm:px-10 py-5">
          <span className="lg:hidden inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-ink">
            <SaafKarachiLogo size={28} />
            Saaf Karachi
          </span>
          <span className="hidden lg:block text-xs text-ink-subtle">
            Resident Portal Access
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-ink-muted hover:text-ink bg-surface border border-border-hairline rounded-md cursor-pointer transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                Sandstone Light
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                Obsidian Dark
              </>
            )}
          </button>
        </div>

        {/* Form Container */}
        <div className="flex-1 flex items-center justify-center px-6 sm:px-10 py-8">
          <div className="w-full max-w-[420px]">
            {/* Explicit Login / Signup Page Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1 p-1 bg-surface-muted border border-border-hairline rounded-lg mb-8"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Sign Up
              </button>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              {mode === 'login'
                ? 'Enter your email and password to access Saaf Karachi.'
                : 'Register as a Karachi resident to submit and track neighborhood reports.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 p-3.5 text-sm rounded-md border border-[#DC2626]/40 bg-[#DC2626]/10 text-[#B91C1C] dark:text-[#FCA5A5]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-6">
              <button
                type="button"
                disabled={googleLoading || submitting}
                onClick={handleGoogleSignIn}
                className="w-full h-11 px-4 text-sm font-semibold text-ink bg-surface hover:bg-surface-muted border border-border-hairline rounded-md inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {googleLoading
                  ? 'Connecting to Google…'
                  : 'Continue with Google (Cloud Sync)'}
              </button>

              <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-ink-subtle">
                <div className="h-px flex-1 bg-border-hairline" />
                <span>or local preview account</span>
                <div className="h-px flex-1 bg-border-hairline" />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-medium text-ink mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Ayesha Khan"
                      className="w-full h-11 px-3.5 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="auth-district"
                        className="block text-xs font-medium text-ink mb-1.5"
                      >
                        Home District
                      </label>
                      <select
                        id="auth-district"
                        value={district}
                        onChange={(e) =>
                          setDistrict(e.target.value as KarachiDistrict)
                        }
                        className="w-full h-11 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                      >
                        {DISTRICT_LIST.map((d) => (
                          <option key={d} value={d}>
                            {d} District
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="auth-role"
                        className="block text-xs font-medium text-ink mb-1.5"
                      >
                        Portal Role
                      </label>
                      <select
                        id="auth-role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full h-11 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                      >
                        <option value="citizen">Citizen</option>
                        <option value="employee">Cleaning Staff / Field Crew</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-ink mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="resident@example.com"
                  className="w-full h-11 px-3.5 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-ink mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={
                      mode === 'login' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'signup'
                        ? 'At least 6 characters'
                        : 'Enter your password'
                    }
                    className="w-full h-11 pl-3.5 pr-11 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-ink-subtle hover:text-ink cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-confirm"
                    className="block text-xs font-medium text-ink mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full h-11 pl-3.5 pr-11 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword ? 'Hide password' : 'Show password'
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-ink-subtle hover:text-ink cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-ink-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-4 h-4 rounded border-border-hairline accent-[#C2410C] dark:accent-[#F97316]"
                  />
                  Keep me signed in on this device
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full h-11 px-4 text-sm font-semibold text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? mode === 'login'
                    ? 'Signing in…'
                    : 'Creating account…'
                  : mode === 'login'
                  ? 'Log In to Saaf Karachi'
                  : 'Create Account'}
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <div className="mt-6 text-center text-sm text-ink-muted">
              {mode === 'login' ? (
                <>
                  New to Saaf Karachi?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-semibold text-civic hover:underline cursor-pointer"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-civic hover:underline cursor-pointer"
                  >
                    Log in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-10 py-5 border-t border-border-hairline text-xs text-ink-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>Accounts are stored locally in this browser.</span>
          <span>Passwords are salted and hashed with SHA-256.</span>
        </div>
      </div>
    </div>
  );
}
