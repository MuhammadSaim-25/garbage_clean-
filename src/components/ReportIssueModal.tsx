import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  DISTRICT_LIST,
  KarachiDistrict,
  ReportCategory,
  SanitationReport,
  Severity,
  SEVERITY_LIST,
  STATUS_ORDER,
} from '../types';
import { DISTRICT_META } from '../data/seedData';

interface NewReportPayload {
  title: string;
  description: string;
  category: ReportCategory;
  severity: Severity;
  district: KarachiDistrict;
  neighborhood: string;
  landmark: string;
  reporterName: string;
  imageUrl?: string;
}

interface ReportIssueModalProps {
  isOpen: boolean;
  defaultDistrict?: KarachiDistrict;
  defaultReporterName?: string;
  onClose: () => void;
  onSubmit: (payload: NewReportPayload) => SanitationReport;
  onTrackReport?: (report: SanitationReport) => void;
  onViewOnMap?: (report: SanitationReport) => void;
}

export function ReportIssueModal({
  isOpen,
  defaultDistrict = KarachiDistrict.South,
  defaultReporterName = '',
  onClose,
  onSubmit,
  onTrackReport,
  onViewOnMap,
}: ReportIssueModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ReportCategory>(ReportCategory.SolidWaste);
  const [severity, setSeverity] = useState<Severity>(Severity.Medium);
  const [district, setDistrict] = useState<KarachiDistrict>(defaultDistrict);
  const [neighborhood, setNeighborhood] = useState('');
  const [landmark, setLandmark] = useState('');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState(defaultReporterName);
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
  const [submittedReport, setSubmittedReport] = useState<SanitationReport | null>(
    null
  );
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    setDistrict(defaultDistrict);
    setReporterName(defaultReporterName);
    if (isOpen) {
      setSubmittedReport(null);
      setCopiedId(false);
    }
  }, [defaultDistrict, defaultReporterName, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyTrackingId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = id;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 2000);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !neighborhood.trim() || !description.trim()) return;
    const created = onSubmit({
      title: title.trim(),
      description: description.trim(),
      category,
      severity,
      district,
      neighborhood: neighborhood.trim(),
      landmark: landmark.trim() || neighborhood.trim(),
      reporterName: reporterName.trim() || defaultReporterName || 'Anonymous Resident',
      imageUrl: imagePreview,
    });
    setTitle('');
    setNeighborhood('');
    setLandmark('');
    setDescription('');
    setImagePreview(undefined);
    setSeverity(Severity.Medium);
    setSubmittedReport(created);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-issue-modal-title"
    >
      <div
        className="w-full max-w-xl max-h-[90vh] bg-surface border border-border-hairline rounded-lg shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between shrink-0">
          <div>
            <h2
              id="report-issue-modal-title"
              className="text-lg font-bold text-ink"
            >
              {submittedReport
                ? 'Report Submitted — Save Your Tracking ID'
                : 'Report a Sanitation Issue'}
            </h2>
            <p className="text-xs text-ink-subtle">
              {submittedReport
                ? 'Use this ID anytime to check live status & crew dispatch updates.'
                : 'Creates a trackable ticket pinned to the Karachi map.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedReport ? (
          <div className="p-6 overflow-y-auto space-y-5">
            <div className="p-5 rounded-lg bg-civic-soft/70 border border-civic/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-civic text-white dark:text-[#101013] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-civic">
                    Tracking ID Generated
                  </div>
                  <div className="mt-0.5 text-2xl font-bold font-mono tracking-tight text-ink">
                    {submittedReport.id}
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {submittedReport.neighborhood}, {submittedReport.district} District
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyTrackingId(submittedReport.id)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-surface border border-border-hairline text-ink hover:border-civic cursor-pointer transition-colors shrink-0"
              >
                {copiedId ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-civic" />
                    Copied ID
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy ID
                  </>
                )}
              </button>
            </div>

            <div>
              <h3 className="text-sm font-bold text-ink leading-snug">
                {submittedReport.title}
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                <span>{submittedReport.category}</span>
                <span>·</span>
                <span>Severity: {submittedReport.severity}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-sandstone" />
                  Est. response ~{DISTRICT_META[submittedReport.district].avgResponseHours}h
                </span>
              </div>
            </div>

            {/* Mini 4-step live status bar */}
            <div className="p-4 rounded-lg bg-canvas border border-border-hairline">
              <div className="text-xs font-semibold text-ink mb-3">
                Tracking Status (Step 1 of 4)
              </div>
              <div className="grid grid-cols-4 gap-2">
                {STATUS_ORDER.map((step, idx) => (
                  <div key={step} className="text-center">
                    <div
                      className={`h-1.5 rounded-full mb-2 ${
                        idx === 0 ? 'bg-civic' : 'bg-border-hairline'
                      }`}
                    />
                    <div
                      className={`text-[11px] font-medium ${
                        idx === 0 ? 'text-civic font-bold' : 'text-ink-subtle'
                      }`}
                    >
                      {step}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                Done
              </button>
              {onViewOnMap && (
                <button
                  type="button"
                  onClick={() => {
                    const target = submittedReport;
                    onClose();
                    onViewOnMap(target);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-ink bg-surface-muted border border-border-hairline hover:border-civic rounded-md cursor-pointer transition-colors"
                >
                  <MapPin className="w-4 h-4 text-civic" />
                  View on Map
                </button>
              )}
              {onTrackReport && (
                <button
                  type="button"
                  onClick={() => {
                    const target = submittedReport;
                    onClose();
                    onTrackReport(target);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
                >
                  Track This Report
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          <div>
            <label
              htmlFor="issue-title"
              className="block text-xs font-medium text-ink mb-1"
            >
              Issue Summary
            </label>
            <input
              id="issue-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Overflowing trash skip outside Tariq Road lane"
              className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="issue-category"
                className="block text-xs font-medium text-ink mb-1"
              >
                Category
              </label>
              <select
                id="issue-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ReportCategory)}
                className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
              >
                {CATEGORY_LIST.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="issue-severity"
                className="block text-xs font-medium text-ink mb-1"
              >
                Severity
              </label>
              <select
                id="issue-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as Severity)}
                className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink focus:outline-none focus:ring-2 focus:ring-civic"
              >
                {SEVERITY_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="issue-district"
                className="block text-xs font-medium text-ink mb-1"
              >
                District
              </label>
              <select
                id="issue-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value as KarachiDistrict)}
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
              <label
                htmlFor="issue-neighborhood"
                className="block text-xs font-medium text-ink mb-1"
              >
                Neighborhood / Block
              </label>
              <input
                id="issue-neighborhood"
                type="text"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="e.g., Clifton Block 5"
                className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="issue-landmark"
              className="block text-xs font-medium text-ink mb-1"
            >
              Nearest Landmark
            </label>
            <input
              id="issue-landmark"
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g., Opposite Boat Basin food street entrance"
              className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
            />
          </div>

          <div>
            <label
              htmlFor="issue-description"
              className="block text-xs font-medium text-ink mb-1"
            >
              Description
            </label>
            <textarea
              id="issue-description"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe how long the issue has persisted and any safety impact…"
              className="w-full p-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-ink mb-1">
              Site Photograph (optional)
            </span>
            {imagePreview ? (
              <div className="relative rounded-md overflow-hidden border border-border-hairline aspect-[16/9] bg-surface-muted">
                <img
                  src={imagePreview}
                  alt="Uploaded issue preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImagePreview(undefined)}
                  className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-surface/95 text-[#B91C1C] dark:text-[#F87171] rounded-md shadow-xs cursor-pointer hover:bg-surface"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-1.5 py-6 px-4 border border-dashed border-border-hairline rounded-md bg-canvas hover:bg-surface-muted transition-colors cursor-pointer text-center">
                <Upload className="w-5 h-5 text-ink-muted" />
                <span className="text-xs font-medium text-ink">
                  Upload a street photo from your device
                </span>
                <span className="text-[11px] text-ink-subtle">
                  JPG, PNG, or WebP
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          <div>
            <label
              htmlFor="issue-reporter"
              className="block text-xs font-medium text-ink mb-1"
            >
              Reporter Name
            </label>
            <input
              id="issue-reporter"
              type="text"
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              placeholder="Leave blank to post anonymously"
              className="w-full h-10 px-3 text-sm bg-canvas border border-border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-civic"
            />
          </div>

          <div className="pt-4 border-t border-border-hairline/70 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors"
            >
              Submit Report
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
