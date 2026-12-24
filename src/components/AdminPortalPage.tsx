import { Fragment, useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  HardHat,
  Inbox,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AdminTab,
  AuthUser,
  CLEANING_STAFF_ROLES,
  CLEANING_STAFF_SHIFTS,
  CLEANING_STAFF_STATUSES,
  CleaningStaffMember,
  CleaningStaffShift,
  CleaningStaffStatus,
  CleanupDrive,
  CREW_TEAMS,
  CREW_VEHICLES,
  DISTRICT_LIST,
  FeedbackMessage,
  KarachiDistrict,
  RegisteredAccountSummary,
  ReportStatus,
  SanitationReport,
  Severity,
  SEVERITY_LIST,
  STATUS_ORDER,
  UserRole,
  Volunteer,
  VOLUNTEER_ROLES,
  VolunteerRole,
  VolunteerStatus,
} from '../types';
import {
  DISTRICT_META,
  formatRelativeTime,
  formatShortDate,
  getStatusColorClasses,
  getStatusHex,
} from '../data/seedData';
import { downloadVolunteerCertificate } from '../utils/certificate';

interface AdminPortalPageProps {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
  currentUser: AuthUser;
  reports: SanitationReport[];
  volunteers: Volunteer[];
  drives: CleanupDrive[];
  feedbackList: FeedbackMessage[];
  accounts: RegisteredAccountSummary[];
  onSelectReport: (report: SanitationReport) => void;
  onUpdateReportStatus: (reportId: string, status: ReportStatus) => void;
  onUpdateReportSeverity: (reportId: string, severity: Severity) => void;
  onAssignCrew: (reportId: string, crew: string, vehicle?: string) => void;
  onBulkUpdateReportStatus: (reportIds: string[], status: ReportStatus) => void;
  onDeleteReport: (reportId: string) => void;
  onBulkDeleteReports: (reportIds: string[]) => void;
  onUpdateVolunteer: (volunteerId: string, patch: Partial<Volunteer>) => void;
  onDeleteVolunteer: (volunteerId: string) => void;
  onUpdateDriveTarget: (driveId: string, targetVolunteers: number) => void;
  onDeleteDrive: (driveId: string) => void;
  onToggleFeedbackResolved: (feedbackId: string) => void;
  onDeleteFeedback: (feedbackId: string) => void;
  onSetAccountRole: (accountId: string, role: UserRole) => void;
  onDeleteAccount: (accountId: string) => void;
  cleaningStaff: CleaningStaffMember[];
  onAddStaff: (member: Omit<CleaningStaffMember, 'id' | 'joinedDate'>) => void;
  onUpdateStaff: (staffId: string, patch: Partial<CleaningStaffMember>) => void;
  onDeleteStaff: (staffId: string) => void;
  onResetDemoData: () => void;
  onSeedCloud?: () => Promise<void>;
  isFirebaseSession?: boolean;
  onNotify: (msg: string) => void;
}

const ADMIN_TABS: { id: AdminTab; label: string }[] = [
  { id: 'overview', label: 'Dashboard' },
  { id: 'reports', label: 'Reports Queue' },
  { id: 'staff', label: 'Cleaning Staff' },
  { id: 'volunteers', label: 'Volunteers' },
  { id: 'drives', label: 'Cleanup Drives' },
  { id: 'feedback', label: 'Feedback Inbox' },
  { id: 'users', label: 'Registered Users' },
];

const SEVERITY_TEXT: Record<Severity, string> = {
  [Severity.Low]: 'text-ink-muted',
  [Severity.Medium]: 'text-[#B45309] dark:text-[#FBBF24]',
  [Severity.High]: 'text-civic',
  [Severity.Critical]: 'text-[#B91C1C] dark:text-[#F87171]',
};

export function AdminPortalPage({
  activeTab,
  onChangeTab,
  currentUser,
  reports,
  volunteers,
  drives,
  feedbackList,
  accounts,
  onSelectReport,
  onUpdateReportStatus,
  onUpdateReportSeverity,
  onAssignCrew,
  onBulkUpdateReportStatus,
  onDeleteReport,
  onBulkDeleteReports,
  onUpdateVolunteer,
  onDeleteVolunteer,
  onUpdateDriveTarget,
  onDeleteDrive,
  onToggleFeedbackResolved,
  onDeleteFeedback,
  onSetAccountRole,
  onDeleteAccount,
  cleaningStaff,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onResetDemoData,
  onSeedCloud,
  isFirebaseSession,
  onNotify,
}: AdminPortalPageProps) {
  const [reportSearch, setReportSearch] = useState('');
  const [reportDistrict, setReportDistrict] = useState<KarachiDistrict | 'All'>('All');
  const [reportStatus, setReportStatus] = useState<ReportStatus | 'All'>('All');
  const [selectedReportIds, setSelectedReportIds] = useState<string[]>([]);

  const [volSearch, setVolSearch] = useState('');
  const [volDistrict, setVolDistrict] = useState<KarachiDistrict | 'All'>('All');
  const [volStatus, setVolStatus] = useState<VolunteerStatus | 'All'>('All');

  const [staffSearch, setStaffSearch] = useState('');
  const [staffDistrict, setStaffDistrict] = useState<KarachiDistrict | 'All'>('All');
  const [staffStatus, setStaffStatus] = useState<CleaningStaffStatus | 'All'>('All');
  const [expandedStaffId, setExpandedStaffId] = useState<string | null>(null);
  const [addStaffOpen, setAddStaffOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<string>(CLEANING_STAFF_ROLES[0]);
  const [newStaffCrew, setNewStaffCrew] = useState<string>(CREW_TEAMS[0]);
  const [newStaffDistrict, setNewStaffDistrict] = useState<KarachiDistrict>(KarachiDistrict.South);
  const [newStaffVehicle, setNewStaffVehicle] = useState<string>(CREW_VEHICLES[0]);
  const [newStaffShift, setNewStaffShift] = useState<CleaningStaffShift>(CLEANING_STAFF_SHIFTS[0]);

  const [confirmReset, setConfirmReset] = useState(false);
  const [seedingCloud, setSeedingCloud] = useState(false);

  const stats = useMemo(() => {
    const total = reports.length;
    const resolved = reports.filter((r) => r.status === ReportStatus.Resolved).length;
    const open = total - resolved;
    const criticalOpen = reports.filter(
      (r) =>
        r.status !== ReportStatus.Resolved &&
        (r.severity === Severity.Critical || r.severity === Severity.High)
    ).length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    const openFeedback = feedbackList.filter((f) => !f.resolved).length;
    const totalHours = volunteers.reduce((sum, v) => sum + v.hoursContributed, 0);
    return {
      total,
      resolved,
      open,
      criticalOpen,
      resolutionRate,
      openFeedback,
      totalHours,
    };
  }, [reports, feedbackList, volunteers]);

  const statusBreakdown = useMemo(() => {
    const total = Math.max(1, reports.length);
    return STATUS_ORDER.map((status) => {
      const count = reports.filter((r) => r.status === status).length;
      return {
        status,
        count,
        pct: Math.round((count / total) * 100),
        color: getStatusHex(status),
      };
    });
  }, [reports]);

  const districtSummary = useMemo(() => {
    return DISTRICT_LIST.map((district) => {
      const dReports = reports.filter((r) => r.district === district);
      const open = dReports.filter((r) => r.status !== ReportStatus.Resolved).length;
      const hazards = dReports.filter(
        (r) =>
          r.status !== ReportStatus.Resolved &&
          (r.severity === Severity.Critical || r.severity === Severity.High)
      ).length;
      const dVols = volunteers.filter((v) => v.district === district).length;
      const dDrives = drives.filter((d) => d.district === district).length;
      return {
        district,
        total: dReports.length,
        open,
        hazards,
        volunteers: dVols,
        drives: dDrives,
        avgResponse: DISTRICT_META[district].avgResponseHours,
      };
    });
  }, [reports, volunteers, drives]);

  const urgentQueue = useMemo(() => {
    return reports
      .filter(
        (r) =>
          r.status !== ReportStatus.Resolved &&
          (r.severity === Severity.Critical || r.severity === Severity.High)
      )
      .sort((a, b) => b.upvotes - a.upvotes)
      .slice(0, 5);
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return reports.filter((r) => {
      if (reportDistrict !== 'All' && r.district !== reportDistrict) return false;
      if (reportStatus !== 'All' && r.status !== reportStatus) return false;
      if (q) {
        const hay = `${r.id} ${r.title} ${r.neighborhood} ${r.district} ${r.category} ${r.reporterName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reports, reportSearch, reportDistrict, reportStatus]);

  const filteredVolunteers = useMemo(() => {
    const q = volSearch.trim().toLowerCase();
    return volunteers.filter((v) => {
      if (volDistrict !== 'All' && v.district !== volDistrict) return false;
      if (volStatus !== 'All' && v.status !== volStatus) return false;
      if (q) {
        const hay = `${v.id} ${v.name} ${v.email} ${v.phone} ${v.district} ${v.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [volunteers, volSearch, volDistrict, volStatus]);

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return cleaningStaff.filter((s) => {
      if (staffDistrict !== 'All' && s.district !== staffDistrict) return false;
      if (staffStatus !== 'All' && s.status !== staffStatus) return false;
      if (q) {
        const hay = `${s.id} ${s.name} ${s.phone} ${s.role} ${s.crewUnit} ${s.district} ${s.vehicle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cleaningStaff, staffSearch, staffDistrict, staffStatus]);

  const staffAccounts = useMemo(
    () => accounts.filter((a) => a.role === 'employee'),
    [accounts]
  );

  const staffStats = useMemo(() => {
    const onDuty = cleaningStaff.filter((s) => s.status === 'On Duty').length;
    const dispatched = cleaningStaff.filter((s) => s.status === 'Dispatched').length;
    const assignedOpen = reports.filter(
      (r) => r.assignedCrew && r.status !== ReportStatus.Resolved
    ).length;
    const assignedResolved = reports.filter(
      (r) => r.assignedCrew && r.status === ReportStatus.Resolved
    ).length;
    return { onDuty, dispatched, assignedOpen, assignedResolved };
  }, [cleaningStaff, reports]);

  const allFilteredSelected =
    filteredReports.length > 0 &&
    filteredReports.every((r) => selectedReportIds.includes(r.id));

  const toggleSelectAllReports = () => {
    if (allFilteredSelected) {
      setSelectedReportIds([]);
    } else {
      setSelectedReportIds(filteredReports.map((r) => r.id));
    }
  };

  const toggleSelectReport = (id: string) => {
    setSelectedReportIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportSnapshot = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      reports,
      cleaningStaff,
      volunteers,
      drives,
      feedback: feedbackList,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `saaf-karachi-admin-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Admin snapshot exported as JSON');
  };

  return (
    <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-border-hairline">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-civic">
            <ShieldCheck className="w-4 h-4" />
            Saaf Karachi Control Center
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Admin Portal
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-ink-muted max-w-2xl">
            Manage sanitation tickets, volunteer records, cleanup drives,
            resident feedback, and registered accounts across all seven
            districts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isFirebaseSession && onSeedCloud && (
            <button
              type="button"
              disabled={seedingCloud}
              onClick={async () => {
                setSeedingCloud(true);
                try {
                  await onSeedCloud();
                } finally {
                  setSeedingCloud(false);
                }
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              {seedingCloud ? 'Syncing…' : 'Seed Cloud Data'}
            </button>
          )}

          <button
            type="button"
            onClick={handleExportSnapshot}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-border-hairline hover:bg-surface-muted rounded-md cursor-pointer transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-ink-muted hover:text-[#B91C1C] dark:hover:text-[#F87171] bg-surface border border-border-hairline hover:border-[#B91C1C]/40 rounded-md cursor-pointer transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Seed Data
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setSelectedReportIds([]);
                  setConfirmReset(false);
                }}
                className="px-3 py-2 text-xs font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md cursor-pointer transition-colors whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-2 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin Portal Sections"
        className="flex items-center gap-1 overflow-x-auto p-1 bg-surface-muted border border-border-hairline rounded-lg"
      >
        {ADMIN_TABS.map((tab) => {
          const active = activeTab === tab.id;
          const badge =
            tab.id === 'reports'
              ? stats.open
              : tab.id === 'staff'
              ? cleaningStaff.length
              : tab.id === 'volunteers'
              ? volunteers.length
              : tab.id === 'drives'
              ? drives.length
              : tab.id === 'feedback'
              ? stats.openFeedback
              : tab.id === 'users'
              ? accounts.length
              : null;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span>{tab.label}</span>
              {badge !== null && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-civic font-semibold' : 'text-ink-subtle'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="bg-surface border border-border-hairline rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Open Tickets</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
                {stats.open}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                {stats.criticalOpen} high/critical priority
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Resolution Rate</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-civic">
                {stats.resolutionRate}%
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                {stats.resolved} of {stats.total} resolved
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Field Volunteers</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-sandstone">
                {volunteers.length}
              </div>
              <div className="mt-1 text-xs text-ink-muted font-mono tabular-nums">
                {stats.totalHours} total hours logged
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Open Feedback</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
                {stats.openFeedback}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                {feedbackList.length} total messages
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Status Pipeline */}
            <div className="lg:col-span-5 bg-surface border border-border-hairline rounded-lg p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Ticket Status Pipeline
                </h2>
                <p className="mt-0.5 text-xs text-ink-subtle">
                  Distribution across resolution stages.
                </p>
              </div>
              <div className="space-y-4">
                {statusBreakdown.map((item) => (
                  <div key={item.status} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{item.status}</span>
                      <span className="font-mono tabular-nums text-ink-muted">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-surface-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${item.pct}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Urgent Dispatch Queue */}
            <div className="lg:col-span-7 bg-surface border border-border-hairline rounded-lg overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-ink">
                    Urgent Dispatch Queue
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-subtle">
                    High &amp; critical unresolved reports sorted by community upvotes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeTab('reports')}
                  className="text-xs font-medium text-civic hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open full queue
                </button>
              </div>

              {urgentQueue.length === 0 ? (
                <div className="p-8 text-center text-sm text-ink-muted">
                  No urgent unresolved hazards right now.
                </div>
              ) : (
                <div className="divide-y divide-border-hairline/70">
                  {urgentQueue.map((report) => {
                    const nextStatus =
                      report.status === ReportStatus.Reported
                        ? ReportStatus.Verified
                        : report.status === ReportStatus.Verified
                        ? ReportStatus.Dispatched
                        : ReportStatus.Resolved;
                    return (
                      <div
                        key={report.id}
                        className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-muted/40 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[11px] text-ink-subtle">
                            <span className="font-mono text-ink font-medium">
                              {report.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className={`font-semibold ${SEVERITY_TEXT[report.severity]}`}>
                              {report.severity}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{report.district}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectReport(report)}
                            className="mt-0.5 text-sm font-semibold text-ink hover:text-civic text-left truncate block w-full cursor-pointer"
                          >
                            {report.title}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onUpdateReportStatus(report.id, nextStatus)}
                          className="px-3 py-1.5 text-xs font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                        >
                          Mark {nextStatus}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* District Workload Matrix */}
          <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
            <div className="px-6 py-4 border-b border-border-hairline">
              <h2 className="text-base font-bold text-ink">
                District Workload Overview
              </h2>
            </div>
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                  <th className="py-3 px-6">District</th>
                  <th className="py-3 px-4 text-right">Total Tickets</th>
                  <th className="py-3 px-4 text-right">Open</th>
                  <th className="py-3 px-4 text-right">Urgent Hazards</th>
                  <th className="py-3 px-4 text-right">Volunteers</th>
                  <th className="py-3 px-4 text-right">Drives</th>
                  <th className="py-3 px-6 text-right">Avg. Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline/70 text-sm">
                {districtSummary.map((row) => (
                  <tr key={row.district} className="hover:bg-surface-muted/40">
                    <td className="py-3 px-6 font-medium text-ink">
                      {row.district}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-ink">
                      {row.total}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B45309] dark:text-[#FBBF24]">
                      {row.open}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B91C1C] dark:text-[#F87171]">
                      {row.hazards}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-sandstone">
                      {row.volunteers}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-ink-muted">
                      {row.drives}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-ink-muted">
                      {row.avgResponse}h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: REPORTS QUEUE */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                placeholder="Search ID, title, reporter, neighborhood…"
                className="w-full h-10 pl-9 pr-3 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
              />
            </div>
            <select
              aria-label="Filter reports by district"
              value={reportDistrict}
              onChange={(e) =>
                setReportDistrict(e.target.value as KarachiDistrict | 'All')
              }
              className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
            >
              <option value="All">All districts</option>
              {DISTRICT_LIST.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter reports by status"
              value={reportStatus}
              onChange={(e) =>
                setReportStatus(e.target.value as ReportStatus | 'All')
              }
              className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
            >
              <option value="All">All statuses</option>
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {selectedReportIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-civic-soft border border-civic/30 rounded-lg text-xs">
              <span className="font-semibold text-civic font-mono tabular-nums">
                {selectedReportIds.length} selected
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {STATUS_ORDER.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      onBulkUpdateReportStatus(selectedReportIds, st);
                      setSelectedReportIds([]);
                    }}
                    className="px-2.5 py-1.5 font-medium text-ink bg-surface border border-border-hairline hover:border-civic rounded-md cursor-pointer transition-colors"
                  >
                    Mark {st}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    onBulkDeleteReports(selectedReportIds);
                    setSelectedReportIds([]);
                  }}
                  className="px-2.5 py-1.5 font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md cursor-pointer transition-colors"
                >
                  Delete Selected
                </button>
              </div>
            </div>
          )}

          <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all filtered reports"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllReports}
                      className="rounded border-border-hairline accent-[#C2410C] dark:accent-[#F97316] cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Ticket</th>
                  <th className="py-3 px-3">District</th>
                  <th className="py-3 px-3">Assigned Crew</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Severity</th>
                  <th className="py-3 px-3 text-right">Votes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline/70 text-sm">
                {filteredReports.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 text-center text-sm text-ink-muted"
                    >
                      No reports match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((report) => {
                    const isChecked = selectedReportIds.includes(report.id);
                    const statusStyle = getStatusColorClasses(report.status);
                    return (
                      <tr
                        key={report.id}
                        className={`hover:bg-surface-muted/40 transition-colors ${
                          isChecked ? 'bg-civic-soft/40' : ''
                        }`}
                      >
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            aria-label={`Select ${report.id}`}
                            checked={isChecked}
                            onChange={() => toggleSelectReport(report.id)}
                            className="rounded border-border-hairline accent-[#C2410C] dark:accent-[#F97316] cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 max-w-[290px]">
                          <div className="flex items-center gap-2 text-[11px] text-ink-subtle">
                            <span className="font-mono text-ink font-medium">
                              {report.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{report.category}</span>
                          </div>
                          <div className="font-medium text-ink truncate">
                            {report.title}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-ink-muted whitespace-nowrap">
                          <div className="text-ink font-medium">
                            {report.district}
                          </div>
                          <div>{report.neighborhood}</div>
                        </td>
                        <td className="py-3 px-3">
                          <select
                            aria-label={`Assign crew for ${report.id}`}
                            value={report.assignedCrew || ''}
                            onChange={(e) =>
                              onAssignCrew(
                                report.id,
                                e.target.value,
                                report.assignedVehicle
                              )
                            }
                            className="h-8 px-2 text-xs bg-canvas border border-border-hairline rounded-md text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic"
                          >
                            <option value="">Unassigned</option>
                            {CREW_TEAMS.map((crew) => (
                              <option key={crew} value={crew}>
                                {crew}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3">
                          <select
                            aria-label={`Update status for ${report.id}`}
                            value={report.status}
                            onChange={(e) =>
                              onUpdateReportStatus(
                                report.id,
                                e.target.value as ReportStatus
                              )
                            }
                            className={`h-8 px-2 text-xs font-semibold bg-canvas border border-border-hairline rounded-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic ${statusStyle.text}`}
                          >
                            {STATUS_ORDER.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3">
                          <select
                            aria-label={`Update severity for ${report.id}`}
                            value={report.severity}
                            onChange={(e) =>
                              onUpdateReportSeverity(
                                report.id,
                                e.target.value as Severity
                              )
                            }
                            className={`h-8 px-2 text-xs font-semibold bg-canvas border border-border-hairline rounded-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic ${SEVERITY_TEXT[report.severity]}`}
                          >
                            {SEVERITY_LIST.map((sv) => (
                              <option key={sv} value={sv}>
                                {sv}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-ink-muted">
                          {report.upvotes}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectReport(report)}
                              title="Inspect report"
                              aria-label={`Inspect ${report.id}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-civic hover:bg-surface-muted cursor-pointer transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteReport(report.id);
                                setSelectedReportIds((prev) =>
                                  prev.filter((id) => id !== report.id)
                                );
                              }}
                              title="Delete report"
                              aria-label={`Delete ${report.id}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-surface-muted cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: CLEANING STAFF */}
      {activeTab === 'staff' && (
        <div className="space-y-6">
          {/* Summary Strip */}
          <div className="bg-surface border border-border-hairline rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Total Cleaning Staff</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
                {cleaningStaff.length}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                {staffAccounts.length} portal login{staffAccounts.length === 1 ? '' : 's'}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Active / On Duty</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-civic">
                {staffStats.onDuty + staffStats.dispatched}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                {staffStats.dispatched} currently dispatched
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Assigned Open Jobs</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-sandstone">
                {staffStats.assignedOpen}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                Across field crew units
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Resolved by Crews</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-[#15803D] dark:text-[#4ADE80]">
                {staffStats.assignedResolved}
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                Verified completed tickets
              </div>
            </div>
          </div>

          {/* Search, Filter & Add */}
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                placeholder="Search staff ID, name, phone, crew, vehicle…"
                className="w-full h-10 pl-9 pr-3 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
              />
            </div>
            <select
              aria-label="Filter cleaning staff by district"
              value={staffDistrict}
              onChange={(e) =>
                setStaffDistrict(e.target.value as KarachiDistrict | 'All')
              }
              className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
            >
              <option value="All">All districts</option>
              {DISTRICT_LIST.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter cleaning staff by duty status"
              value={staffStatus}
              onChange={(e) =>
                setStaffStatus(e.target.value as CleaningStaffStatus | 'All')
              }
              className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
            >
              <option value="All">All statuses</option>
              {CLEANING_STAFF_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setAddStaffOpen((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-semibold text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              {addStaffOpen ? (
                <>
                  <X className="w-3.5 h-3.5" />
                  Close Form
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  Add Staff Member
                </>
              )}
            </button>
          </div>

          {/* Inline Add Staff Form */}
          {addStaffOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newStaffName.trim() || !newStaffPhone.trim()) return;
                onAddStaff({
                  name: newStaffName.trim(),
                  phone: newStaffPhone.trim(),
                  role: newStaffRole,
                  crewUnit: newStaffCrew,
                  district: newStaffDistrict,
                  vehicle: newStaffVehicle,
                  shift: newStaffShift,
                  status: 'On Duty',
                });
                setNewStaffName('');
                setNewStaffPhone('');
                setAddStaffOpen(false);
              }}
              className="bg-surface border border-civic/40 rounded-lg p-5 space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <HardHat className="w-4 h-4 text-civic" />
                Register New Cleaning Staff Member
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <input
                  type="text"
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="Full name"
                  aria-label="Staff full name"
                  className="h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                />
                <input
                  type="tel"
                  required
                  value={newStaffPhone}
                  onChange={(e) => setNewStaffPhone(e.target.value)}
                  placeholder="Phone (e.g. 0300-1234567)"
                  aria-label="Staff phone number"
                  className="h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                />
                <select
                  aria-label="Staff role"
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value)}
                  className="h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                >
                  {CLEANING_STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Staff district"
                  value={newStaffDistrict}
                  onChange={(e) =>
                    setNewStaffDistrict(e.target.value as KarachiDistrict)
                  }
                  className="h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                >
                  {DISTRICT_LIST.map((d) => (
                    <option key={d} value={d}>
                      {d} District
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Assigned crew unit"
                  value={newStaffCrew}
                  onChange={(e) => setNewStaffCrew(e.target.value)}
                  className="h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                >
                  {CREW_TEAMS.map((crew) => (
                    <option key={crew} value={crew}>
                      {crew}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Assigned vehicle"
                  value={newStaffVehicle}
                  onChange={(e) => setNewStaffVehicle(e.target.value)}
                  className="h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                >
                  {CREW_VEHICLES.map((veh) => (
                    <option key={veh} value={veh}>
                      {veh}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Duty shift"
                  value={newStaffShift}
                  onChange={(e) =>
                    setNewStaffShift(e.target.value as CleaningStaffShift)
                  }
                  className="h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                >
                  {CLEANING_STAFF_SHIFTS.map((sh) => (
                    <option key={sh} value={sh}>
                      {sh}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="h-10 px-4 text-xs font-semibold text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
                >
                  Save Staff Member
                </button>
              </div>
            </form>
          )}

          {/* Field Cleaning Staff Table */}
          <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                  <th className="py-3 px-5">Staff Member</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">Crew &amp; District</th>
                  <th className="py-3 px-3">Shift &amp; Vehicle</th>
                  <th className="py-3 px-3">Duty Status</th>
                  <th className="py-3 px-3 text-right">Assigned Jobs</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline/70 text-sm">
                {filteredStaff.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-sm text-ink-muted"
                    >
                      No cleaning staff match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredStaff.map((staff) => {
                    const crewTickets = reports.filter(
                      (r) => r.assignedCrew === staff.crewUnit
                    );
                    const openJobs = crewTickets.filter(
                      (r) => r.status !== ReportStatus.Resolved
                    ).length;
                    const resolvedJobs = crewTickets.filter(
                      (r) => r.status === ReportStatus.Resolved
                    ).length;
                    const isExpanded = expandedStaffId === staff.id;
                    const statusColor =
                      staff.status === 'On Duty'
                        ? 'text-[#15803D] dark:text-[#4ADE80]'
                        : staff.status === 'Dispatched'
                        ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                        : 'text-ink-muted';

                    return (
                      <Fragment key={staff.id}>
                        <tr
                          className="hover:bg-surface-muted/40 transition-colors"
                        >
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-2 text-[11px] text-ink-subtle">
                              <span className="font-mono text-ink font-medium">
                                {staff.id}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{staff.role}</span>
                            </div>
                            <div className="font-semibold text-ink">
                              {staff.name}
                            </div>
                            <div className="text-[11px] text-ink-subtle font-mono">
                              Joined {formatShortDate(staff.joinedDate)}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-ink">
                              <Phone className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                              <span>{staff.phone}</span>
                              <button
                                type="button"
                                aria-label={`Copy phone for ${staff.name}`}
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(
                                      staff.phone
                                    );
                                  } catch {
                                    // ignore clipboard errors
                                  }
                                  onNotify(`Copied ${staff.phone}`);
                                }}
                                className="p-1 text-ink-subtle hover:text-civic cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                            <div className="font-medium text-ink">
                              {staff.crewUnit}
                            </div>
                            <div className="text-ink-subtle">
                              {staff.district} District
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="flex flex-col gap-1.5">
                              <select
                                aria-label={`Update shift for ${staff.name}`}
                                value={staff.shift}
                                onChange={(e) =>
                                  onUpdateStaff(staff.id, {
                                    shift: e.target.value as CleaningStaffShift,
                                  })
                                }
                                className="h-7 px-2 text-[11px] bg-canvas border border-border-hairline rounded text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic"
                              >
                                {CLEANING_STAFF_SHIFTS.map((sh) => (
                                  <option key={sh} value={sh}>
                                    {sh}
                                  </option>
                                ))}
                              </select>
                              <select
                                aria-label={`Update vehicle for ${staff.name}`}
                                value={staff.vehicle}
                                onChange={(e) =>
                                  onUpdateStaff(staff.id, {
                                    vehicle: e.target.value,
                                  })
                                }
                                className="h-7 px-2 text-[11px] bg-canvas border border-border-hairline rounded text-ink-muted cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic"
                              >
                                {CREW_VEHICLES.map((v) => (
                                  <option key={v} value={v}>
                                    {v}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <select
                              aria-label={`Update duty status for ${staff.name}`}
                              value={staff.status}
                              onChange={(e) =>
                                onUpdateStaff(staff.id, {
                                  status: e.target.value as CleaningStaffStatus,
                                })
                              }
                              className={`h-8 px-2 text-xs font-semibold bg-canvas border border-border-hairline rounded-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic ${statusColor}`}
                            >
                              {CLEANING_STAFF_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5 px-3 text-right whitespace-nowrap">
                            <div className="font-mono text-xs tabular-nums text-ink">
                              <span className="text-civic font-semibold">
                                {openJobs}
                              </span>{' '}
                              open ·{' '}
                              <span className="text-ink-muted">
                                {resolvedJobs} done
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedStaffId(isExpanded ? null : staff.id)
                              }
                              className="mt-1 text-[11px] font-medium text-civic hover:underline cursor-pointer"
                            >
                              {isExpanded ? 'Hide tickets' : 'View tickets'}
                            </button>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteStaff(staff.id)}
                              title="Remove staff member"
                              aria-label={`Remove ${staff.name}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-surface-muted cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr key={`${staff.id}-jobs`} className="bg-surface-muted/30">
                            <td colSpan={7} className="px-6 py-4">
                              <div className="text-xs font-semibold text-ink mb-2">
                                Tickets assigned to {staff.crewUnit} ({crewTickets.length})
                              </div>
                              {crewTickets.length === 0 ? (
                                <p className="text-xs text-ink-muted">
                                  No sanitation reports are currently assigned to{' '}
                                  {staff.crewUnit}. Assign tickets from the
                                  Reports Queue tab.
                                </p>
                              ) : (
                                <div className="divide-y divide-border-hairline/70 border border-border-hairline rounded-md bg-surface">
                                  {crewTickets.map((t) => {
                                    const st = getStatusColorClasses(t.status);
                                    return (
                                      <div
                                        key={t.id}
                                        className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs"
                                      >
                                        <div className="min-w-0">
                                          <span className="font-mono font-semibold text-ink mr-2">
                                            {t.id}
                                          </span>
                                          <span className="text-ink font-medium truncate">
                                            {t.title}
                                          </span>
                                          <span className="text-ink-subtle ml-2">
                                            ({t.neighborhood})
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0">
                                          <span
                                            className={`font-semibold ${st.text}`}
                                          >
                                            {t.status}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => onSelectReport(t)}
                                            className="text-civic hover:underline font-medium cursor-pointer"
                                          >
                                            Open
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Registered Cleaning Staff Portal Accounts */}
          <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
            <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <HardHat className="w-4 h-4 text-sandstone" />
                Cleaning Staff Portal Accounts ({staffAccounts.length})
              </div>
              <button
                type="button"
                onClick={() => onChangeTab('users')}
                className="text-xs font-medium text-civic hover:underline cursor-pointer"
              >
                Manage roles
              </button>
            </div>
            {staffAccounts.length === 0 ? (
              <div className="px-6 py-6 text-xs text-ink-muted">
                No registered user accounts are currently assigned the Cleaning
                Staff role. You can promote any user account from Registered
                Users.
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                    <th className="py-3 px-6">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">District</th>
                    <th className="py-3 px-6 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-hairline/70 text-sm">
                  {staffAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-surface-muted/40">
                      <td className="py-3 px-6 font-medium text-ink">
                        {acc.name}
                      </td>
                      <td className="py-3 px-4 text-xs text-ink-muted">
                        {acc.email}
                      </td>
                      <td className="py-3 px-4 text-xs text-ink-muted">
                        {acc.district}
                      </td>
                      <td className="py-3 px-6 text-right text-xs font-mono text-ink-subtle">
                        {formatShortDate(acc.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB: VOLUNTEERS */}
      {activeTab === 'volunteers' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={volSearch}
                onChange={(e) => setVolSearch(e.target.value)}
                placeholder="Search volunteer ID, name, email, role…"
                className="w-full h-10 pl-9 pr-3 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
              />
            </div>
            <select
              aria-label="Filter volunteers by district"
              value={volDistrict}
              onChange={(e) =>
                setVolDistrict(e.target.value as KarachiDistrict | 'All')
              }
              className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
            >
              <option value="All">All districts</option>
              {DISTRICT_LIST.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter volunteers by status"
              value={volStatus}
              onChange={(e) =>
                setVolStatus(e.target.value as VolunteerStatus | 'All')
              }
              className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
            >
              <option value="All">All statuses</option>
              <option value={VolunteerStatus.Active}>Active</option>
              <option value={VolunteerStatus.Scheduled}>Scheduled</option>
              <option value={VolunteerStatus.Completed}>Completed</option>
            </select>
          </div>

          <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                  <th className="py-3 px-5">Volunteer</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Drives / Hours / Bags</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline/70 text-sm">
                {filteredVolunteers.map((vol) => (
                  <tr key={vol.id} className="hover:bg-surface-muted/40">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2 text-[11px] text-ink-subtle">
                        <span className="font-mono text-ink font-medium">
                          {vol.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{vol.district}</span>
                      </div>
                      <div className="font-medium text-ink">{vol.name}</div>
                      <div className="text-xs text-ink-subtle">{vol.email}</div>
                    </td>
                    <td className="py-3 px-3">
                      <select
                        aria-label={`Change role for ${vol.name}`}
                        value={vol.role}
                        onChange={(e) =>
                          onUpdateVolunteer(vol.id, {
                            role: e.target.value as VolunteerRole,
                          })
                        }
                        className="h-8 px-2 text-xs bg-canvas border border-border-hairline rounded-md text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic"
                      >
                        {VOLUNTEER_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-3">
                      <select
                        aria-label={`Change status for ${vol.name}`}
                        value={vol.status}
                        onChange={(e) =>
                          onUpdateVolunteer(vol.id, {
                            status: e.target.value as VolunteerStatus,
                          })
                        }
                        className="h-8 px-2 text-xs bg-canvas border border-border-hairline rounded-md text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic"
                      >
                        <option value={VolunteerStatus.Active}>Active</option>
                        <option value={VolunteerStatus.Scheduled}>Scheduled</option>
                        <option value={VolunteerStatus.Completed}>Completed</option>
                      </select>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="font-mono text-xs tabular-nums text-ink">
                        {vol.drivesJoined} · {vol.hoursContributed}h ·{' '}
                        <span className="text-civic font-semibold">
                          {vol.bagsCollected}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateVolunteer(vol.id, {
                            hoursContributed: vol.hoursContributed + 2,
                            bagsCollected: vol.bagsCollected + 5,
                          })
                        }
                        className="mt-1 text-[11px] font-medium text-civic hover:underline cursor-pointer"
                      >
                        + Log 2h / 5 bags
                      </button>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            downloadVolunteerCertificate(vol);
                            onNotify(`Certificate downloaded for ${vol.name}`);
                          }}
                          title="Download Certificate"
                          aria-label={`Download certificate for ${vol.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-civic hover:bg-surface-muted cursor-pointer transition-colors"
                        >
                          <Award className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteVolunteer(vol.id)}
                          title="Remove volunteer"
                          aria-label={`Remove ${vol.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-surface-muted cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: DRIVES */}
      {activeTab === 'drives' && (
        <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                <th className="py-3 px-5">Cleanup Drive</th>
                <th className="py-3 px-3">District &amp; Date</th>
                <th className="py-3 px-3">Turnout</th>
                <th className="py-3 px-3">Capacity Target</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline/70 text-sm">
              {drives.map((drive) => {
                const pct = Math.min(
                  100,
                  Math.round(
                    (drive.volunteersCount / Math.max(1, drive.targetVolunteers)) * 100
                  )
                );
                return (
                  <tr key={drive.id} className="hover:bg-surface-muted/40">
                    <td className="py-4 px-5 max-w-[300px]">
                      <div className="font-semibold text-ink">{drive.title}</div>
                      <div className="text-xs text-ink-subtle truncate">
                        {drive.location} · {drive.organizer}
                      </div>
                    </td>
                    <td className="py-4 px-3 text-xs whitespace-nowrap">
                      <div className="font-medium text-ink">{drive.district}</div>
                      <div className="font-mono text-ink-subtle">
                        {formatShortDate(drive.date)}
                      </div>
                    </td>
                    <td className="py-4 px-3 w-44">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1">
                        <span className="text-ink font-semibold">
                          {drive.volunteersCount}/{drive.targetVolunteers}
                        </span>
                        <span className="text-ink-subtle">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-surface-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-civic rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-4 px-3">
                      <input
                        type="number"
                        min={5}
                        max={500}
                        aria-label={`Target capacity for ${drive.title}`}
                        value={drive.targetVolunteers}
                        onChange={(e) => {
                          const next = Math.max(5, Math.min(500, Number(e.target.value) || 5));
                          onUpdateDriveTarget(drive.id, next);
                        }}
                        className="w-20 h-8 px-2 text-xs font-mono tabular-nums bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                      />
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteDrive(drive.id)}
                        title="Delete drive"
                        aria-label={`Delete ${drive.title}`}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-surface-muted cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB: FEEDBACK INBOX */}
      {activeTab === 'feedback' && (
        <div className="space-y-4">
          {feedbackList.length === 0 ? (
            <div className="bg-surface border border-border-hairline rounded-lg p-12 text-center">
              <Inbox className="w-7 h-7 text-ink-subtle mx-auto mb-3" />
              <h3 className="text-base font-semibold text-ink">
                No resident feedback messages yet
              </h3>
              <p className="mt-1 text-sm text-ink-muted max-w-md mx-auto">
                Messages submitted through About &rarr; Send Feedback appear here
                for review and follow-up.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {feedbackList.map((msg) => (
                <article
                  key={msg.id}
                  className={`bg-surface border rounded-lg p-5 transition-colors ${
                    msg.resolved
                      ? 'border-border-hairline opacity-75'
                      : 'border-civic/40'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                        <span
                          className={`font-semibold ${
                            msg.resolved ? 'text-sandstone' : 'text-civic'
                          }`}
                        >
                          {msg.resolved ? 'Resolved' : 'Open'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-ink">{msg.name}</span>
                        <span>({msg.from})</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">
                          {formatRelativeTime(msg.createdAt)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-ink">
                        {msg.subject}
                      </h3>
                      <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
                        {msg.message}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFeedbackResolved(msg.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-surface-muted text-ink hover:bg-civic-soft hover:text-civic rounded-md cursor-pointer transition-colors"
                      >
                        {msg.resolved ? (
                          <>Reopen</>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Resolve
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFeedback(msg.id)}
                        aria-label={`Delete message ${msg.subject}`}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-surface-muted cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: REGISTERED USERS */}
      {activeTab === 'users' && (
        <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
          <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Users className="w-4 h-4 text-civic" />
              Registered Citizen Accounts ({accounts.length})
            </div>
            <span className="text-xs text-ink-subtle">
              Stored securely in local browser storage (salted SHA-256)
            </span>
          </div>
          {accounts.length === 0 ? (
            <div className="p-10 text-center text-sm text-ink-muted">
              No accounts found in local storage.
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                  <th className="py-3 px-6">Name &amp; Email</th>
                  <th className="py-3 px-4">District</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline/70 text-sm">
                {accounts.map((acc) => {
                  const isCurrent = acc.id === currentUser.id;
                  return (
                    <tr key={acc.id} className="hover:bg-surface-muted/40">
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-ink">
                          {acc.name}{' '}
                          {isCurrent && (
                            <span className="ml-1.5 text-[11px] font-medium text-civic">
                              (You)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-ink-subtle">{acc.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-ink-muted">
                        {acc.district}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            acc.role === 'admin'
                              ? 'text-civic'
                              : acc.role === 'employee'
                              ? 'text-sandstone'
                              : 'text-ink-muted'
                          }`}
                        >
                          {acc.role === 'admin' && (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {acc.role === 'admin'
                            ? 'Admin'
                            : acc.role === 'employee'
                            ? 'Cleaning Staff'
                            : 'Citizen'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-ink-subtle whitespace-nowrap">
                        {formatShortDate(acc.createdAt)}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <select
                            aria-label={`Set portal role for ${acc.email}`}
                            value={acc.role}
                            onChange={(e) =>
                              onSetAccountRole(acc.id, e.target.value as UserRole)
                            }
                            className="h-8 px-2 text-xs bg-canvas border border-border-hairline rounded-md text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic"
                          >
                            <option value="citizen">Citizen</option>
                            <option value="employee">Cleaning Staff</option>
                            <option value="admin">Admin</option>
                          </select>
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => onDeleteAccount(acc.id)}
                              aria-label={`Delete account ${acc.email}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-surface-muted cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
