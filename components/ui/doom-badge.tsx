/** Fixed values, so the server and the browser draw the same sparks. */
const SPARKS = Array.from({ length: 34 }, (_, k): React.CSSProperties => {
  const angle = (k / 34) * Math.PI * 2;
  const reach = 34 + ((k * 7) % 5) * 14;
  return {
    left: `${(k * 41 + 7) % 100}%`,
    top: `${(k * 29 + 11) % 100}%`,
    width: 3 + (k % 3) * 2,
    height: 3 + (k % 3) * 2,
    animationDelay: `${(k % 6) * 0.06}s`,
    '--x': `${Math.round(Math.cos(angle) * reach * 1.6)}px`,
    '--y': `${Math.round(Math.sin(angle) * reach)}px`,
  } as React.CSSProperties;
});

/** A green label that glows and now and then scatters into sparks. */
export function DoomBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="doom-badge relative inline-block rounded bg-[#1f5c38] px-1.5 py-0.5 text-[#eef7f0]">
      {children}
      <span className="pointer-events-none absolute inset-0 select-none" aria-hidden>
        {SPARKS.map((style, index) => (
          <i key={index} className="doom-spark absolute rounded-[1px] bg-[#5dff8f] opacity-0" style={style} />
        ))}
      </span>
    </span>
  );
}
