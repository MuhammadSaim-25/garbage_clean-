import { useState } from 'react';
import {
  AlertTriangle,
  Droplets,
  MapPin,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ReportCategory } from '../types';

interface ReportImageProps {
  src?: string;
  alt: string;
  category?: ReportCategory | string;
  district?: string;
  className?: string;
  objectPosition?: string;
}

function getCategoryFallbackIcon(category?: ReportCategory | string) {
  switch (category) {
    case ReportCategory.OpenManhole:
      return AlertTriangle;
    case ReportCategory.SewerageOverflow:
    case ReportCategory.BlockedDrain:
      return Droplets;
    case ReportCategory.StreetSweeping:
      return Sparkles;
    case ReportCategory.SolidWaste:
    case ReportCategory.IllegalDumping:
      return Trash2;
    default:
      return MapPin;
  }
}

export function ReportImage({
  src,
  alt,
  category,
  district,
  className = '',
  objectPosition = 'object-center',
}: ReportImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const Icon = getCategoryFallbackIcon(category);
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-surface-muted text-ink-muted select-none overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(var(--sk-border) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
        <div className="relative flex flex-col items-center gap-2 px-4 text-center">
          <Icon className="w-6 h-6 text-civic/80" strokeWidth={1.6} />
          <span className="text-xs font-medium text-ink-muted">
            {category || 'Site documentation'}
          </span>
          {district && (
            <span className="text-[11px] text-ink-subtle">{district} District</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${objectPosition} ${className}`}
      loading="lazy"
    />
  );
}
