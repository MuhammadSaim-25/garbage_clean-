import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  Plus,
  Search,
  Share2,
  Truck,
} from 'lucide-react';
import {
  ReportCategory,
  ReportStatus,
  SanitationReport,
  STATUS_ORDER,
} from '../types';
import {
  DISTRICT_META,
  formatRelativeTime,
  formatShortDate,
  getStatusColorClasses,
} from '../data/seedData';
import { ReportImage } from './ReportImage';

interface TrackReportPageProps {
  reports: SanitationReport[];
  initialReportId: string | null;
  recentTrackedIds: string[];
  currentUserName: string;
  onTrackIdChange: (reportId: string) => void;
  onSelectReportDetails: (report: SanitationReport) => void;
  onToggleBookmark: (reportId: string) => void;
  onJumpToMap: (report: SanitationReport) => void;
  onOpenReportModal: () => void;
}

const STAGE_DESCRIPTIONS: Record<ReportStatus, string> = {
  [ReportStatus.Reported]: 'Ticket received and logged in public queue.',
  [ReportStatus.Verified]: 'Location & severity reviewed for field action.',
  [ReportStatus.Dispatched]: 'Sanitation crew assigned and en route.',
  [ReportStatus.Resolved]: 'Cleanup completed and verified on site.',
};

export function TrackReportPage({
  reports,
  initialReportId,
  recentTrackedIds,
  currentUserName,
  onTrackIdChange,
  onSelectReportDetails,
  onToggleBookmark,
  onJumpToMap,
  onOpenReportModal,
}: TrackReportPageProps) {
  const [query, setQuery] = useState(initialReportId || '');
  const [activeId, setActiveId] = useState<string | null>(
    initialReportId || recentTrackedIds[0] || reports[0]?.id || null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (initialReportId) {
      setActiveId(initialReportId);
      setQuery(initialReportId);
      setErrorMsg(null);
    }
  }, [initialReportId]);

  const activeReport = useMemo(
    () => reports.find((r) => r.id === activeId) || null,
    [reports, activeId]
  );

  const myAndRecentReports = useMemo(() => {
    const me = currentUserName.trim().toLowerCase();
    const seen = new Set<string>();
    const list: SanitationReport[] = [];

    for (const id of recentTrackedIds) {
      const r = reports.find((item) => item.id === id);
      if (r && !seen.has(r.id)) {
        seen.add(r.id);
        list.push(r);
      }
    }

    for (const r of reports) {
      if (r.reporterName.trim().toLowerCase() === me && !seen.has(r.id)) {
        seen.add(r.id);
        list.push(r);
      }
    }

    for (const r of reports.slice(0, 5)) {
      if (!seen.has(r.id) && list.length < 6) {
        seen.add(r.id);
        list.push(r);
      }
    }

    return list;
  }, [reports, recentTrackedIds, currentUserName]);

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a ticket ID (e.g. SK-4821).');
      return;
    }
    const q = trimmed.toLowerCase();
    const match = reports.find(
      (r) =>
        r.id.toLowerCase() === q ||
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.neighborhood.toLowerCase().includes(q)
    );
    if (!match) {
      setErrorMsg(
        `No report found for "${trimmed}". Double-check the tracking ID and try again.`
      );
      return;
    }
    setErrorMsg(null);
    setActiveId(match.id);
    setQuery(match.id);
    onTrackIdChange(match.id);
  };

  const handleQuickSelect = (reportId: string) => {
    setErrorMsg(null);
    setActiveId(reportId);
    setQuery(reportId);
    onTrackIdChange(reportId);
  };

  const handleCopyId = async (id: string) => {
    await copyText(id);
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 2000);
  };

  const handleShareSummary = async (report: SanitationReport) => {
    const summary = [
      `Saaf Karachi Tracking Update · ${report.id}`,
      `${report.title}`,
      `Status: ${report.status} (${STATUS_ORDER.indexOf(report.status) + 1}/4)`,
      `Area: ${report.neighborhood}, ${report.district} District`,
      report.assignedCrew ? `Assigned Crew: ${report.assignedCrew}` : null,
      `Last updated: ${formatRelativeTime(report.updatedAt)}`,
    ]
      .filter(Boolean)
      .join('\n');
    await copyText(summary);
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 2200);
  };

  const statusIndex = activeReport
    ? STATUS_ORDER.indexOf(activeReport.status)
    : -1;
  const statusStyle = activeReport
    ? getStatusColorClasses(activeReport.status)
    : null;

  return (
    <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-border-hairline">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Track Your Report
          </h1>
          <p className="mt-2 text-base text-ink-muted max-w-2xl leading-relaxed">
            Enter your Saaf Karachi tracking ID to check real-time cleanup
            progress, crew dispatch status, and verification updates.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenReportModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Submit New Report
        </button>
      </div>

      {/* Search Bar & Quick Chips */}
      <div className="bg-surface border border-border-hairline rounded-lg p-5 sm:p-6">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Enter tracking ID (e.g. SK-4821) or area name"
              aria-label="Tracking ID or area name"
              className="w-full h-11 pl-10 pr-4 text-sm font-mono bg-canvas border border-border-hairline rounded-md text-ink placeholder:font-sans placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
            />
          </div>
          <button
            type="submit"
            className="h-11 px-6 text-sm font-semibold text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors whitespace-nowrap"
          >
            Track Status
          </button>
        </form>

        {errorMsg && (
          <p className="mt-2.5 text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
            {errorMsg}
          </p>
        )}

        <div className="mt-4 pt-4 border-t border-border-hairline/70 flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink-subtle mr-1">
            Your &amp; recent tickets:
          </span>
          {myAndRecentReports.map((r) => {
            const isSelected = r.id === activeReport?.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleQuickSelect(r.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-civic-soft border-civic text-civic font-semibold'
                    : 'bg-surface-muted border-border-hairline text-ink hover:border-civic/50'
                }`}
              >
                <span className="font-mono">{r.id}</span>
                <span className="hidden sm:inline text-ink-subtle max-w-[120px] truncate">
                  · {r.neighborhood}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Report Tracker Card */}
      {activeReport && statusStyle ? (
        <div className="bg-surface border border-border-hairline rounded-lg overflow-hidden">
          {/* Top summary bar */}
          <div className="p-5 sm:p-6 border-b border-border-hairline flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="flex flex-col sm:flex-row gap-4 min-w-0">
              <div className="w-full sm:w-36 aspect-[16/10] sm:aspect-square rounded-md overflow-hidden bg-surface-muted shrink-0">
                <ReportImage
                  src={activeReport.imageUrl}
                  alt={activeReport.imageAlt || activeReport.title}
                  category={activeReport.category}
                  district={activeReport.district}
                  objectPosition={
                    activeReport.category === ReportCategory.BlockedDrain
                      ? 'object-bottom'
                      : 'object-center'
                  }
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleCopyId(activeReport.id)}
                    title="Copy tracking ID"
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-surface-muted border border-border-hairline font-mono font-semibold text-ink hover:border-civic cursor-pointer"
                  >
                    {activeReport.id}
                    {copiedId ? (
                      <Check className="w-3 h-3 text-civic" />
                    ) : (
                      <Copy className="w-3 h-3 text-ink-subtle" />
                    )}
                  </button>
                  <span
                    className={`px-2 py-0.5 rounded font-semibold ${statusStyle.softBg} ${statusStyle.text}`}
                  >
                    {activeReport.status}
                  </span>
                  <span className="text-ink-subtle">
                    Severity: <span className="text-ink font-medium">{activeReport.severity}</span>
                  </span>
                </div>

                <h2 className="mt-2.5 text-xl font-bold text-ink leading-snug">
                  {activeReport.title}
                </h2>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-civic shrink-0" />
                    {activeReport.neighborhood}, {activeReport.district} District
                  </span>
                  <span>
                    Filed by{' '}
                    <span className="text-ink font-medium">
                      {activeReport.reporterName}
                    </span>
                  </span>
                  <span>{formatShortDate(activeReport.createdAt)}</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-ink-muted">
                    <Clock className="w-3.5 h-3.5 text-sandstone" />
                    {activeReport.status === ReportStatus.Resolved ? (
                      <span className="font-medium text-[#15803D] dark:text-[#4ADE80]">
                        Cleanup completed
                      </span>
                    ) : (
                      <>
                        Est. response:{' '}
                        <span className="font-semibold text-ink font-mono">
                          ~{DISTRICT_META[activeReport.district].avgResponseHours}h
                        </span>
                      </>
                    )}
                  </span>
                  {activeReport.assignedCrew && (
                    <span className="inline-flex items-center gap-1.5 text-sandstone font-medium">
                      <Truck className="w-3.5 h-3.5" />
                      {activeReport.assignedCrew}
                      {activeReport.assignedVehicle
                        ? ` · ${activeReport.assignedVehicle}`
                        : ''}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleShareSummary(activeReport)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-border-hairline bg-surface-muted text-ink-muted hover:text-ink cursor-pointer transition-colors"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-civic" />
                    Copied
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    Share Update
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onToggleBookmark(activeReport.id)}
                aria-pressed={Boolean(activeReport.bookmarked)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                  activeReport.bookmarked
                    ? 'border-civic bg-civic-soft text-civic'
                    : 'border-border-hairline bg-surface-muted text-ink-muted hover:text-ink'
                }`}
              >
                <Bookmark
                  className="w-3.5 h-3.5"
                  fill={activeReport.bookmarked ? 'currentColor' : 'none'}
                />
                {activeReport.bookmarked ? 'Watching' : 'Watch'}
              </button>
            </div>
          </div>

          {/* 4-Stage Visual Progress Stepper */}
          <div className="p-5 sm:p-6 bg-canvas/50 border-b border-border-hairline">
            <div className="flex items-center justify-between gap-2 mb-5">
              <h3 className="text-sm font-bold text-ink">
                Live Resolution Progress
              </h3>
              <span className="text-xs text-ink-subtle font-mono">
                Step {statusIndex + 1} of {STATUS_ORDER.length} · Updated{' '}
                {formatRelativeTime(activeReport.updatedAt)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {STATUS_ORDER.map((stage, idx) => {
                const isDone = idx < statusIndex;
                const isCurrent = idx === statusIndex;
                const historyEntry = activeReport.history.find(
                  (h) => h.status === stage
                );

                return (
                  <div
                    key={stage}
                    className={`relative p-4 rounded-lg border transition-colors ${
                      isCurrent
                        ? 'border-civic bg-civic-soft/70'
                        : isDone
                        ? 'border-sandstone/40 bg-surface'
                        : 'border-border-hairline bg-surface/50 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-xs font-mono font-bold ${
                          isCurrent
                            ? 'bg-civic text-white dark:text-[#101013]'
                            : isDone
                            ? 'bg-sandstone text-white dark:text-[#101013]'
                            : 'bg-surface-muted text-ink-subtle border border-border-hairline'
                        }`}
                      >
                        {isDone || (isCurrent && stage === ReportStatus.Resolved) ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          `0${idx + 1}`
                        )}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-civic">
                          Current
                        </span>
                      )}
                      {isDone && (
                        <span className="text-[10px] font-semibold text-sandstone">
                          Done
                        </span>
                      )}
                    </div>

                    <div className="mt-3 text-sm font-bold text-ink">{stage}</div>
                    <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                      {historyEntry?.note || STAGE_DESCRIPTIONS[stage]}
                    </p>
                    <div className="mt-2.5 text-[11px] font-mono text-ink-subtle">
                      {historyEntry
                        ? formatRelativeTime(historyEntry.timestamp)
                        : 'Pending'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Activity Timeline + Quick Actions */}
          <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              <h3 className="text-sm font-bold text-ink mb-4">
                Status History Log ({activeReport.history.length})
              </h3>
              <ol className="relative border-l border-border-hairline ml-2.5 space-y-5 pl-5">
                {[...activeReport.history].reverse().map((entry, idx) => {
                  const style = getStatusColorClasses(entry.status);
                  return (
                    <li key={`${entry.status}-${idx}`} className="relative">
                      <span
                        className={`absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full ${style.dot} ring-4 ring-surface`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className={`font-bold ${style.text}`}>
                          {entry.status}
                        </span>
                        <span className="font-mono text-ink-subtle">
                          {formatShortDate(entry.timestamp)} ·{' '}
                          {formatRelativeTime(entry.timestamp)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-ink-muted leading-relaxed">
                        {entry.note}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="lg:col-span-4 bg-surface-muted/60 border border-border-hairline rounded-lg p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink-subtle mb-3">
                Quick Actions
              </h3>
              <button
                type="button"
                onClick={() => onSelectReportDetails(activeReport)}
                className="w-full h-10 px-3.5 rounded-md bg-civic hover:bg-civic-hover text-white dark:text-[#101013] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                Open Full Details &amp; Updates
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onJumpToMap(activeReport)}
                className="w-full h-10 px-3.5 rounded-md bg-surface border border-border-hairline hover:border-civic text-ink text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-civic" />
                Locate on Karachi Map
              </button>
              <button
                type="button"
                onClick={() => handleCopyId(activeReport.id)}
                className="w-full h-10 px-3.5 rounded-md bg-surface border border-border-hairline hover:border-ink text-ink-muted hover:text-ink text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {copiedId ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-civic" />
                    Tracking ID Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy ID ({activeReport.id})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-surface border border-border-hairline rounded-lg p-12 text-center">
          <Search className="w-7 h-7 text-ink-subtle mx-auto mb-2.5" />
          <p className="text-base font-semibold text-ink">
            Select or enter a ticket ID to track
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Every submitted report receives a unique ID like{' '}
            <span className="font-mono text-ink">SK-4821</span>.
          </p>
        </div>
      )}
    </section>
  );
}
