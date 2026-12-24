interface SaafKarachiLogoProps {
  size?: number;
  className?: string;
}

/**
 * Geometric civic brand mark for Saaf Karachi:
 * Combines a Karachi coastal wave crest, a heritage arch silhouette,
 * and a fresh leaf sweep inside a warm terracotta rounded emblem.
 */
export function SaafKarachiLogo({
  size = 32,
  className = '',
}: SaafKarachiLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="40" height="40" rx="10" fill="#C2410C" />
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="9"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
      />
      {/* Stylized Karachi arch + clean rising leaf */}
      <path
        d="M20 7.5C15.5 11.4 13.5 15.8 14.5 20.5C15.3 23.6 17.5 25.4 20 26C22.5 25.4 24.7 23.6 25.5 20.5C26.5 15.8 24.5 11.4 20 7.5Z"
        fill="#FFFFFF"
      />
      {/* Inner central vein / teal clean spark */}
      <path
        d="M20 12.5V24"
        stroke="#0F766E"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M20 18.5L22.8 15.8"
        stroke="#0F766E"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Arabian Sea shoreline wave accent */}
      <path
        d="M9.5 29.2C12.2 26.8 15.2 26.8 17.8 29.2C20.4 31.6 23.4 31.6 26 29.2C27.6 27.7 29.2 27.4 30.5 28.2"
        stroke="#99F6E4"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
