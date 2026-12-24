import { useEffect, useState } from 'react';
import { Award, Calendar, Check, Download, Mail, MapPin, Phone, X } from 'lucide-react';
import { Volunteer, VolunteerStatus } from '../types';
import { formatShortDate } from '../data/seedData';
import { downloadVolunteerCertificate } from '../utils/certificate';

interface VolunteerDetailModalProps {
  volunteer: Volunteer | null;
  onClose: () => void;
  onUpdateStatus: (volunteerId: string, status: VolunteerStatus) => void;
}

const STATUS_STYLE: Record<VolunteerStatus, string> = {
  [VolunteerStatus.Active]: 'text-civic',
  [VolunteerStatus.Scheduled]: 'text-[#B45309] dark:text-[#FBBF24]',
  [VolunteerStatus.Completed]: 'text-[#1D5E96] dark:text-[#60A5FA]',
};

export function VolunteerDetailModal({
  volunteer,
  onClose,
  onUpdateStatus,
}: VolunteerDetailModalProps) {
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    setDownloaded(false);
  }, [volunteer?.id]);

  useEffect(() => {
    if (!volunteer) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [volunteer, onClose]);

  if (!volunteer) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="volunteer-detail-title"
    >
      <div
        className="w-full max-w-lg bg-surface border border-border-hairline rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-ink-subtle">
            <span className="font-mono text-ink font-medium">
              {volunteer.id}
            </span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold ${STATUS_STYLE[volunteer.status]}`}>
              {volunteer.status}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close volunteer details"
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <h2
              id="volunteer-detail-title"
              className="text-2xl font-bold tracking-tight text-ink"
            >
              {volunteer.name}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {volunteer.role} · {volunteer.neighborhood}, {volunteer.district}{' '}
              District
            </p>
          </div>

          <div className="grid grid-cols-3 divide-x divide-border-hairline border border-border-hairline rounded-lg bg-canvas">
            <div className="p-4">
              <div className="text-[11px] text-ink-subtle">Drives</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-ink">
                {volunteer.drivesJoined}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] text-ink-subtle">Hours</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-civic">
                {volunteer.hoursContributed}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] text-ink-subtle">Bags</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-sandstone">
                {volunteer.bagsCollected}
              </div>
            </div>
          </div>

          <div className="space-y-3 text-sm border-t border-border-hairline pt-5">
            <div className="flex items-center gap-3 text-ink-muted">
              <Mail className="w-4 h-4 text-ink-subtle shrink-0" />
              <span className="truncate">{volunteer.email}</span>
            </div>
            <div className="flex items-center gap-3 text-ink-muted">
              <Phone className="w-4 h-4 text-ink-subtle shrink-0" />
              <span className="font-mono tabular-nums">{volunteer.phone}</span>
            </div>
            <div className="flex items-center gap-3 text-ink-muted">
              <MapPin className="w-4 h-4 text-ink-subtle shrink-0" />
              <span>Assigned drive: {volunteer.assignedDrive}</span>
            </div>
            <div className="flex items-center gap-3 text-ink-muted">
              <Calendar className="w-4 h-4 text-ink-subtle shrink-0" />
              <span>Member since {formatShortDate(volunteer.joinedDate)}</span>
            </div>
          </div>

          <div className="border-t border-border-hairline pt-5">
            <div className="text-xs font-medium text-ink mb-2">
              Availability Status
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  VolunteerStatus.Active,
                  VolunteerStatus.Scheduled,
                  VolunteerStatus.Completed,
                ] as VolunteerStatus[]
              ).map((st) => {
                const isSelected = volunteer.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateStatus(volunteer.id, st)}
                    className={`py-2 px-3 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-civic bg-civic-soft text-civic'
                        : 'border-border-hairline bg-surface text-ink-muted hover:text-ink hover:bg-surface-muted'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="border-t border-border-hairline pt-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <Award className="w-4 h-4 text-civic shrink-0" />
              <span>Appreciation Certificate (PNG)</span>
            </div>
            <button
              type="button"
              onClick={() => {
                downloadVolunteerCertificate(volunteer);
                setDownloaded(true);
                window.setTimeout(() => setDownloaded(false), 2600);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white dark:text-[#101013] bg-civic hover:bg-civic-hover rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              {downloaded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Downloaded
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  Download Certificate
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
