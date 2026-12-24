import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  Droplets,
  Square,
} from 'lucide-react';
import {
  DISTRICT_LIST,
  KarachiDistrict,
  ReportCategory,
  ReportStatus,
  SanitationReport,
  Volunteer,
} from '../types';
import {
  formatRelativeTime,
  getStatusColorClasses,
  IMG_PARK,
  IMG_RUBBLE,
  IMG_STREET_SWEPT,
  IMG_WASTE_BIN,
} from '../data/seedData';
import { BeforeAfterSlider } from './BeforeAfterSlider';

interface ImpactPageProps {
  reports: SanitationReport[];
  volunteers: Volunteer[];
  onSelectReport: (report: SanitationReport) => void;
  onJumpToDistrict: (district: KarachiDistrict) => void;
}

const CHECKLIST_KEY = 'saaf_karachi_monsoon_checklist_v1';

const DEFAULT_CHECKLIST = [
  {
    id: 'chk-1',
    label: 'Keep household plastic bags tied away from curbside storm grates',
    done: true,
  },
  {
    id: 'chk-2',
    label: 'Mark open manholes safely with a visible cone or barricade and log a ticket',
    done: false,
  },
  {
    id: 'chk-3',
    label: 'Separate construction rubble from daily household waste pickup',
    done: false,
  },
  {
    id: 'chk-4',
    label: 'Photograph drain blockages after light rain to help crews locate silt traps',
    done: false,
  },
];

const COMPARISONS = [
  {
    id: 'street-waste',
    label: 'Street Waste Cleanup',
    location: 'PECHS Block 6 · Street 14',
    note: 'Overflowing curbside skip removed, lane washed, and brick planters restored by East District crew and residents.',
    beforeSrc: IMG_WASTE_BIN,
    afterSrc: IMG_STREET_SWEPT,
    beforeAlt: 'Overflowing waste skip spilling onto neighborhood lane before cleanup',
    afterAlt: 'Freshly swept tree-lined neighborhood street after cleanup',
  },
  {
    id: 'park-rubble',
    label: 'Public Park Restoration',
    location: 'Civil Lines · Frere Hall Edge',
    note: 'Dumped demolition rubble and debris sacks cleared from the perimeter footpath, restoring safe morning walkway access.',
    beforeSrc: IMG_RUBBLE,
    afterSrc: IMG_PARK,
    beforeAlt: 'Construction rubble and sacks dumped beside boundary wall before clearance',
    afterAlt: 'Clean swept sandstone walkway under lush trees after restoration',
  },
];

export function ImpactPage({
  reports,
  volunteers,
  onSelectReport,
  onJumpToDistrict,
}: ImpactPageProps) {
  const [comparisonId, setComparisonId] = useState(COMPARISONS[0].id);
  const [drainFilter, setDrainFilter] = useState<'all' | 'open' | 'resolved'>('open');
  const [checklist, setChecklist] = useState(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_KEY);
      if (raw) return JSON.parse(raw) as typeof DEFAULT_CHECKLIST;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CHECKLIST;
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checklist));
    } catch {
      // ignore storage errors
    }
  }, [checklist]);

  const activeComparison =
    COMPARISONS.find((c) => c.id === comparisonId) || COMPARISONS[0];

  const drainHazards = useMemo(() => {
    const hazardCategories = new Set<ReportCategory>([
      ReportCategory.BlockedDrain,
      ReportCategory.OpenManhole,
      ReportCategory.SewerageOverflow,
    ]);
    return reports.filter((r) => {
      if (!hazardCategories.has(r.category)) return false;
      if (drainFilter === 'open') return r.status !== ReportStatus.Resolved;
      if (drainFilter === 'resolved') return r.status === ReportStatus.Resolved;
      return true;
    });
  }, [reports, drainFilter]);

  const leaderboard = useMemo(() => {
    return DISTRICT_LIST.map((district) => {
      const dReports = reports.filter((r) => r.district === district);
      const resolved = dReports.filter(
        (r) => r.status === ReportStatus.Resolved
      ).length;
      const resolutionRate =
        dReports.length > 0 ? Math.round((resolved / dReports.length) * 100) : 0;
      const dVolunteers = volunteers.filter((v) => v.district === district);
      const bags = dVolunteers.reduce((sum, v) => sum + v.bagsCollected, 0);
      const hours = dVolunteers.reduce((sum, v) => sum + v.hoursContributed, 0);
      return {
        district,
        reportsTotal: dReports.length,
        resolved,
        resolutionRate,
        volunteerCount: dVolunteers.length,
        bags,
        hours,
      };
    }).sort((a, b) => {
      if (b.resolutionRate !== a.resolutionRate) {
        return b.resolutionRate - a.resolutionRate;
      }
      return b.bags - a.bags;
    });
  }, [reports, volunteers]);

  const toggleCheck = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  return (
    <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-12">
      {/* Header */}
      <div className="pb-6 border-b border-border-hairline">
        <p className="text-xs font-semibold text-civic">
          Field Impact &amp; Monsoon Preparedness
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-ink balance-text">
          Before &amp; After Impact and Drain Watch
        </h1>
        <p className="mt-2 text-base text-ink-muted max-w-2xl leading-relaxed">
          Compare completed neighborhood cleanups side by side, track storm
          drain and manhole hazards ahead of rainfall, and review district
          progress rankings.
        </p>
      </div>

      {/* Interactive Before & After Showcase */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-ink">
              Before &amp; After Comparison
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Drag the center handle or use left/right arrow keys to inspect the
              transformation.
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Choose cleanup comparison"
            className="inline-flex items-center gap-1 p-1 bg-surface-muted border border-border-hairline rounded-lg"
          >
            {COMPARISONS.map((comp) => {
              const active = comp.id === comparisonId;
              return (
                <button
                  key={comp.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setComparisonId(comp.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {comp.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8">
            <BeforeAfterSlider
              beforeSrc={activeComparison.beforeSrc}
              afterSrc={activeComparison.afterSrc}
              beforeAlt={activeComparison.beforeAlt}
              afterAlt={activeComparison.afterAlt}
              beforeLabel="Before cleanup"
              afterLabel="After cleanup"
            />
          </div>
          <div className="lg:col-span-4 bg-surface border border-border-hairline rounded-lg p-6 space-y-4">
            <div className="text-xs font-semibold text-sandstone">
              Verified Site Record
            </div>
            <h3 className="text-xl font-bold text-ink">
              {activeComparison.label}
            </h3>
            <p className="text-xs font-mono text-ink-subtle">
              {activeComparison.location}
            </p>
            <p className="text-sm text-ink-muted leading-relaxed">
              {activeComparison.note}
            </p>
          </div>
        </div>
      </div>

      {/* Monsoon Drain & Open Manhole Watch */}
      <div className="pt-10 border-t border-border-hairline space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-ink inline-flex items-center gap-2">
              <Droplets className="w-5 h-5 text-civic shrink-0" />
              Monsoon Drain &amp; Manhole Watch
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Focused tracker for blocked storm drains, open manholes, and
              sewerage overflow sites across Karachi.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter drain watch"
            className="inline-flex items-center gap-1 p-1 bg-surface-muted border border-border-hairline rounded-lg"
          >
            {(
              [
                { id: 'open', label: 'Needs Action' },
                { id: 'resolved', label: 'Cleared' },
                { id: 'all', label: 'All Hazards' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDrainFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  drainFilter === opt.id
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-surface border border-border-hairline rounded-lg divide-y divide-border-hairline/70">
            {drainHazards.length === 0 ? (
              <div className="p-10 text-center text-sm text-ink-muted">
                No hazards in this filter state.
              </div>
            ) : (
              drainHazards.map((report) => {
                const statusStyle = getStatusColorClasses(report.status);
                return (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => onSelectReport(report)}
                    className="w-full text-left p-4 sm:p-5 hover:bg-surface-muted/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                        <span className="font-mono text-ink font-medium">
                          {report.id}
                        </span>
                        <span>·</span>
                        <span>{report.category}</span>
                        <span>·</span>
                        <span className={`font-semibold ${statusStyle.text}`}>
                          {report.status}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm sm:text-[15px] font-semibold text-ink truncate">
                        {report.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        {report.neighborhood}, {report.district} ·{' '}
                        {formatRelativeTime(report.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
                        <AlertTriangle className="w-3.5 h-3.5 text-civic" />
                        {report.severity}
                      </span>
                      <ArrowRight className="w-4 h-4 text-ink-subtle" />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Interactive Street Safety Checklist */}
          <aside className="lg:col-span-4 bg-surface border border-border-hairline rounded-lg p-5">
            <h3 className="text-base font-bold text-ink">
              Resident Readiness Checklist
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              Simple block-level steps saved locally on your device.
            </p>
            <ul className="mt-4 space-y-2.5">
              {checklist.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleCheck(item.id)}
                    className="w-full text-left flex items-start gap-2.5 p-2 rounded-md hover:bg-surface-muted transition-colors cursor-pointer"
                  >
                    {item.done ? (
                      <CheckSquare className="w-4 h-4 text-sandstone shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-ink-subtle shrink-0 mt-0.5" />
                    )}
                    <span
                      className={`text-xs leading-relaxed ${
                        item.done
                          ? 'line-through text-ink-subtle'
                          : 'text-ink-muted'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>

      {/* District Cleanliness Ranking */}
      <div className="pt-10 border-t border-border-hairline space-y-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-ink">
            District Progress Ranking
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Ordered by live report resolution rate and total waste bags lifted
            by registered district volunteers.
          </p>
        </div>

        <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">District</th>
                <th className="py-3 px-4 text-right">Resolved / Total</th>
                <th className="py-3 px-4">Resolution Rate</th>
                <th className="py-3 px-4 text-right">Volunteers</th>
                <th className="py-3 px-4 text-right">Bags Lifted</th>
                <th className="py-3 px-4 text-right">Map</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline/70 text-sm">
              {leaderboard.map((row, idx) => (
                <tr
                  key={row.district}
                  className="hover:bg-surface-muted/60 transition-colors"
                >
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-ink-subtle">
                    0{idx + 1}
                  </td>
                  <td className="py-3 px-4 font-semibold text-ink">
                    {row.district}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-ink-muted">
                    {row.resolved} / {row.reportsTotal}
                  </td>
                  <td className="py-3 px-4 w-44">
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-1.5 bg-surface-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-sandstone"
                          style={{ width: `${row.resolutionRate}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-xs text-ink w-9 text-right">
                        {row.resolutionRate}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-ink">
                    {row.volunteerCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-civic">
                    {row.bags}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onJumpToDistrict(row.district)}
                      className="text-xs font-medium text-civic hover:underline cursor-pointer"
                    >
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
