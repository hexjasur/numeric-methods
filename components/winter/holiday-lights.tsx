'use client';

const SEGMENTS = 12;
const BULB_COLORS = ['#f5b82e', '#e8480c', '#0891b2', '#f5b82e', '#7bd389', '#e8480c'];
const TWINKLE_PERIOD_S = 3.2;

/**
 * String of warm lights hanging along the top edge. Each bulb breathes on
 * its own phase so the string never blinks in unison.
 */
export function HolidayLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[34] flex h-[40px] overflow-hidden"
    >
      {Array.from({ length: SEGMENTS }, (_, i) => {
        const color = BULB_COLORS[i % BULB_COLORS.length];
        return (
          <div key={i} className="relative h-full flex-1">
            <svg
              className="absolute inset-0 h-full w-full overflow-visible"
              viewBox="0 0 100 40"
              preserveAspectRatio="none"
            >
              <path
                d="M0 6Q50 34 100 6"
                fill="none"
                style={{ stroke: 'var(--line-2)' }}
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <span
              className="winter-bulb absolute left-1/2 top-[14px] h-[12px] w-[9px] -translate-x-1/2 rounded-b-full rounded-t-[3px]"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 8px 2px ${color}`,
                animationDelay: `${((i * 0.53) % TWINKLE_PERIOD_S).toFixed(2)}s`,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
