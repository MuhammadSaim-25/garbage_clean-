import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowUp,
  Bookmark,
  Check,
  MapPin,
  MessageSquare,
  Route,
  Send,
  Share2,
  X,
} from 'lucide-react';
import {
  ReportCategory,
  ReportStatus,
  SanitationReport,
  STATUS_ORDER,
} from '../types';
import {
  formatRelativeTime,
  formatShortDate,
  getStatusColorClasses,
} from '../data/seedData';
import { ReportImage } from './ReportImage';

interface ReportDetailModalProps {
  report: SanitationReport | null;
  defaultAuthor?: string;
  onClose: () => void;
  onToggleUpvote: (reportId: string) => void;
  onToggleBookmark?: (reportId: string) => void;
  onUpdateStatus: (reportId: string, newStatus: ReportStatus) => void;
  onAddComment: (reportId: string, author: string, text: string) => void;
  onTrackReport?: (report: SanitationReport) => void;
}

export function ReportDetailModal({
  report,
  defaultAuthor = '',
  onClose,
  onToggleUpvote,
  onToggleBookmark,
  onUpdateStatus,
  onAddComment,
  onTrackReport,
}: ReportDetailModalProps) {
  const [commentAuthor, setCommentAuthor] = useState(defaultAuthor);
  const [commentText, setCommentText] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    setCommentAuthor(defaultAuthor);
    setCopiedSummary(false);
  }, [defaultAuthor, report?.id]);

  useEffect(() => {
    if (!report) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [report, onClose]);

  if (!report) return null;

  const statusIndex = STATUS_ORDER.indexOf(report.status);
  const statusStyle = getStatusColorClasses(report.status);

  const handleCommentSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onAddComment(
      report.id,
      commentAuthor.trim() || defaultAuthor || 'Karachi Resident',
      trimmed
    );
    setCommentText('');
  };

  const handleCopySummary = async () => {
    const summary = [
      `Saaf Karachi Report · ${report.id}`,
      `${report.title}`,
      `Status: ${report.status} | Severity: ${report.severity}`,
      `Category: ${report.category}`,
      `Location: ${report.neighborhood}, ${report.district} District (${report.landmark})`,
      `Upvotes: ${report.upvotes}`,
      `Details: ${report.description}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = summary;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 2400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-detail-title"
    >
      <div
        className="w-full max-w-2xl h-full bg-surface border-l border-border-hairline shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs text-ink-subtle">
            <span className="font-mono font-medium text-ink">{report.id}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold ${statusStyle.text}`}>
              {report.status}
            </span>
            <span aria-hidden="true">·</span>
            <span>{report.category}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onTrackReport && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTrackReport(report);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-civic bg-civic-soft hover:opacity-90 rounded-md cursor-pointer transition-opacity"
              >
                <Route className="w-3.5 h-3.5" />
                Track
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report details"
              className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="aspect-[16/9] w-full bg-surface-muted">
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
            />
          </div>

          <div className="p-6 space-y-8">
            <div>
              <h2
                id="report-detail-title"
                className="text-2xl font-bold tracking-tight text-ink leading-snug"
              >
                {report.title}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-civic" />
                  {report.neighborhood}, {report.district} District
                </span>
                <span className="text-border-hairline">|</span>
                <span>{report.landmark}</span>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border-hairline/70">
                <div className="text-xs text-ink-subtle">
                  Reported by{' '}
                  <span className="text-ink font-medium">
                    {report.reporterName}
                  </span>{' '}
                  · {formatShortDate(report.createdAt)} · Severity:{' '}
                  <span className="text-ink font-medium">{report.severity}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySummary}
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
                        Share
                      </>
                    )}
                  </button>
                  {onToggleBookmark && (
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(report.id)}
                      aria-pressed={Boolean(report.bookmarked)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                        report.bookmarked
                          ? 'border-civic bg-civic-soft text-civic'
                          : 'border-border-hairline bg-surface-muted text-ink-muted hover:text-ink'
                      }`}
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        fill={report.bookmarked ? 'currentColor' : 'none'}
                      />
                      {report.bookmarked ? 'Saved' : 'Save'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleUpvote(report.id)}
                    aria-pressed={Boolean(report.hasUpvoted)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                      report.hasUpvoted
                        ? 'bg-civic text-white dark:text-[#101013]'
                        : 'bg-surface-muted text-ink hover:bg-civic-soft hover:text-civic'
                    }`}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    {report.hasUpvoted ? 'Upvoted' : 'Upvote'} ·{' '}
                    <span className="font-mono tabular-nums">
                      {report.upvotes}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-ink">
                Street-level observation
              </h3>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                {report.description}
              </p>
            </div>

            <div className="pt-6 border-t border-border-hairline">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-ink">
                  Resolution Status
                </h3>
                <span className="text-xs text-ink-subtle">
                  Updated {formatRelativeTime(report.updatedAt)}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2">
                {STATUS_ORDER.map((step, idx) => {
                  const isCompleted = idx <= statusIndex;
                  const isCurrent = idx === statusIndex;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => onUpdateStatus(report.id, step)}
                      className={`flex flex-col items-start p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                        isCurrent
                          ? 'border-civic bg-civic-soft'
                          : isCompleted
                          ? 'border-civic/40 bg-surface-muted'
                          : 'border-border-hairline bg-surface hover:bg-surface-muted/70'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="font-mono text-[10px] text-ink-subtle">
                          0{idx + 1}
                        </span>
                        {isCompleted && (
                          <Check className="w-3.5 h-3.5 text-civic" />
                        )}
                      </div>
                      <span
                        className={`mt-1 text-xs font-medium ${
                          isCompleted ? 'text-ink' : 'text-ink-subtle'
                        }`}
                      >
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>

              <ul className="mt-5 space-y-3">
                {[...report.history].reverse().map((entry, idx) => (
                  <li
                    key={`${entry.status}-${idx}`}
                    className="flex items-start justify-between gap-4 text-xs pb-3 border-b border-border-hairline/70 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <span
                        className={`font-semibold ${
                          getStatusColorClasses(entry.status).text
                        }`}
                      >
                        {entry.status}
                      </span>
                      <span className="text-ink-muted ml-2">{entry.note}</span>
                    </div>
                    <span className="font-mono text-ink-subtle whitespace-nowrap shrink-0">
                      {formatRelativeTime(entry.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-6 border-t border-border-hairline">
              <h3 className="text-sm font-semibold text-ink inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-ink-subtle" />
                Community Updates ({report.comments.length})
              </h3>

              <div className="mt-4 space-y-4">
                {report.comments.length === 0 ? (
                  <p className="text-xs text-ink-subtle">
                    No neighborhood updates yet. Share a ground check below.
                  </p>
                ) : (
                  report.comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="pb-4 border-b border-border-hairline/70 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-ink">
                          {comment.author}
                          {comment.role && (
                            <span className="ml-2 font-normal text-civic">
                              · {comment.role}
                            </span>
                          )}
                        </span>
                        <span className="text-ink-subtle font-mono">
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
                        {comment.text}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleCommentSubmit} className="mt-5 space-y-3">
                <input
                  type="text"
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  placeholder="Your name (optional)"
                  aria-label="Your name"
                  className="w-full h-9 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                />
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a street-level verification or cleanup update…"
                  aria-label="Comment text"
                  required
                  className="w-full p-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-canvas bg-ink hover:bg-civic hover:text-white dark:hover:text-[#101013] rounded-md cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Post Update
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
