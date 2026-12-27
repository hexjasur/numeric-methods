import type { SVGProps } from 'react';
import type { MethodCategory } from '@/lib/methods';

// Monoline icons drawn with currentColor so they follow the text color in light and dark themes.
const PATHS: Record<MethodCategory, React.ReactNode> = {
  equations: (
    <>
      <path d="M3 17h18" />
      <path d="M4 7c3 0 4 10 7 10s3-6 5-6 2 2 5 2" />
      <circle cx="11" cy="17" r="1.6" fill="currentColor" stroke="none" />
    </>
  ),
  linear: (
    <>
      <rect x="3" y="3" width="6" height="6" rx="1.2" />
      <rect x="9" y="9" width="6" height="6" rx="1.2" />
      <rect x="15" y="15" width="6" height="6" rx="1.2" />
      <path d="M9 3h6v6" opacity=".45" />
    </>
  ),
  interpolation: (
    <>
      <path d="M3 17c4-7 7 4 10-2s5-6 8-4" />
      <circle cx="6" cy="12" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="13" cy="8" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="20" cy="7" r="1.8" fill="currentColor" stroke="none" />
    </>
  ),
  quadrature: (
    <>
      <path d="M3 20h18" />
      <path d="M3 18c4-10 8-10 12-10s6 6 6 12" />
      <path d="M8 19v-6M12 19v-8M16 19v-4" opacity=".5" />
    </>
  ),
  eigen: (
    <>
      <path d="M4 20L19 5M13 5h6v6" />
      <path d="M4 20l6-1.5" opacity=".45" />
      <path d="M4 4v16h16" opacity=".45" />
    </>
  ),
  odes: (
    <>
      <path d="M3 17c5-1 6-9 12-9" />
      <path d="M15 8l4 0M17 6l2 2-2 2" />
      <path d="M4 20l3-3M10 20l5-5" opacity=".4" />
    </>
  ),
  integral: (
    <>
      <path d="M12 4c-2.5 0-2.5 3-2.5 8s0 8-2.5 8" />
      <path d="M14 9h6M14 14h4" opacity=".45" />
    </>
  ),
  pdes: (
    <>
      <path d="M4 4v16h16" />
      <path d="M9 15h11M9 9h11M9 4v11M14.5 4v11M20 4v11" opacity=".45" />
      <circle cx="14.5" cy="9" r="2" fill="currentColor" stroke="none" />
    </>
  ),
};

export function CategoryIcon({ id, ...props }: { id: MethodCategory } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {PATHS[id]}
    </svg>
  );
}
