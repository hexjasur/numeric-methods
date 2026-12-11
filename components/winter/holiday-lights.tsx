'use client';

const BULBS = 15;
const STRING_H = 40;
const SAG_START = 4;
const SAG_DEPTH = 56;
const COLORS = ['#ffb020', '#ff4d2e', '#2ee6d6', '#9be15d', '#ff6fb1', '#8c9cff'];

/** y of the string at parameter t (0..1). Matches the quadratic path below. */
function stringY(t: number): number {
  return SAG_START + SAG_DEPTH * t * (1 - t);
}

/**
 * Strand of glowing bulbs hanging from a sagging wire. Each bulb has its own
 * twinkle timing and a soft halo, so the strand looks lit rather than painted.
 */
export function HolidayLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[34] overflow-visible"
      style={{ height: STRING_H }}
    >
      <svg
        className="absolute inset-0 h-full w-full overflow-visible"
        viewBox={`0 0 1000 ${STRING_H}`}
        preserveAspectRatio="none"
      >
        <path
          d={`M0 ${SAG_START} Q500 ${SAG_START + SAG_DEPTH * 1} 1000 ${SAG_START}`}
          fill="none"
          stroke="color-mix(in srgb, var(--ink) 30%, transparent)"
          strokeWidth={1.2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {Array.from({ length: BULBS }, (_, i) => {
        const t = (i + 0.5) / BULBS;
        const color = COLORS[i % COLORS.length];
        const y = stringY(t);
        const delay = ((i * 0.37) % 2.4).toFixed(2);
        const duration = (2.1 + ((i * 0.53) % 1.6)).toFixed(2);
        return (
          <div
            key={i}
            className="absolute -translate-x-1/2"
            style={{ left: `${t * 100}%`, top: y - 3 }}
          >
            <span
              className="mx-auto block h-[4px] w-[6px] rounded-t-[2px] bg-[var(--ink)]/40"
            />
            <span className="relative mt-[1px] block">
              <span
                className="xmas-halo absolute left-1/2 top-[6px] h-[34px] w-[34px] -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  background: `radial-gradient(circle, ${color} 0%, transparent 68%)`,
                  animationDelay: `${delay}s`,
                  animationDuration: `${duration}s`,
                }}
              />
              <span
                className="xmas-bulb relative block h-[13px] w-[10px] rounded-b-full rounded-t-[4px]"
                style={{
                  background: `radial-gradient(circle at 35% 30%, #ffffff 0, ${color} 42%, color-mix(in srgb, ${color} 55%, #000) 100%)`,
                  boxShadow: `0 0 6px 1px ${color}`,
                  animationDelay: `${delay}s`,
                  animationDuration: `${duration}s`,
                }}
              />
            </span>
          </div>
        );
      })}
    </div>
  );
}
