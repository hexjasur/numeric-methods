'use client';

import { useSyncExternalStore } from 'react';
import { PsHero, PsNote, PsPanel, PsPanelHead } from '@/components/ui/print-stream';
import { useI18n, type Locale } from '@/components/i18n-provider';
import { useAppSettings } from '@/components/settings/use-app-settings';
import {
  getThemePreference,
  setThemePreference,
  subscribeTheme,
  type ThemePreference,
} from '@/components/theme-toggle';
import { writeSettings, type WinterMode } from '@/lib/settings';

interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: T;
  options: SegmentOption<T>[];
  onChange: (next: T) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex flex-wrap gap-1.5 p-1 rounded-lg border border-line bg-bg-2"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`min-h-[40px] px-3.5 rounded-md font-mono text-[12.5px] font-bold tracking-[.04em] transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              active
                ? 'bg-ink text-panel shadow-[0_6px_14px_-8px_var(--ink)]'
                : 'text-muted hover:text-ink hover:bg-panel'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Switch({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
        checked ? 'bg-brand border-brand' : 'bg-bg-2 border-line-2'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-panel shadow transition-transform ${
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

function SettingRow({
  title,
  description,
  control,
}: {
  title: string;
  description: string;
  control: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 py-4 border-b border-line last:border-b-0">
      <div className="min-w-0">
        <strong className="block text-[15px] font-semibold">{title}</strong>
        <p className="mt-1 text-[13.5px] leading-[1.5] text-muted">{description}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

export function SettingsPage() {
  const { t, locale, setLocale } = useI18n();
  const settings = useAppSettings();
  const theme = useSyncExternalStore<ThemePreference>(
    subscribeTheme,
    getThemePreference,
    () => 'system',
  );

  const themeOptions: SegmentOption<ThemePreference>[] = [
    { value: 'system', label: t('settings.theme_system') },
    { value: 'light', label: t('settings.theme_light') },
    { value: 'dark', label: t('settings.theme_dark') },
  ];

  const localeOptions: SegmentOption<Locale>[] = [
    { value: 'uz', label: 'ÖZB' },
    { value: 'ru', label: 'RUS' },
    { value: 'en', label: 'ENG' },
  ];

  const winterOptions: SegmentOption<WinterMode>[] = [
    { value: 'auto', label: t('settings.winter_auto') },
    { value: 'on', label: t('settings.winter_on') },
    { value: 'off', label: t('settings.winter_off') },
  ];

  return (
    <>
      <PsHero
        eyebrow={t('settings.eyebrow')}
        title={t('settings.title')}
        titleHighlight=""
        lead={t('settings.lead')}
      />

      <PsPanel className="mb-[18px]">
        <PsPanelHead eyebrow={t('settings.appearance_eyebrow')} title={t('settings.appearance_title')} idx="01" />

        <SettingRow
          title={t('settings.theme_label')}
          description={t('settings.theme_desc')}
          control={
            <Segmented
              label={t('settings.theme_label')}
              value={theme}
              options={themeOptions}
              onChange={setThemePreference}
            />
          }
        />

        <SettingRow
          title={t('settings.lang_label')}
          description={t('settings.lang_desc')}
          control={
            <Segmented
              label={t('settings.lang_label')}
              value={locale}
              options={localeOptions}
              onChange={setLocale}
            />
          }
        />
      </PsPanel>

      <PsPanel>
        <PsPanelHead eyebrow={t('settings.motion_eyebrow')} title={t('settings.motion_title')} idx="02" />

        <SettingRow
          title={t('settings.reduce_label')}
          description={t('settings.reduce_desc')}
          control={
            <Switch
              label={t('settings.reduce_label')}
              checked={settings.reduceMotion}
              onChange={(next) => writeSettings({ reduceMotion: next })}
            />
          }
        />

        <SettingRow
          title={t('settings.winter_label')}
          description={t('settings.winter_desc')}
          control={
            <Segmented
              label={t('settings.winter_label')}
              value={settings.winter}
              options={winterOptions}
              disabled={settings.reduceMotion}
              onChange={(next) => writeSettings({ winter: next })}
            />
          }
        />

        {settings.reduceMotion && <PsNote>{t('settings.winter_note')}</PsNote>}
      </PsPanel>
    </>
  );
}

export default SettingsPage;
