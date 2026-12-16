// A curve that draws itself while work is in progress. Motion is handled by the
// .ps-curve-draw keyframes in globals.css, which respect the reduce-motion setting.
export function CurveLoader({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 80"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      className={className}
      role="status"
      aria-label="Loading"
    >
      <path d="M4 60 C40 60 60 8 96 40 S150 70 176 30 S214 14 236 18" pathLength={1} className="ps-curve-draw" />
      <path d="M4 60 C40 60 60 8 96 40 S150 70 176 30 S214 14 236 18" pathLength={1} className="ps-curve-track" opacity={0.15} />
    </svg>
  );
}
