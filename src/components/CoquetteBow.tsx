import React from 'react';

interface CoquetteBowProps {
  className?: string;
  invert?: boolean;
}

/** Crisp monochrome satin ribbon bow inspired by the B&W Cat Daily Planner theme. */
export function CoquetteBow({ className = 'w-6 h-5', invert = false }: CoquetteBowProps) {
  const fill = invert ? '#F5F5F2' : '#181818';
  const hi = invert ? 'rgba(24,24,24,0.22)' : 'rgba(255,255,255,0.28)';
  const stroke = invert ? '#1E1E20' : '#0B0B0B';

  return (
    <svg
      viewBox="0 0 64 48"
      fill="none"
      aria-hidden="true"
      className={`cat-bow-svg pointer-events-none select-none ${className}`}
    >
      <path
        d="M29 22 C23 30 16 38 10 45 L18 42 L20 46 C24 39 28 31 31 24 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M35 22 C41 30 48 38 54 45 L46 42 L44 46 C40 39 36 31 33 24 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M29 20 C21 10 7 6 5 16 C4 24 14 27 29 22 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
      />
      <path
        d="M24 18 C18 12 10 11 9 16 C9 20 15 21 24 19"
        stroke={hi}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M35 20 C43 10 57 6 59 16 C60 24 50 27 35 22 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
      />
      <path
        d="M40 18 C46 12 54 11 55 16 C55 20 49 21 40 19"
        stroke={hi}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <rect
        x="27"
        y="15"
        width="10"
        height="11"
        rx="4"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** Tiny ink paw print stamp for catty card borders & dividers. */
export function PawPrint({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={`pointer-events-none select-none shrink-0 ${className}`}
    >
      <ellipse cx="6.2" cy="9.2" rx="2.1" ry="2.6" transform="rotate(-18 6.2 9.2)" />
      <ellipse cx="10.2" cy="6.2" rx="2" ry="2.7" transform="rotate(-6 10.2 6.2)" />
      <ellipse cx="14.5" cy="6.4" rx="2" ry="2.7" transform="rotate(8 14.5 6.4)" />
      <ellipse cx="18.2" cy="9.6" rx="2.1" ry="2.5" transform="rotate(20 18.2 9.6)" />
      <path d="M12 11.4c-3.1 0-5.4 2.3-5.4 4.8 0 1.8 1.2 3.1 2.7 3.1 1 0 1.8-.4 2.7-.4s1.7.4 2.7.4c1.5 0 2.7-1.3 2.7-3.1 0-2.5-2.3-4.8-5.4-4.8z" />
    </svg>
  );
}

/** Cute little hollow star doodle matching the weekly cat planner sheet. */
export function CatStar({ className = 'w-3 h-3', filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`pointer-events-none select-none shrink-0 ${className}`}
    >
      <path d="M12 2.8l2.5 5.4 5.9.7-4.4 4.1 1.1 5.9L12 16l-5.1 2.9 1.1-5.9L3.6 8.9l5.9-.7L12 2.8z" />
    </svg>
  );
}
