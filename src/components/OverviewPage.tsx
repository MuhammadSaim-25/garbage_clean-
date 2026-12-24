import { useMemo } from 'react';
import { ArrowRight, ArrowUp, ChevronRight } from 'lucide-react';
import {
  ActiveView,
  CleanupDrive,
  DISTRICT_LIST,
  KarachiDistrict,
  ReportStatus,
  SanitationReport,
  Volunteer,
} from '../types';
import {
  DISTRICT_META,
  formatRelativeTime,
  formatShortDate,
  getStatusColorClasses,
  HERO_IMAGE,
  IMG_STREET_SWEPT,
  IMG_WASTE_BIN,
} from '../data/seedData';
import { ReportImage } from './ReportImage';
import { BeforeAfterSlider } from './BeforeAfterSlider';

interface OverviewPageProps {
  reports: SanitationReport[];
  drives: CleanupDrive[];
  volunteers: Volunteer[];
  onNavigate: (view: ActiveView) => void;
  onViewVolunteers: () => void;
  onOpenReportModal: () => void;
  onSelectReport: (report: SanitationReport) => void;
  onToggleUpvote: (reportId: string) => void;
  onJumpToDistrict: (district: KarachiDistrict) => void;
}

export function OverviewPage({
  reports,
  drives,
  volunteers,
  onNavigate,
  onViewVolunteers,
  onOpenReportModal,
  onSelectReport,
  onToggleUpvote,
  onJumpToDistrict,
}: OverviewPageProps) {
  const kpis = useMemo(() => {
    const active = reports.filter((r) => r.status !== ReportStatus.Resolved).length;
    const resolved = reports.filter((r) => r.status === ReportStatus.Resolved).length;
    const avgHours = Math.round(
      DISTRICT_LIST.reduce((sum, d) => sum + DISTRICT_META[d].avgResponseHours, 0) /
        DISTRICT_LIST.length
    );
    const volunteers = drives.reduce((sum, d) => sum + d.volunteersCount, 0);
    return { active, resolved, avgHours, volunteers };
  }, [reports, drives]);

  const priorityReports = useMemo(() => {
    return [...reports]
      .filter((r) => r.status !== ReportStatus.Resolved)
      .sort((a, b) => b.upvotes - a.upvotes)
      .slice(0, 4);
  }, [reports]);

  const recentResolved = useMemo(() => {
    return reports.find((r) => r.status === ReportStatus.Resolved && r.imageUrl);
  }, [reports]);

  const districtRows = useMemo(() => {
    return DISTRICT_LIST.map((district) => {
      const items = reports.filter((r) => r.district === district);
      const open = items.filter((r) => r.status !== ReportStatus.Resolved).length;
      const dispatched = items.filter((r) => r.status === ReportStatus.Dispatched).length;
      const resolved = items.filter((r) => r.status === ReportStatus.Resolved).length;
      return {
        district,
        total: items.length,
        open,
        dispatched,
        resolved,
        avgResponse: DISTRICT_META[district].avgResponseHours,
      };
    });
  }, [reports]);

  const nextDrive = drives[0];
  const topVolunteers = useMemo(() => {
    return [...volunteers]
      .sort((a, b) => b.bagsCollected - a.bagsCollected)
      .slice(0, 4);
  }, [volunteers]);

  return (
    <div>
      {/* Hero Split */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 pt-8 sm:pt-10 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-2">
            <p className="text-xs font-semibold text-sandstone tracking-wide">
              Karachi Civic Sanitation Portal
            </p>
            <h1 className="mt-4 text-4xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.08] balance-text">
              Cleaner streets across Karachi, tracked block by block.
            </h1>
            <p className="mt-5 text-base sm:text-[17px] text-ink-muted leading-relaxed max-w-xl">
              Document overflowing waste skips, open manholes, and blocked storm
              drains across all seven districts. Upvote urgent hazards and
              follow each request from submission to verified cleanup.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onOpenReportModal}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-civic"
              >
                Report an Issue
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(ActiveView.Map)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium text-ink hover:text-civic transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore District Map
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-[280px] sm:h-[360px] lg:h-full lg:min-h-[420px] rounded-lg overflow-hidden border border-border-hairline bg-surface-muted">
              <ReportImage
                src={HERO_IMAGE}
                alt="Sunlit morning view of a clean, freshly swept heritage boulevard in Karachi"
                category="Saaf Karachi"
                className="h-full"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 sm:p-6">
                <p className="text-sm font-medium text-white">
                  Morning sweep along heritage district corridor
                </p>
                <p className="mt-0.5 text-xs text-white/80">
                  South District · Verified citizen documentation
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <div className="mt-10 bg-surface border border-border-hairline rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
          <div className="p-5 sm:p-6">
            <div className="text-xs text-ink-subtle">Active Reports</div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
              {kpis.active}
            </div>
            <div className="mt-1 text-xs text-ink-muted">Across 7 districts</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="text-xs text-ink-subtle">Resolved This Month</div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-civic">
              {kpis.resolved}
            </div>
            <div className="mt-1 text-xs text-ink-muted">
              Citizen-verified cleanups
            </div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="text-xs text-ink-subtle">Avg. First Response</div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
              {kpis.avgHours}h
            </div>
            <div className="mt-1 text-xs text-ink-muted">
              From report to dispatch
            </div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="text-xs text-ink-subtle">Volunteers Joined</div>
            <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-sandstone">
              {kpis.volunteers}
            </div>
            <div className="mt-1 text-xs text-ink-muted">
              {drives.length} upcoming cleanup drives
            </div>
          </div>
        </div>
      </section>

      {/* Priority Community Reports */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-10 border-t border-border-hairline">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Priority Community Reports
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Highest-upvoted unresolved sanitation issues requiring municipal attention.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(ActiveView.Reports)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-civic hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all reports
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {priorityReports.map((report) => {
            const statusStyle = getStatusColorClasses(report.status);
            return (
              <article
                key={report.id}
                className="group bg-surface border border-border-hairline rounded-lg overflow-hidden flex flex-col transition-colors duration-150 hover:border-civic/60"
              >
                <button
                  type="button"
                  onClick={() => onSelectReport(report)}
                  className="block w-full aspect-[4/3] overflow-hidden bg-surface-muted cursor-pointer text-left"
                >
                  <ReportImage
                    src={report.imageUrl}
                    alt={report.imageAlt || report.title}
                    category={report.category}
                    district={report.district}
                    objectPosition={
                      report.category === 'Blocked Storm Drain'
                        ? 'object-bottom'
                        : 'object-center'
                    }
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>

                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-subtle">
                    <span className={`font-semibold ${statusStyle.text}`}>
                      {report.status}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{report.category}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectReport(report)}
                    className="mt-2 text-left text-[15px] font-semibold text-ink leading-snug group-hover:text-civic transition-colors cursor-pointer line-clamp-2"
                  >
                    {report.title}
                  </button>

                  <p className="mt-2 text-xs text-ink-subtle truncate">
                    {report.neighborhood}, {report.district} ·{' '}
                    {formatRelativeTime(report.createdAt)}
                  </p>

                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-border-hairline/70 mt-4">
                    <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
                      {report.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleUpvote(report.id)}
                      aria-pressed={Boolean(report.hasUpvoted)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        report.hasUpvoted
                          ? 'bg-civic text-white dark:text-[#101013]'
                          : 'bg-surface-muted text-ink hover:bg-civic-soft hover:text-civic'
                      }`}
                    >
                      <ArrowUp className="w-3 h-3" />
                      <span className="font-mono tabular-nums">{report.upvotes}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Verified Cleanup & Next Drive Feature Row */}
      {(recentResolved || nextDrive) && (
        <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-10 border-t border-border-hairline">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {recentResolved && (
              <div className="lg:col-span-7 bg-surface border border-border-hairline rounded-lg overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-5 h-52 sm:h-auto bg-surface-muted">
                  <ReportImage
                    src={recentResolved.imageUrl}
                    alt={recentResolved.imageAlt || recentResolved.title}
                    category={recentResolved.category}
                    district={recentResolved.district}
                  />
                </div>
                <div className="sm:col-span-7 p-6 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-civic font-semibold">
                      Verified Resolution · {recentResolved.district} District
                    </div>
                    <h3 className="mt-2 text-xl font-bold text-ink leading-snug">
                      {recentResolved.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-ink-muted leading-relaxed line-clamp-3">
                      {recentResolved.description}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-border-hairline/70 flex items-center justify-between text-xs">
                    <span className="text-ink-subtle">
                      {recentResolved.neighborhood} ·{' '}
                      <span className="font-mono tabular-nums">
                        {recentResolved.id}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectReport(recentResolved)}
                      className="font-medium text-civic hover:underline cursor-pointer"
                    >
                      Inspect log
                    </button>
                  </div>
                </div>
              </div>
            )}

            {nextDrive && (
              <div className="lg:col-span-5 bg-[#1F1C1A] dark:bg-[#231C17] border border-[#38312C] dark:border-[#4A3121] text-white rounded-lg p-6 sm:p-7 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-[#FDBA74] font-medium">
                    Next Community Drive · {nextDrive.district} District
                  </div>
                  <h3 className="mt-2 text-xl font-bold leading-snug">
                    {nextDrive.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#E7E5E4] leading-relaxed">
                    {nextDrive.location}
                  </p>
                  <p className="mt-1 text-xs font-mono tabular-nums text-[#F5D0B5]">
                    {formatShortDate(nextDrive.date)} · {nextDrive.time}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/15 flex items-center justify-between gap-4">
                  <div className="text-xs text-[#E7E5E4]">
                    <span className="font-mono tabular-nums text-white font-semibold">
                      {nextDrive.volunteersCount}
                    </span>{' '}
                    of {nextDrive.targetVolunteers} volunteers joined
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(ActiveView.Drives)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#F97316] text-[#101013] hover:bg-[#FB923C] rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    View drives
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Before & After Impact Preview */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-10 border-t border-border-hairline">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-sandstone tracking-wide">
              Verified Field Impact
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              See the street before and after cleanup.
            </h2>
            <p className="mt-3 text-sm text-ink-muted leading-relaxed">
              Drag the divider to compare citizen-reported waste hotspots with
              completed neighborhood sweeps. Open Impact &amp; Drain Watch for
              more comparisons, monsoon hazard tracking, and district rankings.
            </p>
            <button
              type="button"
              onClick={() => onNavigate(ActiveView.Impact)}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-civic hover:underline cursor-pointer"
            >
              Open Impact &amp; Drain Watch
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="lg:col-span-7">
            <BeforeAfterSlider
              beforeSrc={IMG_WASTE_BIN}
              afterSrc={IMG_STREET_SWEPT}
              beforeAlt="Overflowing waste skip spilling onto neighborhood lane before cleanup"
              afterAlt="Freshly swept tree-lined neighborhood street after cleanup"
            />
            <p className="mt-2.5 text-xs text-ink-subtle">
              PECHS Block 6 · Street 14 · Drag the center handle to compare
            </p>
          </div>
        </div>
      </section>

      {/* District Accountability Table */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-10 border-t border-border-hairline">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            District Snapshot
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Live breakdown of open requests and resolved cleanups across Karachi.
          </p>
        </div>

        <div className="mt-6 bg-surface border border-border-hairline rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                <th className="py-3 px-5">District</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Open</th>
                <th className="py-3 px-4 text-right">Dispatched</th>
                <th className="py-3 px-4 text-right">Resolved</th>
                <th className="py-3 px-4 text-right">Avg. Response</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline/70 text-sm">
              {districtRows.map((row) => (
                <tr
                  key={row.district}
                  className="hover:bg-surface-muted/60 transition-colors"
                >
                  <td className="py-3 px-5">
                    <div className="font-medium text-ink">{row.district}</div>
                    <div className="text-xs text-ink-subtle truncate max-w-[260px]">
                      {DISTRICT_META[row.district].neighborhoods}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-ink">
                    {row.total}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                    {row.open}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1D5E96] dark:text-[#60A5FA]">
                    {row.dispatched}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-civic">
                    {row.resolved}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-ink-muted">
                    {row.avgResponse}h
                  </td>
                  <td className="py-3 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onJumpToDistrict(row.district)}
                      className="text-xs font-medium text-civic hover:underline whitespace-nowrap cursor-pointer"
                    >
                      View map
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Volunteers Snapshot */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-10 border-t border-border-hairline">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Active Volunteers
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Leading contributors coordinating cleanup drives across Karachi.
            </p>
          </div>
          <button
            type="button"
            onClick={onViewVolunteers}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-civic hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all {volunteers.length} volunteers
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {topVolunteers.map((vol) => (
            <button
              key={vol.id}
              type="button"
              onClick={onViewVolunteers}
              className="text-left bg-surface border border-border-hairline rounded-lg p-5 hover:border-civic/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-ink-subtle">
                <span className="font-mono tabular-nums">{vol.id}</span>
                <span className="text-civic font-semibold">{vol.status}</span>
              </div>
              <div className="mt-2 text-base font-bold text-ink truncate">
                {vol.name}
              </div>
              <div className="mt-0.5 text-xs text-ink-muted truncate">
                {vol.role} · {vol.district}
              </div>
              <div className="mt-4 pt-3 border-t border-border-hairline/70 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-[11px] text-ink-subtle">Drives</div>
                  <div className="font-mono tabular-nums font-semibold text-ink">
                    {vol.drivesJoined}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-subtle">Hours</div>
                  <div className="font-mono tabular-nums font-semibold text-ink">
                    {vol.hoursContributed}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-subtle">Bags</div>
                  <div className="font-mono tabular-nums font-semibold text-civic">
                    {vol.bagsCollected}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Editorial 3-Step Process */}
      <section className="max-w-[1160px] mx-auto px-5 sm:px-8 pt-10 pb-6 border-t border-border-hairline">
        <h2 className="text-2xl font-bold tracking-tight text-ink">
          How Reporting Works
        </h2>
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="pt-4 border-t border-ink">
            <h3 className="text-base font-semibold text-ink">
              01. Document the issue
            </h3>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">
              Pin the street landmark, select the sanitation category and
              district, and attach a clear photo from your phone or computer.
            </p>
          </div>
          <div className="pt-4 border-t border-border-hairline">
            <h3 className="text-base font-semibold text-ink">
              02. Corroborate and dispatch
            </h3>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">
              Neighbors upvote urgent hazards and add street-level updates so
              field coordinators can prioritize crews and pickup trucks.
            </p>
          </div>
          <div className="pt-4 border-t border-border-hairline">
            <h3 className="text-base font-semibold text-ink">
              03. Verify the cleanup
            </h3>
            <p className="mt-2 text-sm text-ink-muted leading-relaxed">
              Track every ticket through Reported, Verified, Dispatched, and
              Resolved states with an open public record for each neighborhood.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
