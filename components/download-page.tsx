'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Download, ExternalLink, Monitor, Smartphone, Apple, Terminal } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { useIsTauri } from '@/lib/use-is-tauri';
import { useRouter } from 'next/navigation';
import { PsHero, PsStrip, PsPanel, PsPanelHead } from '@/components/ui/print-stream';
import {
  PLATFORMS,
  RELEASES_PAGE_URL,
  assetsByPlatform,
  detectPlatform,
  fetchLatestRelease,
  fetchSecurityReport,
  type LatestRelease,
  type PlatformId,
  type ReleaseAsset,
  type SecurityEntry,
  type SecurityReport,
} from '@/lib/github-release';

const ICONS: Record<PlatformId, typeof Monitor> = {
  windows: Monitor,
  android: Smartphone,
  macos: Apple,
  linux: Terminal,
};

function ScanCard({ entry, platformLabel }: { entry: SecurityEntry; platformLabel: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const clean = entry.detected === 0;
  const tone = clean ? 'text-pos' : 'text-neg';
  const ringTone = clean ? 'stroke-pos' : 'stroke-neg';
  const circumference = 2 * Math.PI * 22;
  const share = entry.total > 0 ? Math.max(entry.detected / entry.total, 0.06) : 0;

  async function copyHash() {
    try {
      await navigator.clipboard.writeText(entry.sha256);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked; the hash stays visible
    }
  }

  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-[10px] border border-line bg-panel p-4">
      <header className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold uppercase tracking-[.12em] text-muted">{platformLabel}</span>
        <span className={`font-mono text-xs font-bold uppercase tracking-[.08em] ${tone}`}>
          {clean ? t('download.security_clean_badge') : t('download.security_flagged_badge')}
        </span>
      </header>

      <div className="flex items-center gap-4">
        <div className="relative grid size-16 shrink-0 place-items-center">
          <svg viewBox="0 0 52 52" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
            <circle cx="26" cy="26" r="22" fill="none" strokeWidth="4" className="stroke-line" />
            <circle
              cx="26"
              cy="26"
              r="22"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              className={ringTone}
              strokeDasharray={circumference}
              strokeDashoffset={clean ? 0 : circumference * (1 - share)}
            />
          </svg>
          <span className={`font-mono text-sm font-bold ${tone}`}>
            {entry.detected}/{entry.total}
          </span>
        </div>
        <div className="min-w-0">
          <strong className="block text-[15px] leading-snug text-ink">
            {clean ? t('download.security_clean') : t('download.security_flagged', { count: entry.detected })}
          </strong>
          <small className="mt-1 block truncate font-mono text-xs text-muted">{entry.name}</small>
        </div>
      </div>

      <div className="grid min-w-0 gap-2">
        <div className="flex min-w-0 items-center gap-2 rounded-md bg-bg-2 px-2.5 py-2">
          <code className="block min-w-0 flex-1 truncate font-mono text-[11px] text-muted">{entry.sha256}</code>
          <button
            type="button"
            onClick={copyHash}
            className="shrink-0 font-mono text-[11px] font-semibold text-brand hover:underline"
          >
            {copied ? t('download.security_copied') : t('download.security_copy')}
          </button>
        </div>
        <a
          href={entry.reportUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-line-2 px-3 py-2 text-sm font-semibold text-ink hover:border-brand hover:text-brand"
        >
          <ExternalLink size={14} aria-hidden="true" />
          {t('download.security_view')}
        </a>
      </div>
    </article>
  );
}

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

function DownloadPageContent() {
  const { t } = useI18n();
  const [release, setRelease] = useState<LatestRelease | null>(null);
  const [failed, setFailed] = useState(false);
  const [security, setSecurity] = useState<SecurityReport | null>(null);
  // Browser-only value; the server snapshot is null so the static HTML has no platform guess.
  const platform = useSyncExternalStore(() => () => {}, () => detectPlatform(navigator.userAgent), () => null as PlatformId | null);

  useEffect(() => {
    const controller = new AbortController();
    fetchLatestRelease(controller.signal)
      .then(setRelease)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  const assets = useMemo(() => (release ? assetsByPlatform(release.assets) : null), [release]);
  const recommended: ReleaseAsset | null = platform && assets ? assets[platform] : null;
  const recommendedLabel = PLATFORMS.find((p) => p.id === platform)?.label ?? null;

  // Only the universal APK is scanned, so only Android gets a security card.
  const scanned = useMemo(() => {
    if (!security || !assets) return [];
    return PLATFORMS.flatMap((p) => {
      if (p.id !== 'android') return [];
      const asset = assets[p.id];
      const entry = security.files.find((f) => asset && f.name === asset.name && f.status === 'ok');
      return asset && entry ? [{ label: p.label, entry }] : [];
    });
  }, [security, assets]);

  useEffect(() => {
    if (!release) return;
    const controller = new AbortController();
    fetchSecurityReport(release, controller.signal)
      .then(setSecurity)
      .catch(() => setSecurity(null));
    return () => controller.abort();
  }, [release]);

  return (
    <div className="relative mx-auto max-w-[1160px] px-0 sm:px-2 md:px-4 pb-12">
      <PsStrip eyebrow="DWN-001" id="APP" name={t('download.strip')} />

      <PsHero
        eyebrow={t('download.eyebrow')}
        title={<>{t('download.title')}</>}
        titleHighlight={t('download.titleHighlight')}
        lead={t('download.lead')}
      />

      <PsPanel>
        <PsPanelHead eyebrow={t('download.recommend_eyebrow')} title={t('download.recommend_title')} idx="01" />

        {!release && !failed && <p className="text-sm text-muted">{t('download.loading')}</p>}

        {failed && (
          <p className="text-sm text-muted">
            {t('download.error')}{' '}
            <a href={RELEASES_PAGE_URL} target="_blank" rel="noreferrer" className="text-brand underline">
              {t('download.open_releases')}
            </a>
          </p>
        )}

        {release && (
          <div className="grid min-w-0 gap-4">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-[10px] border border-brand/25 bg-brand-soft p-4 sm:p-5">
              <div className="min-w-0">
                <span className="block font-mono text-xs font-semibold uppercase tracking-[.12em] text-muted">
                  {t('download.latest_version', { version: release.tag_name })}
                </span>
                <strong className="mt-1 block text-lg text-ink">
                  {recommendedLabel ?? t('download.choose_platform')}
                </strong>
                {recommended && (
                  <small className="block break-words font-mono text-xs text-muted">{recommended.name} · {formatSize(recommended.size)}</small>
                )}
              </div>
              {recommended ? (
                <a
                  href={recommended.browser_download_url}
                  download
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-5 py-2.5 font-semibold text-brand-ink hover:opacity-90"
                >
                  <Download size={18} aria-hidden="true" />
                  {t('download.button', { platform: recommendedLabel ?? '' })}
                </a>
              ) : (
                <a
                  href={release.html_url || RELEASES_PAGE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-2 bg-panel px-5 py-2.5 font-semibold text-ink hover:border-brand"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                  {t('download.open_releases')}
                </a>
              )}
            </div>

            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
              {PLATFORMS.map((p) => {
                const Icon = ICONS[p.id];
                const asset = assets?.[p.id] ?? null;
                const scanItem = scanned.find((s) => s.label === p.label);
                const entry = scanItem?.entry ?? null;
                return (
                  <div key={p.id} className="flex min-w-0 flex-col justify-between rounded-[10px] border border-line bg-bg-2 p-4">
                    <div className="flex min-w-0 items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Icon size={20} className="shrink-0 text-cyan" aria-hidden="true" />
                        <div className="min-w-0">
                          <b className="block text-sm text-ink">{p.label}</b>
                          <small className="block truncate font-mono text-xs text-muted">
                            {asset ? asset.name : t('download.not_available')}
                          </small>
                        </div>
                      </div>
                      {asset && (
                        <a
                          href={asset.browser_download_url}
                          download
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line-2 px-3 py-1.5 text-sm font-semibold text-ink hover:border-brand hover:text-brand"
                        >
                          <Download size={14} aria-hidden="true" />
                          {t('download.download_short')}
                        </a>
                      )}
                    </div>
                    {entry && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono font-semibold ${
                            entry.malicious > 0 ? 'text-neg' : 'text-pos'
                          }`}
                        >
                          <span
                            className={`inline-block h-2 w-2 rounded-full ${
                              entry.malicious > 0 ? 'bg-neg' : 'bg-pos'
                            }`}
                          />
                          {entry.malicious}/{entry.total} ·{' '}
                          {entry.malicious > 0 ? t('download.scan_flagged') : t('download.scan_clean')}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => navigator.clipboard.writeText(entry.sha256)}
                            title={entry.sha256}
                            className="font-mono text-[11px] font-semibold text-brand hover:underline cursor-pointer"
                          >
                            {t('download.copy_sha256')}
                          </button>
                          <a
                            href={entry.reportUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-cyan hover:underline"
                          >
                            VirusTotal ↗
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-muted">
              {t('download.release_page')}{' '}
              <a href={release.html_url || RELEASES_PAGE_URL} target="_blank" rel="noreferrer" className="text-cyan underline">
                {t('download.open_releases')}
              </a>
            </p>
          </div>
        )}
      </PsPanel>
    </div>
  );
}

// Store/download page is for the website only; the installed app must not offer re-download.
export function DownloadPage() {
  const isTauri = useIsTauri();
  const router = useRouter();
  useEffect(() => {
    if (isTauri) router.replace('/');
  }, [isTauri, router]);
  if (isTauri) return null;
  return <DownloadPageContent />;
}
