import type { ReactNode } from 'react';

type P = { className?: string };

function Svg({ children, className, filled }: { children: ReactNode; className?: string; filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      className={className ?? 'h-4 w-4'}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconSearch = ({ className }: P) => (
  <Svg className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-4-4" />
  </Svg>
);
export const IconBookmark = ({ className, filled }: P & { filled?: boolean }) => (
  <Svg className={className} filled={filled}>
    <path d="M6 3h12v18l-6-4-6 4z" />
  </Svg>
);
export const IconClose = ({ className }: P) => (
  <Svg className={className}>
    <path d="M5 5l14 14M19 5L5 19" />
  </Svg>
);
export const IconArrow = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 12h16M14 6l6 6-6 6" />
  </Svg>
);
export const IconFlag = ({ className }: P) => (
  <Svg className={className}>
    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
  </Svg>
);
export const IconThumb = ({ className, filled }: P & { filled?: boolean }) => (
  <Svg className={className} filled={filled}>
    <path d="M7 11v9H4v-9h3zm0 0l4-8c1.5 0 2.5 1 2.5 2.5V9h5a2 2 0 012 2.3l-1.2 7A2 2 0 0117.3 20H7" />
  </Svg>
);
export const IconCheck = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 12l5 5L20 6" />
  </Svg>
);
export const IconLock = ({ className }: P) => (
  <Svg className={className}>
    <rect x="5" y="11" width="14" height="10" />
    <path d="M8 11V7a4 4 0 018 0v4" />
  </Svg>
);
export const IconPlus = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);
export const IconEdit = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
  </Svg>
);
export const IconTrash = ({ className }: P) => (
  <Svg className={className}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </Svg>
);
export const IconShield = ({ className }: P) => (
  <Svg className={className}>
    <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
    <path d="M8.5 12l2.5 2.5 4.5-5" />
  </Svg>
);
