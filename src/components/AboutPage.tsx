import { FormEvent, useState } from 'react';
import { ArrowRight, CheckCircle2, Copy, Mail, MapPin, Phone } from 'lucide-react';
import {
  ActiveView,
  AuthUser,
  DISTRICT_LIST,
  KarachiDistrict,
} from '../types';
import {
  DISTRICT_META,
  IMG_COASTAL,
  IMG_PARK,
} from '../data/seedData';
import { ReportImage } from './ReportImage';

interface AboutPageProps {
  currentUser: AuthUser;
  totalReports: number;
  resolvedReports: number;
  drivesCount: number;
  onNavigate: (view: ActiveView) => void;
  onOpenReportModal: () => void;
  onNotify: (message: string) => void;
  onFeedbackAdded?: () => void;
  onSubmitFeedback?: (subject: string, message: string) => void;
}

export function AboutPage({
  currentUser,
  totalReports,
  resolvedReports,
  drivesCount,
  onNavigate,
  onOpenReportModal,
  onNotify,
  onFeedbackAdded,
  onSubmitFeedback,
}: AboutPageProps) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleFeedbackSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    if (onSubmitFeedback) {
      onSubmitFeedback(subject.trim(), message.trim());
    } else {
      try {
        const existing = JSON.parse(
          localStorage.getItem('saaf_karachi_feedback_v1') || '[]'
        );
        existing.unshift({
          id: `fb-${Date.now()}`,
          from: currentUser.email,
          name: currentUser.name,
          subject: subject.trim(),
          message: message.trim(),
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem('saaf_karachi_feedback_v1', JSON.stringify(existing));
        onFeedbackAdded?.();
      } catch {
        // ignore storage errors
      }
      onNotify('Thank you — your message has been saved');
    }
    setSubject('');
    setMessage('');
    setSent(true);
  };

  return (
    <div>
      {/* Mission Hero Split */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 pt-8 sm:pt-10 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-sandstone tracking-wide">
              About Saaf Karachi
            </p>
            <h1 className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.1] balance-text">
              Built for accountable streets across every Karachi neighborhood.
            </h1>
            <p className="mt-5 text-base text-ink-muted leading-relaxed max-w-xl">
              Saaf Karachi gives residents, neighborhood committees, and youth
              volunteer groups one clear place to document waste buildup,
              blocked drains, and open manholes—then follow each report until
              the site is swept and verified.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onOpenReportModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
              >
                Report an Issue
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(ActiveView.Drives)}
                className="px-4 py-2.5 text-sm font-medium text-ink hover:text-civic cursor-pointer transition-colors"
              >
                Join a cleanup drive
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="rounded-lg overflow-hidden border border-border-hairline bg-surface-muted h-64 sm:h-80 lg:h-full">
              <ReportImage
                src={IMG_COASTAL}
                alt="Volunteers cleaning up along Karachi coastline at sunrise"
                category="Coastal Stewardship"
              />
            </div>
            <div className="rounded-lg overflow-hidden border border-border-hairline bg-surface-muted h-64 sm:h-80 lg:h-full">
              <ReportImage
                src={IMG_PARK}
                alt="Maintained heritage public park path in Karachi"
                category="Public Spaces"
              />
            </div>
          </div>
        </div>

        {/* Summary Figures */}
        <div className="mt-10 bg-surface border border-border-hairline rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
          <div className="p-5 sm:p-6">
            <div className="text-xs text-ink-subtle">Districts Covered</div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
              {DISTRICT_LIST.length}
            </div>
            <div className="mt-1 text-xs text-ink-muted">Citywide scope</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="text-xs text-ink-subtle">Reports Logged</div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
              {totalReports}
            </div>
            <div className="mt-1 text-xs text-ink-muted">Community submitted</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="text-xs text-ink-subtle">Cleanups Verified</div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-civic">
              {resolvedReports}
            </div>
            <div className="mt-1 text-xs text-ink-muted">Resolved on record</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="text-xs text-ink-subtle">Active Drives</div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-sandstone">
              {drivesCount}
            </div>
            <div className="mt-1 text-xs text-ink-muted">Volunteer scheduled</div>
          </div>
        </div>
      </section>

      {/* Civic Principles */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-12 border-t border-border-hairline">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
          Guiding Principles
        </h2>
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="pt-4 border-t border-ink">
            <h3 className="text-base font-semibold text-ink">
              01. Public Transparency
            </h3>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">
              Every ticket carries a timestamped history from initial report to
              field verification so blocks can see where delays occur.
            </p>
          </div>
          <div className="pt-4 border-t border-border-hairline">
            <h3 className="text-base font-semibold text-ink">
              02. Street-Level Evidence
            </h3>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">
              Photos, landmarks, and resident corroboration help crews dispatch
              the right vehicle—whether a compactor, loader, or jetting truck.
            </p>
          </div>
          <div className="pt-4 border-t border-border-hairline">
            <h3 className="text-base font-semibold text-ink">
              03. Resident Ownership
            </h3>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">
              Civic cleanliness lasts when shopkeepers, families, and youth
              forums coordinate preventive sweeping alongside municipal routes.
            </p>
          </div>
          <div className="pt-4 border-t border-border-hairline">
            <h3 className="text-base font-semibold text-ink">
              04. Accessible Utility
            </h3>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">
              High contrast, clear typography, and status labels designed to be
              legible outdoors on any phone or desktop screen.
            </p>
          </div>
        </div>
      </section>

      {/* Districts Covered Directory */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-12 border-t border-border-hairline">
        <h2 className="text-2xl font-bold tracking-tight text-ink">
          Seven Districts, One Shared Record
        </h2>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {DISTRICT_LIST.map((district: KarachiDistrict) => (
            <div
              key={district}
              className="bg-surface border border-border-hairline rounded-lg p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-ink">
                    {district} District
                  </h3>
                  <span className="font-mono text-xs text-ink-subtle tabular-nums">
                    ~{DISTRICT_META[district].avgResponseHours}h avg
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                  {DISTRICT_META[district].neighborhoods}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-border-hairline/70">
                <button
                  type="button"
                  onClick={() => onNavigate(ActiveView.Map)}
                  className="text-xs font-medium text-civic hover:underline cursor-pointer"
                >
                  Open on District Map
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Contact & Municipal Helplines */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-12 border-t border-border-hairline">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-ink">
                Municipal Helplines &amp; Contact
              </h2>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                For immediate emergencies such as collapsed sewers or exposed
                high-traffic manholes, contact city services directly in
                addition to logging a public ticket.
              </p>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between p-4 bg-surface border border-border-hairline rounded-lg">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-civic shrink-0" />
                  <div>
                    <div className="font-medium text-ink">
                      Sindh Solid Waste (SSWMB)
                    </div>
                    <div className="text-xs text-ink-subtle">
                      Garbage pickup &amp; skips
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText('1128');
                    } catch {
                      // ignore clipboard restriction
                    }
                    onNotify('SSWMB helpline 1128 copied');
                  }}
                  aria-label="Copy SSWMB helpline 1128"
                  className="inline-flex items-center gap-2 font-mono font-semibold text-ink hover:text-civic cursor-pointer transition-colors tabular-nums"
                >
                  1128
                  <Copy className="w-3.5 h-3.5 text-ink-subtle" />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-surface border border-border-hairline rounded-lg">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-civic shrink-0" />
                  <div>
                    <div className="font-medium text-ink">
                      Karachi Water &amp; Sewerage
                    </div>
                    <div className="text-xs text-ink-subtle">
                      Sewerage overflow &amp; covers
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText('1339');
                    } catch {
                      // ignore clipboard restriction
                    }
                    onNotify('KW&SC helpline 1339 copied');
                  }}
                  aria-label="Copy KW&SC helpline 1339"
                  className="inline-flex items-center gap-2 font-mono font-semibold text-ink hover:text-civic cursor-pointer transition-colors tabular-nums"
                >
                  1339
                  <Copy className="w-3.5 h-3.5 text-ink-subtle" />
                </button>
              </div>

              <div className="flex items-center gap-3 px-1 pt-2 text-xs text-ink-muted">
                <MapPin className="w-4 h-4 text-sandstone shrink-0" />
                <span>Karachi, Sindh, Pakistan</span>
              </div>
              <div className="flex items-center gap-3 px-1 text-xs text-ink-muted">
                <Mail className="w-4 h-4 text-sandstone shrink-0" />
                <span>coordinator@saafkarachi.org</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-surface border border-border-hairline rounded-lg p-6 sm:p-8">
            <h3 className="text-lg font-bold text-ink">Send Feedback</h3>
            <p className="mt-1 text-sm text-ink-muted">
              Suggest a neighborhood route, report a data correction, or connect
              your resident association.
            </p>

            {sent && (
              <div className="mt-4 flex items-center gap-2 p-3 text-xs font-medium rounded-md bg-civic-soft text-civic">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Message saved locally under {currentUser.email}.
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="about-subject"
                  className="block text-xs font-medium text-ink mb-1.5"
                >
                  Subject
                </label>
                <input
                  id="about-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setSent(false);
                  }}
                  placeholder="e.g., Partnering with Block 4 resident committee"
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                />
              </div>
              <div>
                <label
                  htmlFor="about-message"
                  className="block text-xs font-medium text-ink mb-1.5"
                >
                  Message
                </label>
                <textarea
                  id="about-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setSent(false);
                  }}
                  placeholder="Write your note for the Saaf Karachi coordinators…"
                  className="w-full p-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
              >
                Send Message
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
