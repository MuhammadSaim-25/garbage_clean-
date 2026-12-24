import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  MapPin,
  Plus,
  Search,
  UserCheck,
} from 'lucide-react';
import {
  ActiveView,
  AuthUser,
  CleanupDrive,
  ReportStatus,
  SanitationReport,
} from '../types';
import {
  formatRelativeTime,
  formatShortDate,
  getStatusColorClasses,
} from '../data/seedData';
import { ReportImage } from './ReportImage';

interface CitizenPortalPageProps {
  currentUser: AuthUser;
  reports: SanitationReport[];
  drives: CleanupDrive[];
  onNavigate: (view: ActiveView) => void;
  onSelectReport: (report: SanitationReport) => void;
  onToggleBookmark: (reportId: string) => void;
  onOpenReportModal: () => void;
  onToggleJoinDrive: (driveId: string) => void;
}

type HubTab = 'mine' | 'saved' | 'drives' | 'track';

export function CitizenPortalPage({
  currentUser,
  reports,
  drives,
  onNavigate,
  onSelectReport,
  onToggleBookmark,
  onOpenReportModal,
  onToggleJoinDrive,
}: CitizenPortalPageProps) {
  const [tab, setTab] = useState<HubTab>('mine');
  const [ticketQuery, setTicketQuery] = useState('');
  const [trackMessage, setTrackMessage] = useState<string | null>(null);

  const myReports = useMemo(() => {
    const me = currentUser.name.trim().toLowerCase();
    return reports.filter((r) => r.reporterName.trim().toLowerCase() === me);
  }, [reports, currentUser.name]);

  const savedReports = useMemo(
    () => reports.filter((r) => Boolean(r.bookmarked)),
    [reports]
  );

  const joinedDrives = useMemo(
    () => drives.filter((d) => Boolean(d.hasJoined)),
    [drives]
  );

  const districtReportsCount = useMemo(
    () => reports.filter((r) => r.district === currentUser.district).length,
    [reports, currentUser.district]
  );

  const handleTrackSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = ticketQuery.trim().toLowerCase();
    if (!q) return;
    const match = reports.find(
      (r) =>
        r.id.toLowerCase() === q ||
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q)
    );
    if (match) {
      setTrackMessage(null);
      onSelectReport(match);
    } else {
      setTrackMessage(`No ticket found matching "${ticketQuery.trim()}". Try SK-4821.`);
    }
  };

  return (
    <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-border-hairline">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sandstone">
            <UserCheck className="w-4 h-4" />
            Citizen Portal · {currentUser.district} District
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Welcome back, {currentUser.name.split(' ')[0]}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-ink-muted max-w-2xl">
            Manage your submitted sanitation reports, monitor saved watchlist
            tickets, and track cleanup drives you have joined.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(ActiveView.Map)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-ink bg-surface border border-border-hairline hover:bg-surface-muted rounded-md cursor-pointer transition-colors"
          >
            District Map
          </button>
          <button
            type="button"
            onClick={onOpenReportModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            Report an Issue
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="bg-surface border border-border-hairline rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
        <div className="p-5">
          <div className="text-xs text-ink-subtle">My Submitted Reports</div>
          <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
            {myReports.length}
          </div>
          <div className="mt-1 text-xs text-ink-muted">
            {myReports.filter((r) => r.status === ReportStatus.Resolved).length} resolved
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-ink-subtle">Saved Watchlist</div>
          <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-civic">
            {savedReports.length}
          </div>
          <div className="mt-1 text-xs text-ink-muted">
            Bookmarked for updates
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-ink-subtle">Drives Joined</div>
          <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-sandstone">
            {joinedDrives.length}
          </div>
          <div className="mt-1 text-xs text-ink-muted">
            Upcoming community sweeps
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-ink-subtle">{currentUser.district} Activity</div>
          <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
            {districtReportsCount}
          </div>
          <div className="mt-1 text-xs text-ink-muted">
            Total reports in your district
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Citizen Hub sections"
        className="flex items-center gap-1 overflow-x-auto p-1 bg-surface-muted border border-border-hairline rounded-lg"
      >
        {(
          [
            { id: 'mine', label: `My Reports (${myReports.length})` },
            { id: 'saved', label: `Saved Watchlist (${savedReports.length})` },
            { id: 'drives', label: `My Drives (${joinedDrives.length})` },
            { id: 'track', label: 'Track Ticket ID' },
          ] as { id: HubTab; label: string }[]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* MY REPORTS */}
      {tab === 'mine' && (
        <div>
          {myReports.length === 0 ? (
            <div className="bg-surface border border-border-hairline rounded-lg p-10 text-center">
              <p className="text-base font-semibold text-ink">
                You haven&rsquo;t submitted any reports under {currentUser.name} yet.
              </p>
              <p className="mt-1.5 text-sm text-ink-muted max-w-md mx-auto">
                File a waste, blocked drain, or open manhole report in your
                neighborhood and track every status update right here.
              </p>
              <button
                type="button"
                onClick={onOpenReportModal}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                Submit First Report
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {myReports.map((report) => {
                const statusStyle = getStatusColorClasses(report.status);
                return (
                  <article
                    key={report.id}
                    className="bg-surface border border-border-hairline rounded-lg overflow-hidden flex flex-col hover:border-civic/60 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectReport(report)}
                      className="block w-full aspect-[16/10] bg-surface-muted overflow-hidden cursor-pointer"
                    >
                      <ReportImage
                        src={report.imageUrl}
                        alt={report.imageAlt || report.title}
                        category={report.category}
                        district={report.district}
                      />
                    </button>
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-center justify-between text-[11px] text-ink-subtle">
                        <span className="font-mono text-ink font-medium">
                          {report.id}
                        </span>
                        <span className={`font-semibold ${statusStyle.text}`}>
                          {report.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectReport(report)}
                        className="mt-2 text-left text-sm font-semibold text-ink hover:text-civic leading-snug cursor-pointer"
                      >
                        {report.title}
                      </button>
                      <div className="mt-auto pt-3 flex items-center justify-between text-xs text-ink-subtle">
                        <span>
                          {report.neighborhood} · {formatRelativeTime(report.createdAt)}
                        </span>
                        {report.assignedCrew && (
                          <span className="text-sandstone font-medium">
                            {report.assignedCrew}
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SAVED WATCHLIST */}
      {tab === 'saved' && (
        <div>
          {savedReports.length === 0 ? (
            <div className="bg-surface border border-border-hairline rounded-lg p-10 text-center">
              <Bookmark className="w-6 h-6 text-ink-subtle mx-auto mb-2.5" />
              <p className="text-base font-semibold text-ink">
                No bookmarked reports yet
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Click the bookmark icon on any neighborhood report to keep an
                eye on it here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate(ActiveView.Reports)}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-civic hover:underline cursor-pointer"
              >
                Browse all reports
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="bg-surface border border-border-hairline rounded-lg divide-y divide-border-hairline/70">
              {savedReports.map((report) => {
                const statusStyle = getStatusColorClasses(report.status);
                return (
                  <div
                    key={report.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-muted/40"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-ink-subtle">
                        <span className="font-mono text-ink font-medium">
                          {report.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${statusStyle.text}`}>
                          {report.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{report.district}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectReport(report)}
                        className="mt-1 text-sm font-semibold text-ink hover:text-civic text-left cursor-pointer"
                      >
                        {report.title}
                      </button>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectReport(report)}
                        className="px-3 py-1.5 text-xs font-medium bg-surface-muted text-ink hover:bg-civic-soft hover:text-civic rounded-md cursor-pointer"
                      >
                        View details
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(report.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-civic border border-civic/40 bg-civic-soft rounded-md cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* JOINED DRIVES */}
      {tab === 'drives' && (
        <div>
          {joinedDrives.length === 0 ? (
            <div className="bg-surface border border-border-hairline rounded-lg p-10 text-center">
              <Calendar className="w-6 h-6 text-ink-subtle mx-auto mb-2.5" />
              <p className="text-base font-semibold text-ink">
                You haven&rsquo;t joined a cleanup drive yet
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Browse weekend coastal, park, and street sweeps across Karachi.
              </p>
              <button
                type="button"
                onClick={() => onNavigate(ActiveView.Drives)}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-civic hover:underline cursor-pointer"
              >
                Explore Cleanup Drives
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {joinedDrives.map((drive) => (
                <article
                  key={drive.id}
                  className="bg-surface border border-border-hairline rounded-lg p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-xs font-semibold text-civic">
                      {drive.district} District · {formatShortDate(drive.date)}
                    </div>
                    <h3 className="mt-1 text-base font-bold text-ink">
                      {drive.title}
                    </h3>
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
                      <MapPin className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                      <span>{drive.location}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-border-hairline/70 text-xs">
                    <span className="font-mono tabular-nums text-ink-muted">
                      {drive.volunteersCount}/{drive.targetVolunteers} joined
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleJoinDrive(drive.id)}
                      className="text-ink-muted hover:text-[#B91C1C] dark:hover:text-[#F87171] font-medium cursor-pointer"
                    >
                      Leave drive
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* QUICK TICKET TRACKER */}
      {tab === 'track' && (
        <div className="bg-surface border border-border-hairline rounded-lg p-6 sm:p-8 max-w-2xl">
          <h2 className="text-lg font-bold text-ink">
            Quick Ticket Tracker
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Enter a Saaf Karachi ticket ID (for example{' '}
            <span className="font-mono text-ink">SK-4821</span>) or a keyword
            to jump directly to its live resolution log.
          </p>
          <form onSubmit={handleTrackSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={ticketQuery}
                onChange={(e) => {
                  setTicketQuery(e.target.value);
                  setTrackMessage(null);
                }}
                placeholder="Enter ticket ID e.g. SK-4821"
                className="w-full h-11 pl-9 pr-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-5 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors whitespace-nowrap"
            >
              Track Status
            </button>
          </form>
          {trackMessage && (
            <p className="mt-3 text-xs text-[#B91C1C] dark:text-[#F87171]">
              {trackMessage}
            </p>
          )}
          <div className="mt-6 pt-5 border-t border-border-hairline/70 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs text-ink-subtle mb-2">
                Recent tickets you can check:
              </div>
              <div className="flex flex-wrap gap-2">
                {reports.slice(0, 5).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelectReport(r)}
                    className="px-2.5 py-1 text-xs font-mono bg-surface-muted text-ink hover:bg-civic-soft hover:text-civic rounded-md cursor-pointer transition-colors"
                  >
                    {r.id}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(ActiveView.Track)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-civic hover:underline cursor-pointer"
            >
              Open full live tracker
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
