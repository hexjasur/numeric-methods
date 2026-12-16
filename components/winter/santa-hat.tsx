// Small Santa hat for winter-season branding. Decorative only.
export function SantaHat({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 16"
      aria-hidden
      focusable="false"
      className={`pointer-events-none absolute w-[22px] h-auto ${className}`}
    >
      <path d="M2 12 C6 6 12 3 17 1 L19 3 C17 6 19 9 22 12 Z" fill="#dc2626" />
      <rect x="1" y="11" width="22" height="4.5" rx="2.2" fill="#ffffff" />
      <circle cx="18.5" cy="2" r="2.3" fill="#ffffff" />
    </svg>
  );
}
