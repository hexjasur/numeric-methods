'use client';

import type { ReactNode } from 'react';
import { useI18n } from '@/components/i18n-provider';
import { useAppSettings } from '@/components/settings/use-app-settings';
import { PsNote, PsPanel, PsPanelHead } from '@/components/ui/print-stream';
import { Segmented } from '@/components/ui/segmented';
import { SantaHatShape } from '@/components/winter/santa-hat';
import { writeSettings, type SnowLevel, type WinterMode } from '@/lib/settings';

/** Switch whose knob is a snowball: it rolls into a night sky and puts a hat on. */
function SnowballSwitch({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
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
      className="snow-switch"
    >
      <span className="snow-switch-sky" />
      <svg viewBox="-4 -14 40 46" className="snow-switch-ball" aria-hidden>
        <circle cx="16" cy="16" r="13" fill="#fff" stroke="#a9bccd" />
        <path d="M7 20a10 10 0 0 0 17 4" fill="none" stroke="#cfdde9" strokeWidth="3" strokeLinecap="round" />
        <circle cx="12" cy="15" r="1.7" fill="#24384c" />
        <circle cx="20" cy="15" r="1.7" fill="#24384c" />
        <path d="M12.5 20q3.5 3 7 0" fill="none" stroke="#24384c" strokeWidth="1.6" strokeLinecap="round" />
        <g className="snow-switch-hat">
          <g transform="translate(-1 -13) scale(.5)">
            <SantaHatShape />
          </g>
        </g>
      </svg>
    </button>
  );
}

/** Window with a live picture of the chosen decorations. */
function PreviewWindow({ snow, garland, hats }: { snow: boolean; garland: boolean; hats: boolean }) {
  return (
    <svg viewBox="0 0 300 200" className="block w-full rounded-xl" aria-hidden>
      <defs>
        <linearGradient id="winter-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d2440" />
          <stop offset="1" stopColor="#3f79a6" />
        </linearGradient>
      </defs>
      <rect width="300" height="200" fill="url(#winter-sky)" />
      <circle cx="246" cy="44" r="17" fill="#fff4cf" />
      <path d="M0 158C60 138 130 160 190 152S270 146 300 154V200H0Z" fill="#fff" />
      <path d="M36 158V122L68 98l32 24v36Z" fill="#a5532d" />
      <path d="M28 126 68 94l40 32" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M58 128h20v18H58Z" fill="#ffd86b" />
      <text x="196" y="122" textAnchor="middle" fontSize="27" fontWeight="800" letterSpacing="3" fill="#fff" fontFamily="var(--font-mono)">
        SONLI
      </text>
      <g className="winter-preview-part" opacity={hats ? 1 : 0}>
        <g transform="translate(138 76) rotate(-14) scale(.52)">
          <SantaHatShape />
        </g>
      </g>
      <g className="winter-preview-part" opacity={garland ? 1 : 0}>
        <path d="M0 6Q75 42 150 6T300 6" fill="none" stroke="#0b1a2c" strokeWidth="2" />
        <path d="M0 6Q75 42 150 6M150 6Q225 42 300 6" fill="none" stroke="#0b1a2c" strokeWidth="2" />
        {[20, 48, 75, 102, 130, 170, 198, 225, 252, 280].map((x, k) => {
          const share = (x % 150) / 150;
          return (
            <circle
              key={x}
              cx={x}
              cy={12 + 72 * share * (1 - share)}
              r="5"
              fill={['#ff5a4d', '#ffcf3f', '#8fe36b', '#4fd1ff'][k % 4]}
              className={`winter-lamp winter-lamp-${k % 3}`}
            />
          );
        })}
      </g>
      <g className="winter-preview-part" opacity={snow ? 1 : 0} fill="#fff">
        {Array.from({ length: 22 }, (_, k) => (
          <circle
            key={k}
            cx={(k * 67) % 300}
            cy="0"
            r={1.2 + (k % 3)}
            className="winter-preview-flake"
            style={{ animationDelay: `${-k * 0.61}s`, animationDuration: `${6 + (k % 4)}s` }}
          />
        ))}
      </g>
    </svg>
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

export function WinterSettings() {
  const { t } = useI18n();
  const settings = useAppSettings();
  const { winter, snow, snowLevel, garland, hats, reduceMotion } = settings;
  const off = winter === 'off';
  const toggle = (key: 'snow' | 'garland' | 'hats') => (
    <Option
      title={t(`winter.${key}`)}
      text={t(`winter.${key}_text`)}
      control={
        <SnowballSwitch
          label={t(`winter.${key}`)}
          checked={settings[key]}
          disabled={off}
          onChange={(next) => writeSettings({ [key]: next })}
        />
      }
    />
  );
  return (
    <PsPanel className="mb-[18px]">
      <PsPanelHead eyebrow={t('winter.eyebrow')} title={t('winter.title')} idx="03" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="grid content-start gap-3">
          <PreviewWindow snow={!off && snow && !reduceMotion} garland={!off && garland} hats={!off && hats} />
          <Segmented<WinterMode>
            label={t('winter.title')}
            value={winter}
            onChange={(next) => writeSettings({ winter: next })}
            options={(['auto', 'on', 'off'] as const).map((value) => ({ value, label: t(`winter.mode_${value}`) }))}
          />
          <p className="text-[13.5px] leading-normal text-muted">{t(`winter.mode_${winter}_text`)}</p>
        </div>
        <div>
          {toggle('hats')}
          {toggle('garland')}
          {toggle('snow')}
          {!off && snow && (
            <Option
              title={t('winter.level')}
              text={t('winter.level_text')}
              control={
                <Segmented<SnowLevel>
                  label={t('winter.level')}
                  value={snowLevel}
                  onChange={(next) => writeSettings({ snowLevel: next })}
                  options={(['light', 'soft', 'heavy'] as const).map((value) => ({ value, label: t(`winter.level_${value}`) }))}
                />
              }
            />
          )}
          {reduceMotion && <PsNote>{t('winter.reduced')}</PsNote>}
        </div>
      </div>
    </PsPanel>
  );
}
