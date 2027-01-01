'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { BackToTop } from '@/components/back-to-top';
import { BottomDeck } from '@/components/bottom-deck';
import { useI18n } from '@/components/i18n-provider';
import { LangToggle } from '@/components/lang-toggle';
import { ExternalLink } from '@/components/shell/external-link';
import { pageTitleKey } from '@/components/shell/navigation';
import { Sidebar, V2_URL } from '@/components/shell/sidebar';
import { ThemeToggle } from '@/components/theme-toggle';
import { UpdateCheckButton } from '@/components/updater/update-check-button';
import { UpdateProvider } from '@/components/updater/update-context';
import { UpdaterHost } from '@/components/updater/updater-host';
import { SeasonButton } from '@/components/season/season-button';
import { SeasonHat } from '@/components/season/season-hat';
import { SeasonRibbon } from '@/components/season/season-ribbon';
import logo from '@/public/logo.webp';

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useI18n();
  // Desktop only: phones open the menu from the bottom deck
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // The physical key, so the shortcut also works on a Cyrillic layout
      if (event.code !== 'KeyB' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (!event.repeat) setCollapsed((value) => !value);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMobileOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <UpdateProvider>
      <div className="flex min-h-[calc(100vh-var(--titlebar-h))] text-ink font-sans text-[15px] leading-[1.5]">
      <Sidebar open={mobileOpen} collapsed={collapsed} onNavigate={() => setMobileOpen(false)} />

      {mobileOpen && (
        <button
          className="fixed inset-0 z-[29] border-0 cursor-pointer bg-[rgba(5,6,8,.55)] backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
          aria-label={t('nav.close_menu')}
        />
      )}

      <BottomDeck
        menuOpen={mobileOpen}
        onToggleMenu={() => setMobileOpen((open) => !open)}
        onNavigate={() => setMobileOpen(false)}
      />

      {/* ───────── CONTENT ───────── */}
      <div className={`flex-1 min-w-0 flex flex-col min-h-[calc(100vh-var(--titlebar-h))] transition-[margin] duration-300 ease-out print:ml-0 ${collapsed ? '' : 'md:ml-[272px]'}`}>
        <header className="select-none sticky top-[var(--titlebar-h)] z-20 flex items-center justify-between h-[60px] sm:h-[72px] px-3 sm:px-6 md:px-8 bg-head-bg backdrop-blur-[12px] border-b border-line gap-2 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-[1px] after:h-[1px] after:bg-[linear-gradient(90deg,var(--brand)_0_64px,transparent_64px)]">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 mr-1">
            <button
              type="button"
              onClick={() => setCollapsed((value) => !value)}
              className="hidden md:inline-grid place-items-center shrink-0 size-9 rounded-lg border border-line bg-panel text-muted hover:text-ink hover:border-brand/40 transition-colors"
              aria-label={t('nav.toggle_sidebar')}
              aria-expanded={!collapsed}
              aria-controls="app-sidebar"
              aria-keyshortcuts="Control+B"
              title={`${t('nav.toggle_sidebar')} (Ctrl+B)`}
            >
              {collapsed ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
            </button>
            <div className="flex items-center gap-2 text-[13px] sm:text-[14px] text-muted min-w-0 flex-1">
              <Link href="/" className="relative shrink-0 md:hidden" aria-label={t('nav.home_label')}>
                <Image src={logo} width={30} height={30} alt="" />
                <SeasonHat className="-left-[9px] -top-[11px] w-[25px] -rotate-[20deg]" />
              </Link>
              <span className="relative hidden shrink-0 lg:inline">
                Sonli Usullar
                <SeasonHat className="-left-[10px] -top-[9px] w-[21px] -rotate-[20deg]" />
              </span>
              <b className="font-normal text-line-2 hidden lg:inline">/</b>
              <strong className="font-[650] text-ink truncate text-[13px] sm:text-[14.5px] leading-normal whitespace-nowrap min-w-0 block">
                {t(pageTitleKey(pathname))}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ExternalLink
              href={V2_URL}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-line bg-panel text-muted hover:text-ink hover:border-brand/40 hover:bg-brand-soft/40 font-mono text-[12px] font-semibold transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              title={t('nav.v2_tooltip')}
            >
              <span>v2</span>
              <ArrowUpRight size={12} className="opacity-60" />
            </ExternalLink>
            <SeasonButton />
            <UpdateCheckButton />
            <LangToggle />
            <ThemeToggle />
          </div>
          <SeasonRibbon />
        </header>

        <main className="w-full max-w-[1420px] mx-auto flex-1 p-3 sm:p-5 md:p-8 lg:p-10 max-md:pb-[calc(92px+var(--sab))]">
          {children}
        </main>
        <BackToTop />
        <UpdaterHost />
      </div>
    </div>
    </UpdateProvider>
  );
}
