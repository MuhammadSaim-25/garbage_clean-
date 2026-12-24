import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeAlt: string;
  afterAlt: string;
  heightClass?: string;
}

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Before',
  afterLabel = 'After',
  beforeAlt,
  afterAlt,
  heightClass = 'aspect-[16/10]',
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border border-border-hairline bg-surface-muted select-none ${heightClass}`}
    >
      {/* After (clean base layer) */}
      <img
        src={afterSrc}
        alt={afterAlt}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      {/* Before (clipped overlay) */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={beforeSrc}
          alt={beforeAlt}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      {/* Labels */}
      <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold bg-black/70 text-white rounded-sm pointer-events-none">
        {beforeLabel}
      </span>
      <span className="absolute top-3 right-3 px-2.5 py-1 text-[11px] font-semibold bg-[#0F766E]/90 text-white rounded-sm pointer-events-none">
        {afterLabel}
      </span>

      {/* Divider line & handle */}
      <div
        className="absolute top-0 bottom-0 w-[2px] bg-white shadow-md pointer-events-none"
        style={{ left: `${position}%`, transform: 'translateX(-1px)' }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white text-[#18181B] shadow-lg flex items-center justify-center border border-black/10">
          <MoveHorizontal className="w-4 h-4" />
        </div>
      </div>

      {/* Accessible keyboard & pointer range control */}
      <input
        type="range"
        min={5}
        max={95}
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        aria-label="Compare before and after cleanup photo"
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize m-0"
      />
    </div>
  );
}
