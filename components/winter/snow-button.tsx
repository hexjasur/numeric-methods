'use client';

import { useI18n } from '@/components/i18n-provider';
import { useAppSettings } from '@/components/settings/use-app-settings';
import { useSnowAllowed } from '@/components/winter/use-winter';
import { writeSettings } from '@/lib/settings';

/** Snow globe in the header: stops and starts the snowfall. Only there in the season. */
export function SnowButton() {
  const { t } = useI18n();
  const { snow } = useAppSettings();
  if (!useSnowAllowed()) return null;
  const label = t(snow ? 'winter.snow_stop' : 'winter.snow_start');
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => writeSettings({ snow: !snow })}
      className="group inline-grid size-9 place-items-center rounded-lg border border-line bg-panel transition-colors hover:border-brand hover:bg-brand-soft sm:size-10"
    >
      <svg viewBox="0 0 28 28" className="size-6" aria-hidden>
        <circle cx="14" cy="12" r="9.5" fill={snow ? '#2c5d8a' : 'var(--line)'} stroke="var(--muted)" strokeWidth="1.2" />
        <path d="M14 6l4 6h-2l3 5H9l3-5h-2Z" fill={snow ? '#4fae7b' : 'var(--muted)'} />
        <path d="M5.6 16.5a9.5 9.5 0 0 0 16.8 0Q14 13.5 5.6 16.5Z" fill="#fff" />
        <path d="M7 21.5h14l1.5 4h-17Z" fill="var(--brand)" />
        {snow && (
          <g fill="#fff" className="winter-globe-snow">
            <circle cx="9" cy="8" r=".9" />
            <circle cx="19" cy="7" r=".9" />
            <circle cx="20.5" cy="12" r=".8" />
            <circle cx="7.5" cy="13" r=".8" />
          </g>
        )}
        {!snow && <path d="M5 24 23 4" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" />}
      </svg>
    </button>
  );
}
