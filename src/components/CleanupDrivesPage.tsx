import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Download,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CleanupDrive,
  DISTRICT_LIST,
  KarachiDistrict,
  Volunteer,
  VOLUNTEER_ROLES,
  VolunteerRole,
  VolunteerStatus,
} from '../types';
import { formatShortDate } from '../data/seedData';
import { ReportImage } from './ReportImage';
import { VolunteerDetailModal } from './VolunteerDetailModal';

interface CleanupDrivesPageProps {
  drives: CleanupDrive[];
  volunteers: Volunteer[];
  initialTab?: 'drives' | 'volunteers';
  defaultOrganizer?: string;
  onToggleJoin: (driveId: string) => void;
  onCreateDrive: (
    drive: Omit<CleanupDrive, 'id' | 'volunteersCount' | 'hasJoined'>
  ) => void;
  onAddVolunteer: (
    volunteer: Omit<Volunteer, 'id' | 'joinedDate' | 'drivesJoined' | 'hoursContributed' | 'bagsCollected'>
  ) => void;
  onUpdateVolunteerStatus: (volunteerId: string, status: VolunteerStatus) => void;
}

const VOL_STATUS_STYLE: Record<VolunteerStatus, string> = {
  [VolunteerStatus.Active]: 'text-civic',
  [VolunteerStatus.Scheduled]: 'text-[#B45309] dark:text-[#FBBF24]',
  [VolunteerStatus.Completed]: 'text-[#1D5E96] dark:text-[#60A5FA]',
};

export function CleanupDrivesPage({
  drives,
  volunteers,
  initialTab = 'drives',
  defaultOrganizer = '',
  onToggleJoin,
  onCreateDrive,
  onAddVolunteer,
  onUpdateVolunteerStatus,
}: CleanupDrivesPageProps) {
  const [activeTab, setActiveTab] = useState<'drives' | 'volunteers'>(initialTab);
  const [districtFilter, setDistrictFilter] = useState<KarachiDistrict | 'All'>('All');
  const [driveModalOpen, setDriveModalOpen] = useState(false);

  // Volunteer directory state
  const [volSearch, setVolSearch] = useState('');
  const [volRoleFilter, setVolRoleFilter] = useState<VolunteerRole | 'All'>('All');
  const [volStatusFilter, setVolStatusFilter] = useState<VolunteerStatus | 'All'>('All');
  const [selectedVolunteerId, setSelectedVolunteerId] = useState<string | null>(null);
  const [addVolModalOpen, setAddVolModalOpen] = useState(false);

  // Organize Drive form state
  const [title, setTitle] = useState('');
  const [district, setDistrict] = useState<KarachiDistrict>(KarachiDistrict.South);
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('2027-01-17');
  const [time, setTime] = useState('07:30 AM – 10:00 AM');
  const [organizer, setOrganizer] = useState(defaultOrganizer);
  const [description, setDescription] = useState('');
  const [targetVolunteers, setTargetVolunteers] = useState(40);

  // Add Volunteer form state
  const [volName, setVolName] = useState('');
  const [volEmail, setVolEmail] = useState('');
  const [volPhone, setVolPhone] = useState('');
  const [volDistrict, setVolDistrict] = useState<KarachiDistrict>(KarachiDistrict.South);
  const [volNeighborhood, setVolNeighborhood] = useState('');
  const [volRole, setVolRole] = useState<VolunteerRole>(VolunteerRole.FieldVolunteer);
  const [volDrive, setVolDrive] = useState(drives[0]?.title || 'Clifton Beach Dawn Shoreline Sweep');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const filteredDrives = useMemo(() => {
    if (districtFilter === 'All') return drives;
    return drives.filter((d) => d.district === districtFilter);
  }, [drives, districtFilter]);

  const filteredVolunteers = useMemo(() => {
    const q = volSearch.trim().toLowerCase();
    return volunteers.filter((v) => {
      if (districtFilter !== 'All' && v.district !== districtFilter) return false;
      if (volRoleFilter !== 'All' && v.role !== volRoleFilter) return false;
      if (volStatusFilter !== 'All' && v.status !== volStatusFilter) return false;
      if (q) {
        const hay = `${v.id} ${v.name} ${v.email} ${v.phone} ${v.district} ${v.neighborhood} ${v.role} ${v.assignedDrive}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [volunteers, districtFilter, volRoleFilter, volStatusFilter, volSearch]);

  const volSummary = useMemo(() => {
    const total = volunteers.length;
    const active = volunteers.filter((v) => v.status === VolunteerStatus.Active).length;
    const hours = volunteers.reduce((sum, v) => sum + v.hoursContributed, 0);
    const bags = volunteers.reduce((sum, v) => sum + v.bagsCollected, 0);
    return { total, active, hours, bags };
  }, [volunteers]);

  const selectedVolunteer =
    volunteers.find((v) => v.id === selectedVolunteerId) || null;

  const hasVolFilters =
    volSearch.trim() !== '' ||
    districtFilter !== 'All' ||
    volRoleFilter !== 'All' ||
    volStatusFilter !== 'All';

  const handleDriveSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !organizer.trim()) return;
    onCreateDrive({
      title: title.trim(),
      district,
      location: location.trim(),
      date,
      time: time.trim() || '08:00 AM – 10:30 AM',
      organizer: organizer.trim(),
      description:
        description.trim() ||
        'Community-led neighborhood cleanup. Please wear sturdy shoes and bring a reusable water bottle.',
      targetVolunteers: Math.max(10, Number(targetVolunteers) || 40),
      suppliesProvided: ['Work gloves', 'Waste sacks', 'Drinking water'],
    });
    setTitle('');
    setLocation('');
    setOrganizer(defaultOrganizer);
    setDescription('');
    setTargetVolunteers(40);
    setDriveModalOpen(false);
  };

  const handleAddVolunteerSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!volName.trim() || !volEmail.trim() || !volNeighborhood.trim()) return;
    onAddVolunteer({
      name: volName.trim(),
      email: volEmail.trim().toLowerCase(),
      phone: volPhone.trim() || '0300-0000000',
      district: volDistrict,
      neighborhood: volNeighborhood.trim(),
      role: volRole,
      status: VolunteerStatus.Scheduled,
      assignedDrive: volDrive,
    });
    setVolName('');
    setVolEmail('');
    setVolPhone('');
    setVolNeighborhood('');
    setAddVolModalOpen(false);
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Name',
      'Role',
      'Status',
      'District',
      'Neighborhood',
      'Email',
      'Phone',
      'Assigned Drive',
      'Drives Joined',
      'Hours Contributed',
      'Bags Collected',
      'Joined Date',
    ];
    const escape = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredVolunteers.map((v) =>
      [
        v.id,
        v.name,
        v.role,
        v.status,
        v.district,
        v.neighborhood,
        v.email,
        v.phone,
        v.assignedDrive,
        v.drivesJoined,
        v.hoursContributed,
        v.bagsCollected,
        v.joinedDate,
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'saaf-karachi-volunteers.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-border-hairline">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            {activeTab === 'drives' ? 'Cleanup Drives' : 'Volunteers Directory'}
          </h1>
          <p className="mt-2 text-base text-ink-muted max-w-2xl">
            {activeTab === 'drives'
              ? 'Join scheduled citizen-led sweeps across beaches, heritage parks, and residential streets in Karachi, or organize one for your block.'
              : 'Registered Karachi volunteers, district assignments, contact information, and field cleanup contributions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {activeTab === 'volunteers' && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-medium text-ink bg-surface border border-border-hairline hover:bg-surface-muted rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              activeTab === 'drives'
                ? setDriveModalOpen(true)
                : setAddVolModalOpen(true)
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {activeTab === 'drives' ? (
              <>
                <Plus className="w-4 h-4" />
                Organize a Drive
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Add Volunteer
              </>
            )}
          </button>
        </div>
      </div>

      {/* Primary Section Tabs: Drives vs Volunteers */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Cleanup section view"
          className="inline-flex items-center gap-1 p-1 bg-surface-muted border border-border-hairline rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'drives'}
            onClick={() => setActiveTab('drives')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'drives'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Upcoming Drives ({drives.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'volunteers'}
            onClick={() => setActiveTab('volunteers')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'volunteers'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            Volunteers ({volunteers.length})
          </button>
        </div>

        {/* District filter row */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
          {(['All', ...DISTRICT_LIST] as const).map((d) => {
            const active = districtFilter === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDistrictFilter(d)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-ink text-canvas'
                    : 'bg-surface-muted text-ink-muted hover:text-ink border border-border-hairline'
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </div>

      {/* UPCOMING DRIVES TAB */}
      {activeTab === 'drives' ? (
        filteredDrives.length === 0 ? (
          <div className="mt-10 bg-surface border border-border-hairline rounded-lg p-12 text-center">
            <h2 className="text-lg font-semibold text-ink">
              No cleanup drives scheduled in {districtFilter} yet
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Start a local sweep and invite neighbors to join.
            </p>
            <button
              type="button"
              onClick={() => {
                if (districtFilter !== 'All') setDistrict(districtFilter);
                setDriveModalOpen(true);
              }}
              className="mt-5 px-4 py-2 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
            >
              Organize a Drive
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDrives.map((drive) => {
              const pct = Math.min(
                100,
                Math.round((drive.volunteersCount / drive.targetVolunteers) * 100)
              );
              return (
                <article
                  key={drive.id}
                  className="bg-surface border border-border-hairline rounded-lg overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] w-full bg-surface-muted">
                    <ReportImage
                      src={drive.imageUrl}
                      alt={drive.imageAlt || drive.title}
                      category="Community Drive"
                      district={drive.district}
                    />
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-xs text-ink-subtle">
                      <span className="font-semibold text-civic">
                        {drive.district} District
                      </span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{drive.organizer}</span>
                    </div>

                    <h2 className="mt-2 text-lg font-bold text-ink leading-snug">
                      {drive.title}
                    </h2>

                    <p className="mt-2 text-sm text-ink-muted leading-relaxed line-clamp-3">
                      {drive.description}
                    </p>

                    <div className="mt-4 space-y-1.5 text-xs text-ink-muted">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                        <span className="font-mono tabular-nums">
                          {formatShortDate(drive.date)} · {drive.time}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                        <span className="truncate">{drive.location}</span>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-border-hairline/70 mt-auto">
                      <div className="flex items-center justify-between text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-ink-subtle" />
                          <span className="font-mono tabular-nums text-ink font-semibold">
                            {drive.volunteersCount}
                          </span>{' '}
                          / {drive.targetVolunteers} volunteers
                        </span>
                        <span className="font-mono tabular-nums text-ink-subtle">
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full bg-surface-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-civic transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleJoin(drive.id)}
                        className={`mt-4 w-full py-2.5 px-4 text-sm font-medium rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          drive.hasJoined
                            ? 'bg-civic-soft text-civic hover:opacity-90'
                            : 'bg-ink text-canvas hover:bg-civic hover:text-white dark:hover:text-[#101013]'
                        }`}
                      >
                        {drive.hasJoined ? (
                          <>
                            <Check className="w-4 h-4" />
                            Joined Drive
                          </>
                        ) : (
                          'Join Drive'
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        /* VOLUNTEERS DIRECTORY TAB */
        <div className="mt-8 space-y-6">
          {/* 4-column Volunteer Impact Summary Strip */}
          <div className="bg-surface border border-border-hairline rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border-hairline">
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Registered Volunteers</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
                {volSummary.total}
              </div>
              <div className="mt-1 text-xs text-ink-muted">Across 7 districts</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Active Contributors</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-civic">
                {volSummary.active}
              </div>
              <div className="mt-1 text-xs text-ink-muted">Ready for dispatch</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Total Field Hours</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-ink">
                {volSummary.hours}
              </div>
              <div className="mt-1 text-xs text-ink-muted">Logged on drives</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-ink-subtle">Waste Bags Collected</div>
              <div className="mt-1.5 text-3xl font-bold font-mono tabular-nums text-sandstone">
                {volSummary.bags}
              </div>
              <div className="mt-1 text-xs text-ink-muted">Sorted &amp; lifted</div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={volSearch}
                onChange={(e) => setVolSearch(e.target.value)}
                placeholder="Search volunteer name, ID, phone, email, or neighborhood…"
                aria-label="Search volunteers"
                className="w-full h-10 pl-9 pr-3 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by role"
                value={volRoleFilter}
                onChange={(e) =>
                  setVolRoleFilter(e.target.value as VolunteerRole | 'All')
                }
                className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
              >
                <option value="All">All roles</option>
                {VOLUNTEER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                value={volStatusFilter}
                onChange={(e) =>
                  setVolStatusFilter(e.target.value as VolunteerStatus | 'All')
                }
                className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
              >
                <option value="All">All statuses</option>
                <option value={VolunteerStatus.Active}>Active</option>
                <option value={VolunteerStatus.Scheduled}>Scheduled</option>
                <option value={VolunteerStatus.Completed}>Completed</option>
              </select>

              {hasVolFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setVolSearch('');
                    setDistrictFilter('All');
                    setVolRoleFilter('All');
                    setVolStatusFilter('All');
                  }}
                  className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-medium text-ink-muted hover:text-ink bg-surface border border-border-hairline rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Volunteers Data Table */}
          {filteredVolunteers.length === 0 ? (
            <div className="bg-surface border border-border-hairline rounded-lg p-12 text-center">
              <h2 className="text-lg font-semibold text-ink">
                No volunteers match these filters
              </h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Clear filters or register a new volunteer for Karachi cleanup drives.
              </p>
            </div>
          ) : (
            <div className="bg-surface border border-border-hairline rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[880px]">
                <thead>
                  <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Volunteer</th>
                    <th className="py-3 px-4">District</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Drives</th>
                    <th className="py-3 px-4 text-right">Hours</th>
                    <th className="py-3 px-4 text-right">Bags</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-hairline/70 text-sm">
                  {filteredVolunteers.map((vol) => (
                    <tr
                      key={vol.id}
                      onClick={() => setSelectedVolunteerId(vol.id)}
                      className="hover:bg-surface-muted/60 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-ink-muted whitespace-nowrap">
                        {vol.id}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink">{vol.name}</div>
                        <div className="text-xs text-ink-subtle truncate max-w-[200px]">
                          {vol.neighborhood}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-ink whitespace-nowrap">
                        {vol.district}
                      </td>
                      <td className="py-3 px-4 text-xs text-ink-muted whitespace-nowrap">
                        {vol.role}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs tabular-nums text-ink">
                          {vol.phone}
                        </div>
                        <div className="text-[11px] text-ink-subtle truncate max-w-[180px]">
                          {vol.email}
                        </div>
                      </td>
                      <td
                        className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${
                          VOL_STATUS_STYLE[vol.status]
                        }`}
                      >
                        {vol.status}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-ink">
                        {vol.drivesJoined}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-ink">
                        {vol.hoursContributed}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-civic font-medium">
                        {vol.bagsCollected}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="text-xs text-ink-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              Showing{' '}
              <span className="font-mono tabular-nums text-ink">
                {filteredVolunteers.length}
              </span>{' '}
              of {volunteers.length} volunteers · Click any row to view full
              profile or update availability.
            </span>
          </div>
        </div>
      )}

      {/* Volunteer Detail Modal */}
      <VolunteerDetailModal
        volunteer={selectedVolunteer}
        onClose={() => setSelectedVolunteerId(null)}
        onUpdateStatus={onUpdateVolunteerStatus}
      />

      {/* Organize a Drive Modal */}
      {driveModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setDriveModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="organize-drive-title"
        >
          <div
            className="w-full max-w-lg bg-surface border border-border-hairline rounded-lg shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between">
              <h2
                id="organize-drive-title"
                className="text-lg font-bold text-ink"
              >
                Organize a Cleanup Drive
              </h2>
              <button
                type="button"
                onClick={() => setDriveModalOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDriveSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Drive Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Bahadurabad Park Morning Sweep"
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    District
                  </label>
                  <select
                    value={district}
                    onChange={(e) =>
                      setDistrict(e.target.value as KarachiDistrict)
                    }
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  >
                    {DISTRICT_LIST.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Organizer / Group
                  </label>
                  <input
                    type="text"
                    required
                    value={organizer}
                    onChange={(e) => setOrganizer(e.target.value)}
                    placeholder="Resident committee or group"
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Meeting Point
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Main Gate, Alamgir Park"
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Time
                  </label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Goal
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={targetVolunteers}
                    onChange={(e) => setTargetVolunteers(Number(e.target.value))}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-civic"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share cleanup scope, meeting instructions, or supplies needed…"
                  className="w-full p-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDriveModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
                >
                  Publish Drive
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Volunteer Modal */}
      {addVolModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setAddVolModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-volunteer-title"
        >
          <div
            className="w-full max-w-lg bg-surface border border-border-hairline rounded-lg shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between">
              <h2
                id="add-volunteer-title"
                className="text-lg font-bold text-ink"
              >
                Register a Volunteer
              </h2>
              <button
                type="button"
                onClick={() => setAddVolModalOpen(false)}
                aria-label="Close modal"
                className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddVolunteerSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={volName}
                    onChange={(e) => setVolName(e.target.value)}
                    placeholder="e.g., Saim Yousuf"
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Role
                  </label>
                  <select
                    value={volRole}
                    onChange={(e) => setVolRole(e.target.value as VolunteerRole)}
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  >
                    {VOLUNTEER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={volEmail}
                    onChange={(e) => setVolEmail(e.target.value)}
                    placeholder="volunteer@example.com"
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={volPhone}
                    onChange={(e) => setVolPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    District
                  </label>
                  <select
                    value={volDistrict}
                    onChange={(e) =>
                      setVolDistrict(e.target.value as KarachiDistrict)
                    }
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  >
                    {DISTRICT_LIST.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Neighborhood
                  </label>
                  <input
                    type="text"
                    required
                    value={volNeighborhood}
                    onChange={(e) => setVolNeighborhood(e.target.value)}
                    placeholder="e.g., Gulshan Block 10"
                    className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1">
                  Assigned Cleanup Drive
                </label>
                <select
                  value={volDrive}
                  onChange={(e) => setVolDrive(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
                >
                  {drives.map((d) => (
                    <option key={d.id} value={d.title}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAddVolModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
                >
                  Save Volunteer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
