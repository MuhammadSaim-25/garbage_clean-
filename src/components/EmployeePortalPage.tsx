import { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  ClipboardCheck,
  Download,
  ExternalLink,
  HardHat,
  Search,
  Square,
  Truck,
} from 'lucide-react';
import {
  AuthUser,
  CREW_TEAMS,
  CREW_VEHICLES,
  DISTRICT_LIST,
  EmployeeTab,
  KarachiDistrict,
  ReportStatus,
  SanitationReport,
  Severity,
  STATUS_ORDER,
} from '../types';
import {
  formatRelativeTime,
  getStatusColorClasses,
} from '../data/seedData';

interface EmployeePortalPageProps {
  activeTab: EmployeeTab;
  onChangeTab: (tab: EmployeeTab) => void;
  currentUser: AuthUser;
  reports: SanitationReport[];
  onSelectReport: (report: SanitationReport) => void;
  onUpdateReportStatus: (reportId: string, status: ReportStatus) => void;
  onAssignCrew: (reportId: string, crew: string, vehicle?: string) => void;
  onLogFieldNote: (reportId: string, author: string, note: string) => void;
  onNotify: (msg: string) => void;
}

const CHECKLIST_KEY = 'saaf_karachi_crew_checklist_v1';

const DEFAULT_CREW_CHECKLIST = [
  { id: 'ec-1', label: 'Inspect reflective vests, heavy gloves, and safety boots for all crew members', done: true },
  { id: 'ec-2', label: 'Verify hydraulic compactor arm, rear door latch, and backup beacon on truck', done: true },
  { id: 'ec-3', label: 'Load warning cones, barricades, and spare concrete slabs for open manholes', done: false },
  { id: 'ec-4', label: 'Confirm lime powder / disinfectant spray stock for damp waste sites', done: false },
  { id: 'ec-5', label: 'Sync morning route map and urgent drainage tickets for assigned district', done: false },
  { id: 'ec-6', label: 'Capture before/after photos on completed tickets before closing shift', done: false },
];

const SEVERITY_TEXT: Record<Severity, string> = {
  [Severity.Low]: 'text-ink-muted',
  [Severity.Medium]: 'text-[#B45309] dark:text-[#FBBF24]',
  [Severity.High]: 'text-civic',
  [Severity.Critical]: 'text-[#B91C1C] dark:text-[#F87171]',
};

const TABS: { id: EmployeeTab; label: string }[] = [
  { id: 'dashboard', label: 'Shift Dashboard' },
  { id: 'tasks', label: 'Assigned Tasks' },
  { id: 'checklist', label: 'Safety Checklist' },
  { id: 'shift', label: 'Shift Summary' },
];

export function EmployeePortalPage({
  activeTab,
  onChangeTab,
  currentUser,
  reports,
  onSelectReport,
  onUpdateReportStatus,
  onAssignCrew,
  onLogFieldNote,
  onNotify,
}: EmployeePortalPageProps) {
  const [districtScope, setDistrictScope] = useState<KarachiDistrict | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [checklist, setChecklist] = useState(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_KEY);
      if (saved) return JSON.parse(saved) as typeof DEFAULT_CREW_CHECKLIST;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CREW_CHECKLIST;
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checklist));
    } catch {
      // ignore storage errors
    }
  }, [checklist]);

  const scopedReports = useMemo(() => {
    if (districtScope === 'All') return reports;
    return reports.filter((r) => r.district === districtScope);
  }, [reports, districtScope]);

  const metrics = useMemo(() => {
    const open = scopedReports.filter((r) => r.status !== ReportStatus.Resolved).length;
    const dispatched = scopedReports.filter((r) => r.status === ReportStatus.Dispatched).length;
    const verified = scopedReports.filter((r) => r.status === ReportStatus.Verified).length;
    const resolved = scopedReports.filter((r) => r.status === ReportStatus.Resolved).length;
    const critical = scopedReports.filter(
      (r) =>
        r.status !== ReportStatus.Resolved &&
        (r.severity === Severity.Critical || r.severity === Severity.High)
    ).length;
    return { open, dispatched, verified, resolved, critical };
  }, [scopedReports]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedReports
      .filter((r) => {
        if (statusFilter !== 'All' && r.status !== statusFilter) return false;
        if (q) {
          const hay = `${r.id} ${r.title} ${r.neighborhood} ${r.landmark} ${r.assignedCrew || ''} ${r.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const order = {
          [ReportStatus.Dispatched]: 0,
          [ReportStatus.Verified]: 1,
          [ReportStatus.Reported]: 2,
          [ReportStatus.Resolved]: 3,
        };
        return order[a.status] - order[b.status];
      });
  }, [scopedReports, statusFilter, searchQuery]);

  const crewBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { crew: string; active: number; dispatched: number; resolved: number }
    >();
    for (const team of CREW_TEAMS) {
      map.set(team, { crew: team, active: 0, dispatched: 0, resolved: 0 });
    }
    for (const r of reports) {
      const crew = r.assignedCrew || 'Unassigned';
      if (!map.has(crew)) {
        map.set(crew, { crew, active: 0, dispatched: 0, resolved: 0 });
      }
      const entry = map.get(crew)!;
      if (r.status === ReportStatus.Resolved) entry.resolved += 1;
      else entry.active += 1;
      if (r.status === ReportStatus.Dispatched) entry.dispatched += 1;
    }
    return Array.from(map.values());
  }, [reports]);

  const checklistDone = checklist.filter((i) => i.done).length;
  const checklistPct = Math.round((checklistDone / checklist.length) * 100);

  const handleToggleChecklist = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleExportShiftCsv = () => {
    const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const headers = [
      'Ticket ID',
      'Title',
      'District',
      'Neighborhood',
      'Category',
      'Severity',
      'Status',
      'Assigned Crew',
      'Vehicle',
    ];
    const rows = scopedReports.map((r) => [
      escape(r.id),
      escape(r.title),
      escape(r.district),
      escape(r.neighborhood),
      escape(r.category),
      escape(r.severity),
      escape(r.status),
      escape(r.assignedCrew || 'Unassigned'),
      escape(r.assignedVehicle || 'Not set'),
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saaf-karachi-shift-log-${districtScope.toLowerCase()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Shift task log exported as CSV');
  };

  return (
    <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-border-hairline">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sandstone">
            <HardHat className="w-4 h-4" />
            Cleaning Staff &amp; Field Operations Portal
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Field Crew Dispatch Desk
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-ink-muted max-w-2xl">
            Manage assigned sanitation routes, dispatch vehicles, complete
            pre-shift safety checks, and log field updates for{' '}
            <span className="text-ink font-medium">{currentUser.name}</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            aria-label="Filter operations by district"
            value={districtScope}
            onChange={(e) =>
              setDistrictScope(e.target.value as KarachiDistrict | 'All')
            }
            className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
          >
            <option value="All">All 7 Districts</option>
            {DISTRICT_LIST.map((d) => (
              <option key={d} value={d}>
                {d} District
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleExportShiftCsv}
            className="inline-flex items-center gap-2 h-10 px-3.5 text-xs font-medium text-ink bg-surface border border-border-hairline hover:bg-surface-muted rounded-md cursor-pointer transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Shift CSV
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Cleaning Staff Portal Sections"
        className="flex items-center gap-1 overflow-x-auto p-1 bg-surface-muted border border-border-hairline rounded-lg"
      >
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(t.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-8">
          <div className="bg-surface border border-border-hairline rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Pending Field Jobs</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
                {metrics.open}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                {metrics.critical} urgent priority
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Dispatched Now</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-[#1D5E96] dark:text-[#60A5FA]">
                {metrics.dispatched}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                Crews active on route
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Verified Ready</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                {metrics.verified}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                Waiting for vehicle pickup
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Completed Cleanups</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-civic">
                {metrics.resolved}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                Checklist {checklistPct}% ready
              </div>
            </div>
          </div>

          <div className="bg-surface border border-border-hairline rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Immediate Dispatch List
                </h2>
                <p className="mt-0.5 text-xs text-ink-subtle">
                  Open jobs ready for field crews to claim, dispatch, and close.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChangeTab('tasks')}
                className="text-xs font-medium text-civic hover:underline cursor-pointer"
              >
                View all tasks
              </button>
            </div>
            <div className="divide-y divide-border-hairline/70">
              {filteredTasks
                .filter((r) => r.status !== ReportStatus.Resolved)
                .slice(0, 6)
                .map((task) => {
                  const statusStyle = getStatusColorClasses(task.status);
                  return (
                    <div
                      key={task.id}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-surface-muted/40"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-subtle">
                          <span className="font-mono text-ink font-medium">
                            {task.id}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${statusStyle.text}`}>
                            {task.status}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${SEVERITY_TEXT[task.severity]}`}>
                            {task.severity}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {task.neighborhood}, {task.district}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectReport(task)}
                          className="mt-1 text-sm font-semibold text-ink hover:text-civic text-left cursor-pointer"
                        >
                          {task.title}
                        </button>
                        <div className="mt-1 text-xs text-ink-subtle flex flex-wrap items-center gap-2">
                          <Truck className="w-3.5 h-3.5" />
                          <span>{task.assignedCrew || 'Unassigned crew'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.assignedVehicle || 'Vehicle pending'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(task.updatedAt)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {task.status !== ReportStatus.Dispatched && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateReportStatus(task.id, ReportStatus.Dispatched)
                            }
                            className="px-3 py-1.5 text-xs font-medium text-ink bg-surface-muted border border-border-hairline hover:border-civic rounded-md cursor-pointer transition-colors whitespace-nowrap"
                          >
                            Dispatch Crew
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateReportStatus(task.id, ReportStatus.Resolved)
                          }
                          className="px-3 py-1.5 text-xs font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors whitespace-nowrap"
                        >
                          Mark Resolved
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* TAB: ASSIGNED TASKS */}
      {activeTab === 'tasks' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ticket ID, street, crew, or category…"
                className="w-full h-10 pl-9 pr-3 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
              />
            </div>
            <select
              aria-label="Filter tasks by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as ReportStatus | 'All')
              }
              className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
            >
              <option value="All">All statuses</option>
              {STATUS_ORDER.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4">
            {filteredTasks.map((task) => {
              const draft = noteDrafts[task.id] || '';
              const statusStyle = getStatusColorClasses(task.status);
              return (
                <article
                  key={task.id}
                  className="bg-surface border border-border-hairline rounded-lg p-5 space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                        <span className="font-mono text-ink font-semibold">
                          {task.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${statusStyle.text}`}>
                          {task.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${SEVERITY_TEXT[task.severity]}`}>
                          {task.severity}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {task.neighborhood}, {task.district} ({task.landmark})
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-ink">
                        {task.title}
                      </h3>
                      <p className="mt-1 text-sm text-ink-muted line-clamp-2">
                        {task.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectReport(task)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-civic hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Inspect full log
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Inline Crew / Vehicle / Status controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-border-hairline/70">
                    <div>
                      <label className="block text-[11px] text-ink-subtle mb-1">
                        Assigned Crew
                      </label>
                      <select
                        value={task.assignedCrew || ''}
                        onChange={(e) =>
                          onAssignCrew(
                            task.id,
                            e.target.value,
                            task.assignedVehicle
                          )
                        }
                        className="w-full h-9 px-2.5 text-xs bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                      >
                        <option value="">Unassigned</option>
                        {CREW_TEAMS.map((crew) => (
                          <option key={crew} value={crew}>
                            {crew}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-ink-subtle mb-1">
                        Dispatch Vehicle
                      </label>
                      <select
                        value={task.assignedVehicle || ''}
                        onChange={(e) =>
                          onAssignCrew(
                            task.id,
                            task.assignedCrew || '',
                            e.target.value
                          )
                        }
                        className="w-full h-9 px-2.5 text-xs bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                      >
                        <option value="">Not assigned</option>
                        {CREW_VEHICLES.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-ink-subtle mb-1">
                        Work Status
                      </label>
                      <select
                        value={task.status}
                        onChange={(e) =>
                          onUpdateReportStatus(
                            task.id,
                            e.target.value as ReportStatus
                          )
                        }
                        className="w-full h-9 px-2.5 text-xs font-semibold bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                      >
                        {STATUS_ORDER.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Quick Field Note Logger */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [task.id]: e.target.value,
                        }))
                      }
                      placeholder="Log quick field note (e.g., Skip cleared, road washed)…"
                      className="flex-1 h-9 px-3 text-xs bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                    />
                    <button
                      type="button"
                      disabled={!draft.trim()}
                      onClick={() => {
                        if (!draft.trim()) return;
                        onLogFieldNote(task.id, `${currentUser.name} (Field Crew)`, draft.trim());
                        setNoteDrafts((prev) => ({ ...prev, [task.id]: '' }));
                      }}
                      className="h-9 px-4 text-xs font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover disabled:opacity-40 rounded-md cursor-pointer transition-colors whitespace-nowrap"
                    >
                      Log Field Note
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: SAFETY CHECKLIST */}
      {activeTab === 'checklist' && (
        <div className="bg-surface border border-border-hairline rounded-lg p-6 sm:p-8 space-y-6 max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink inline-flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-civic" />
                Pre-Shift Safety &amp; Vehicle Readiness
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Saved automatically in your browser for daily shift checks.
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold font-mono tabular-nums text-civic">
                {checklistDone}/{checklist.length}
              </div>
              <div className="text-xs text-ink-subtle">{checklistPct}% ready</div>
            </div>
          </div>

          <div className="h-2 w-full bg-surface-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-civic rounded-full transition-all duration-200"
              style={{ width: `${checklistPct}%` }}
            />
          </div>

          <ul className="divide-y divide-border-hairline/70">
            {checklist.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleToggleChecklist(item.id)}
                  className="w-full py-3.5 flex items-start gap-3 text-left hover:bg-surface-muted/40 px-2 rounded-md transition-colors cursor-pointer"
                >
                  {item.done ? (
                    <CheckSquare className="w-5 h-5 text-civic shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-5 h-5 text-ink-subtle shrink-0 mt-0.5" />
                  )}
                  <span
                    className={`text-sm leading-relaxed ${
                      item.done ? 'line-through text-ink-subtle' : 'text-ink'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* TAB: SHIFT SUMMARY */}
      {activeTab === 'shift' && (
        <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
          <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-ink">
                Crew Workload &amp; Shift Log
              </h2>
              <p className="mt-0.5 text-xs text-ink-subtle">
                Live assignment count across municipal crews.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportShiftCsv}
              className="text-xs font-medium text-civic hover:underline cursor-pointer"
            >
              Download CSV
            </button>
          </div>
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                <th className="py-3 px-6">Crew Team</th>
                <th className="py-3 px-4 text-right">Active Jobs</th>
                <th className="py-3 px-4 text-right">Dispatched</th>
                <th className="py-3 px-6 text-right">Resolved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline/70 text-sm">
              {crewBreakdown.map((row) => (
                <tr key={row.crew} className="hover:bg-surface-muted/40">
                  <td className="py-3 px-6 font-medium text-ink">{row.crew}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                    {row.active}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1D5E96] dark:text-[#60A5FA]">
                    {row.dispatched}
                  </td>
                  <td className="py-3 px-6 text-right font-mono tabular-nums text-civic">
                    {row.resolved}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
