import { useMemo, useState } from 'react';
import {
  ArrowUp,
  Bookmark,
  Download,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  DISTRICT_LIST,
  KarachiDistrict,
  ReportCategory,
  ReportPreset,
  ReportStatus,
  SanitationReport,
  Severity,
  STATUS_ORDER,
} from '../types';
import { formatRelativeTime, getStatusColorClasses } from '../data/seedData';
import { ReportImage } from './ReportImage';

interface ReportsPageProps {
  reports: SanitationReport[];
  initialDistrict?: KarachiDistrict | 'All';
  preset?: ReportPreset;
  onChangePreset?: (preset: ReportPreset) => void;
  onSelectReport: (report: SanitationReport) => void;
  onToggleUpvote: (reportId: string) => void;
  onToggleBookmark: (reportId: string) => void;
  onOpenReportModal: () => void;
}

type SortOption = 'upvotes' | 'newest' | 'severity';

const SEVERITY_RANK: Record<Severity, number> = {
  [Severity.Critical]: 4,
  [Severity.High]: 3,
  [Severity.Medium]: 2,
  [Severity.Low]: 1,
};

export function ReportsPage({
  reports,
  initialDistrict = 'All',
  preset = 'all',
  onChangePreset,
  onSelectReport,
  onToggleUpvote,
  onToggleBookmark,
  onOpenReportModal,
}: ReportsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState<KarachiDistrict | 'All'>(
    initialDistrict
  );
  const [categoryFilter, setCategoryFilter] = useState<ReportCategory | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'All'>('All');
  const [sortBy, setSortBy] = useState<SortOption>('upvotes');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports
      .filter((r) => {
        if (preset === 'hazards') {
          const isHazard =
            r.severity === Severity.Critical ||
            r.severity === Severity.High ||
            r.category === ReportCategory.OpenManhole ||
            r.category === ReportCategory.BlockedDrain;
          if (!isHazard || r.status === ReportStatus.Resolved) return false;
        }
        if (preset === 'bookmarked' && !r.bookmarked) return false;
        if (districtFilter !== 'All' && r.district !== districtFilter) return false;
        if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
        if (statusFilter !== 'All' && r.status !== statusFilter) return false;
        if (q) {
          const hay = `${r.id} ${r.title} ${r.neighborhood} ${r.landmark} ${r.district} ${r.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'upvotes') return b.upvotes - a.upvotes;
        if (sortBy === 'newest') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
      });
  }, [reports, preset, searchQuery, districtFilter, categoryFilter, statusFilter, sortBy]);

  const hasFilters =
    preset !== 'all' ||
    searchQuery.trim() !== '' ||
    districtFilter !== 'All' ||
    categoryFilter !== 'All' ||
    statusFilter !== 'All';

  const resetFilters = () => {
    onChangePreset?.('all');
    setSearchQuery('');
    setDistrictFilter('All');
    setCategoryFilter('All');
    setStatusFilter('All');
  };

  const headingTitle =
    preset === 'hazards'
      ? 'Priority Hazards'
      : preset === 'bookmarked'
      ? 'Saved Watchlist'
      : 'Neighborhood Reports';

  const headingSub =
    preset === 'hazards'
      ? 'Active critical, high-severity, open manhole, and blocked storm drain reports.'
      : preset === 'bookmarked'
      ? 'Tickets you bookmarked to monitor closely across updates.'
      : 'Search, filter, save, and upvote sanitation issues documented by Karachi residents.';

  const handleExportCsv = () => {
    const escape = (val: string | number) => {
      const str = String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const headers = [
      'ID',
      'Title',
      'Category',
      'Status',
      'Severity',
      'District',
      'Neighborhood',
      'Landmark',
      'Upvotes',
      'Reported At',
    ];
    const rows = filteredReports.map((r) => [
      escape(r.id),
      escape(r.title),
      escape(r.category),
      escape(r.status),
      escape(r.severity),
      escape(r.district),
      escape(r.neighborhood),
      escape(r.landmark),
      escape(r.upvotes),
      escape(r.createdAt),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saaf-karachi-reports-${preset}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border-hairline">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            {headingTitle}
          </h1>
          <p className="mt-2 text-base text-ink-muted">{headingSub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {filteredReports.length > 0 && (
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
            onClick={onOpenReportModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Report
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-6 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search street, landmark, neighborhood, or ticket ID…"
              aria-label="Search sanitation reports"
              className="w-full h-10 pl-9 pr-3 text-sm bg-surface border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by district"
              value={districtFilter}
              onChange={(e) =>
                setDistrictFilter(e.target.value as KarachiDistrict | 'All')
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
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as ReportCategory | 'All')
              }
              className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
            >
              <option value="All">All categories</option>
              {CATEGORY_LIST.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort reports"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-10 px-3 text-sm bg-surface border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
            >
              <option value="upvotes">Sort: Most upvoted</option>
              <option value="newest">Sort: Newest</option>
              <option value="severity">Sort: Severity</option>
            </select>
          </div>
        </div>

        {/* Status Segmented Controls & View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter by status"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted border border-border-hairline rounded-lg"
            >
              {(['All', ...STATUS_ORDER] as const).map((status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs text-ink-subtle font-mono tabular-nums">
              {filteredReports.length}{' '}
              {filteredReports.length === 1 ? 'result' : 'results'}
            </span>
            <div
              role="group"
              aria-label="Switch layout"
              className="inline-flex items-center gap-1 p-1 bg-surface-muted border border-border-hairline rounded-lg"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                aria-pressed={viewMode === 'table'}
                className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                  viewMode === 'table'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Area */}
      {filteredReports.length === 0 ? (
        <div className="mt-12 bg-surface border border-border-hairline rounded-lg p-12 text-center">
          <h2 className="text-lg font-semibold text-ink">
            No reports match your current filters
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted max-w-md mx-auto">
            Broaden your search term, clear one of the district or category
            filters, or submit a new sanitation issue.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-sm font-medium text-ink bg-surface-muted border border-border-hairline hover:border-civic/60 rounded-md cursor-pointer transition-colors"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={onOpenReportModal}
              className="px-4 py-2 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
            >
              Report an Issue
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReports.map((report) => {
            const statusStyle = getStatusColorClasses(report.status);
            return (
              <article
                key={report.id}
                className="group bg-surface border border-border-hairline rounded-lg overflow-hidden flex flex-col hover:border-civic/60 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onSelectReport(report)}
                  className="block w-full aspect-[4/3] bg-surface-muted overflow-hidden cursor-pointer"
                >
                  <ReportImage
                    src={report.imageUrl}
                    alt={report.imageAlt || report.title}
                    category={report.category}
                    district={report.district}
                    objectPosition={
                      report.category === ReportCategory.BlockedDrain
                        ? 'object-bottom'
                        : 'object-center'
                    }
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
                    <span className={`font-semibold ${statusStyle.text}`}>
                      {report.status}
                    </span>
                    <span className="font-mono tabular-nums">{report.id}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectReport(report)}
                    className="mt-2 text-left text-base font-semibold text-ink leading-snug group-hover:text-civic transition-colors cursor-pointer line-clamp-2"
                  >
                    {report.title}
                  </button>

                  <p className="mt-2 text-xs text-ink-muted line-clamp-2 leading-relaxed">
                    {report.description}
                  </p>

                  <div className="mt-4 pt-3.5 border-t border-border-hairline/70 mt-auto flex items-center justify-between gap-2">
                    <div className="min-w-0 text-xs text-ink-subtle truncate">
                      {report.neighborhood}, {report.district} ·{' '}
                      {formatRelativeTime(report.createdAt)}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(report.id)}
                        aria-label={
                          report.bookmarked ? 'Remove bookmark' : 'Save to watchlist'
                        }
                        aria-pressed={Boolean(report.bookmarked)}
                        className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                          report.bookmarked
                            ? 'bg-civic-soft text-civic'
                            : 'text-ink-subtle hover:text-ink hover:bg-surface-muted'
                        }`}
                      >
                        <Bookmark
                          className="w-3.5 h-3.5"
                          fill={report.bookmarked ? 'currentColor' : 'none'}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleUpvote(report.id)}
                        aria-pressed={Boolean(report.hasUpvoted)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md shrink-0 cursor-pointer transition-colors ${
                          report.hasUpvoted
                            ? 'bg-civic text-white dark:text-[#101013]'
                            : 'bg-surface-muted text-ink hover:bg-civic-soft hover:text-civic'
                        }`}
                      >
                        <ArrowUp className="w-3 h-3" />
                        <span className="font-mono tabular-nums">
                          {report.upvotes}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 bg-surface border border-border-hairline rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-border-hairline text-xs font-medium text-ink-subtle">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Issue &amp; Location</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">District</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Upvotes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline/70 text-sm">
              {filteredReports.map((report) => {
                const statusStyle = getStatusColorClasses(report.status);
                return (
                  <tr
                    key={report.id}
                    className="hover:bg-surface-muted/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-ink-muted whitespace-nowrap">
                      {report.id}
                    </td>
                    <td className="py-3 px-4 max-w-[320px]">
                      <button
                        type="button"
                        onClick={() => onSelectReport(report)}
                        className="text-left font-medium text-ink hover:text-civic cursor-pointer line-clamp-1"
                      >
                        {report.title}
                      </button>
                      <div className="text-xs text-ink-subtle truncate">
                        {report.neighborhood} ·{' '}
                        {formatRelativeTime(report.createdAt)}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-ink-muted whitespace-nowrap">
                      {report.category}
                    </td>
                    <td className="py-3 px-4 text-xs text-ink whitespace-nowrap">
                      {report.district}
                    </td>
                    <td className="py-3 px-4 text-xs text-ink-muted whitespace-nowrap">
                      {report.severity}
                    </td>
                    <td
                      className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${statusStyle.text}`}
                    >
                      {report.status}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(report.id)}
                          aria-label={
                            report.bookmarked ? 'Remove bookmark' : 'Save to watchlist'
                          }
                          aria-pressed={Boolean(report.bookmarked)}
                          className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                            report.bookmarked
                              ? 'bg-civic-soft text-civic'
                              : 'text-ink-subtle hover:text-ink hover:bg-surface-muted'
                          }`}
                        >
                          <Bookmark
                            className="w-3.5 h-3.5"
                            fill={report.bookmarked ? 'currentColor' : 'none'}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleUpvote(report.id)}
                          aria-pressed={Boolean(report.hasUpvoted)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                            report.hasUpvoted
                              ? 'bg-civic text-white dark:text-[#101013]'
                              : 'bg-surface-muted text-ink hover:bg-civic-soft hover:text-civic'
                          }`}
                        >
                          <ArrowUp className="w-3 h-3" />
                          <span className="font-mono tabular-nums">
                            {report.upvotes}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
