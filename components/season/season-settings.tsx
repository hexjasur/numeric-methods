'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { SeasonHat } from '@/components/season/season-hat';
import { SeasonScene, SKY } from '@/components/season/season-scene';
import { useSeason } from '@/components/season/use-season';
import { useAppSettings } from '@/components/settings/use-app-settings';
import { PsNote, PsPanel, PsPanelHead } from '@/components/ui/print-stream';
import { Segmented } from '@/components/ui/segmented';
import { DECOR_PARTS, writeSettings, type ParticleAmount } from '@/lib/settings';

/** Switch with a round face for a knob. It rolls into the sky of the season and gets a hat. */
function SeasonSwitch({
  label,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="season-switch"
    >
      <span className="season-switch-sky" />
      <span className="season-switch-ball">
        <svg viewBox="0 0 32 32" aria-hidden>
          <circle cx="16" cy="16" r="13" fill="#fff" stroke="#a9bccd" />
          <path d="M7 20a10 10 0 0 0 17 4" fill="none" stroke="#cfdde9" strokeWidth="3" strokeLinecap="round" />
          <circle cx="12" cy="15" r="1.7" fill="#24384c" />
          <circle cx="20" cy="15" r="1.7" fill="#24384c" />
          <path d="M12.500 20q3.500 3 7 0" fill="none" stroke="#24384c" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <i className="season-switch-hat" />
      </span>
    </button>
  );
}

function Option({ title, text, control }: { title: string; text: string; control: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-3.5 last:border-b-0">
      <div className="min-w-0">
        <strong className="block text-[15px] font-semibold">{title}</strong>
        <p className="mt-0.5 text-[13.5px] leading-normal text-muted">{text}</p>
      </div>
      {control}
    </div>
  );
}

/**
 * Settings of the seasonal look. The names, the texts and the picture are those of the
 * current season; which season it is cannot be chosen, it follows the date.
 */
export function SeasonSettings() {
  const { t } = useI18n();
  const settings = useAppSettings();
  const season = useSeason();
  if (!season) return null;
  const { decor, particles, amount, reduceMotion } = settings;
  return (
    <PsPanel className="mb-[18px]">
      <PsPanelHead eyebrow={t(`season.${season}`)} title={t(`season.${season}_title`)} idx="03" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        {/* Uses the same classes as the real decorations, so it shows exactly what is on */}
        <div className={`relative h-[210px] self-start overflow-hidden rounded-xl border border-line ${SKY[season]}`} aria-hidden>
          <SeasonScene season={season} lamps={season === 'winter' ? 31 : 0} className="absolute inset-0 size-full" />
          <div className="season-ribbon season-ribbon-still">
            <i />
            <i />
            <i />
          </div>
          <span className="absolute left-[34px] top-[52px] font-mono text-[25px] font-extrabold tracking-[.12em]">
            SONLI
            <SeasonHat className="-left-[21px] -top-[17px] w-[42px] -rotate-[20deg]" />
          </span>
          {decor && particles && !reduceMotion && (
            <span className="season-splash-air">
              {Array.from({ length: 12 }, (_, k) => (
                <i
                  key={k}
                  style={{
                    left: `${(k * 29 + 4) % 100}%`,
                    animationDelay: `${-k * 1.3}s`,
                    animationDuration: `${9 + (k % 4) * 2}s`,
                  }}
                />
              ))}
            </span>
          )}
        </div>
        <div>
          <Option
            title={t('season.decor')}
            text={t('season.decor_text')}
            control={
              <SeasonSwitch
                label={t('season.decor')}
                checked={decor}
                onChange={(next) => writeSettings({ decor: next })}
              />
            }
          />
          {DECOR_PARTS.map((part) => (
            <Option
              key={part}
              title={t(`season.${season}_${part}`)}
              text={t(part === 'hat' ? 'season.hat_text' : `season.${season}_${part}_text`)}
              control={
                <SeasonSwitch
                  label={t(`season.${season}_${part}`)}
                  checked={settings[part]}
                  disabled={!decor}
                  onChange={(next) => writeSettings({ [part]: next })}
                />
              }
            />
          ))}
          {decor && particles && (
            <Option
              title={t('season.amount')}
              text={t('season.amount_text')}
              control={
                <Segmented<ParticleAmount>
                  label={t('season.amount')}
                  value={amount}
                  onChange={(next) => writeSettings({ amount: next })}
                  options={(['light', 'soft', 'heavy'] as const).map((value) => ({
                    value,
                    label: t(`season.amount_${value}`),
                  }))}
                />
              }
            />
          )}
          {reduceMotion && <PsNote>{t('season.reduced')}</PsNote>}
        </div>
      </div>
    </PsPanel>
  );
}
