'use client';

import Image from 'next/image';
import { SantaHat } from '@/components/winter/santa-hat';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useMemo, useRef } from 'react';
import {
  Activity,
  ArrowRightLeft,
  ArrowUpRight,
  BookOpenText,
  Orbit,
  Layers,
  ExternalLink,
  Info,
  LayoutDashboard,
  Search,
  Sigma,
  Settings,
  Spline,
  Split,
  Thermometer,
  X,
  type LucideIcon,
  Download,
  Box,
  Waves,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  code?: string;
  icon: LucideIcon;
  isNew?: boolean;
  /** Marks an experimental page with a "test" badge. */
  isTest?: boolean;
  /** Hidden in the mobile sheet because the bottom deck already links to it. */
  mobileHidden?: boolean;
}

async function openExternalLink(url: string): Promise<void> {
  if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
import logo from '@/public/logo.webp';
import { ThemeToggle } from '@/components/theme-toggle';
import { LangToggle } from '@/components/lang-toggle';
import { useI18n } from '@/components/i18n-provider';
import { UpdaterHost } from '@/components/updater/updater-host';
import { UpdateProvider } from '@/components/updater/update-context';
import { useWinterSeason } from '@/components/winter/use-winter-season';
import { useIsTauri } from '@/lib/use-is-tauri';
import { UpdateCheckButton } from '@/components/updater/update-check-button';
import { BackToTop } from '@/components/back-to-top';
import { BottomDeck } from '@/components/bottom-deck';
import packageJson from '@/package.json';

export function AppShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const winter = useWinterSeason();
  const isTauri = useIsTauri();
  const { t } = useI18n();
  const activeLinkRef = useRef<HTMLAnchorElement | null>(null);

  const navigation = useMemo(() => {
    // 1. General pages (always remain fixed at top 01..04)
    const generalItems: NavItem[] = [
      {
        href: '/',
        label: t('nav.workspace'),
        icon: LayoutDashboard,
        mobileHidden: true,
      },
      {
        href: '/about',
        label: t('nav.about'),
        icon: Info,
        mobileHidden: true,
      },
      {
        href: '/download',
        label: t('nav.download'),
        icon: Download,
      },
      {
        href: '/settings',
        label: t('nav.settings'),
        icon: Settings,
        mobileHidden: true,
      },
      {
        href: '/docs/syntax',
        label: t('nav.syntax'),
        icon: BookOpenText,
      },
      {
        href: '/learn',
        label: t('nav.learn'),
        icon: BookOpenText,
      },
      {
        href: '/3d',
        label: t('nav.surface3d'),
        icon: Box,
        isTest: true,
      },
    ];

    // 2. Numerical methods (new methods appear at the end of the section)
    const methodItems: NavItem[] = [
      {
        href: '/methods/bisection',
        label: t('nav.bisection'),
        icon: Split,
      },
      {
        href: '/methods/newton',
        label: t('nav.newton'),
        icon: ArrowUpRight,
      },
      {
        href: '/methods/sweep',
        label: t('nav.sweep'),
        icon: ArrowRightLeft,
      },
      {
        href: '/methods/lagrange',
        label: t('nav.lagrange'),
        icon: Spline,
      },
      {
        href: '/methods/newton-interpolation',
        label: t('nav.newtonInterpolation'),
        icon: Spline,
      },
      {
        href: '/methods/rectangles',
        label: t('nav.rectangles'),
        icon: Sigma,
      },
      {
        href: '/methods/trapezoid',
        label: t('nav.trapezoid'),
        icon: Sigma,
      },
      {
        href: '/methods/simpson',
        label: t('nav.simpson'),
        icon: Sigma,
      },
      {
        href: '/methods/euler',
        label: t('nav.euler'),
        icon: Activity,
        isNew: true,
      },
      {
        href: '/methods/runge-kutta',
        label: t('nav.rungeKutta'),
        icon: Activity,
        isNew: true,
      },
      {
        href: '/methods/adams-predictor',
        label: t('nav.adamsPredictor'),
        icon: Activity,
        isNew: true,
      },
      {
        href: '/methods/bvp',
        label: t('nav.bvp'),
        icon: Activity,
        isNew: true,
      },
      {
        href: '/methods/collocation',
        label: t('nav.collocation'),
        icon: Orbit,
        isNew: true,
      },
      {
        href: '/methods/galerkin',
        label: t('nav.galerkin'),
        icon: Layers,
        isNew: true,
      },
      {
        href: '/methods/heat',
        label: t('nav.heat'),
        icon: Thermometer,
        isNew: true,
      },
      {
        href: '/methods/wave',
        label: t('nav.wave'),
        icon: Waves,
        isNew: true,
      },
    ];

    const sortedMethods = [...methodItems].sort((a, b) => {
      if (Boolean(a.isNew) !== Boolean(b.isNew)) {
        return a.isNew ? 1 : -1;
      }
      return 0;
    });

    const combined = [...generalItems, ...sortedMethods];
    return combined.map((item, index) => ({
      ...item,
      code: String(index + 1).padStart(2, '0'),
    }));
  }, [t]);

  const visibleNavigation = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = isTauri ? navigation.filter((item) => item.href !== '/download') : navigation;
    return q ? base.filter((item) => item.label.toLowerCase().includes(q)) : base;
  }, [navigation, query, isTauri]);

  const methodCount = navigation.filter((item) => item.href.startsWith('/methods/')).length;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) =>
      e.key === 'Escape' && setMobileOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  useEffect(() => {
    activeLinkRef.current?.scrollIntoView({
      block: 'nearest',
    });
  }, [pathname]);

  const pageTitle =
    pathname === '/'
      ? t('nav.workspace')
      : pathname.startsWith('/about')
        ? t('nav.about')
        : pathname.startsWith('/docs')
          ? t('nav.syntax')
          : pathname.startsWith('/learn')
            ? t('nav.learn')
          : pathname.startsWith('/3d')
            ? t('nav.surface3d')
          : pathname.startsWith('/settings')
            ? t('nav.settings')
          : pathname.startsWith('/methods/bisection')
            ? t('nav.bisection')
          : pathname.startsWith('/methods/newton-interpolation')
            ? t('nav.newtonInterpolation')
            : pathname.startsWith('/methods/newton')
              ? t('nav.newton')
          : pathname.startsWith('/methods/bvp')
            ? t('nav.bvp')
          : pathname.startsWith('/methods/heat')
            ? t('nav.heat')
          : pathname.startsWith('/methods/wave')
            ? t('nav.wave')
          : pathname.startsWith('/methods/collocation')
            ? t('nav.collocation')
          : pathname.startsWith('/methods/galerkin')
            ? t('nav.galerkin')
            : pathname.startsWith('/methods/sweep')
                ? t('nav.sweep')
                : pathname.startsWith('/methods/lagrange')
                  ? t('nav.lagrange')
                  : pathname.startsWith('/methods/rectangles')
                    ? t('nav.rectangles')
                    : pathname.startsWith('/methods/trapezoid')
                      ? t('nav.trapezoid')
                      : pathname.startsWith('/methods/simpson')
                        ? t('nav.simpson')
                        : pathname.startsWith('/methods/euler')
                          ? t('nav.euler')
                          : pathname.startsWith('/methods/adams-predictor')
                            ? t('nav.adamsPredictor')
                            : pathname.startsWith('/methods/runge-kutta')
                              ? t('nav.rungeKutta')
                            : t('nav.workspace');

  return (
    <UpdateProvider>
      <div className="flex min-h-screen text-ink font-sans text-[15px] leading-[1.5]">
      {/* ───────── SIDEBAR ───────── */}
      <aside
        id="app-sidebar"
        className={`ps-side-panel fixed inset-y-0 left-0 z-30 w-[272px] flex flex-col p-[26px_18px_18px] bg-panel border-r border-line transition-[transform,visibility] duration-300 ease-out overflow-hidden max-md:inset-x-0 max-md:top-auto max-md:bottom-[calc(68px+var(--sab))] max-md:h-[min(72vh,580px)] max-md:w-auto max-md:p-[10px_16px_16px] max-md:rounded-t-[24px] max-md:border-r-0 max-md:border-t max-md:border-line-2 max-md:shadow-[0_-28px_56px_-28px_rgba(0,0,0,.6)] ${
          mobileOpen ? 'max-md:translate-y-0 max-md:visible' : 'max-md:translate-y-[110%] max-md:invisible'
        }`}
        aria-label="Asosiy navigatsiya"
      >
        <span className="hidden max-md:block mx-auto mb-3 h-1.5 w-12 rounded-full bg-line-2" aria-hidden />
        <div className="hidden max-md:flex items-end justify-between pb-3 pl-1 shrink-0">
          <div>
            <span className="block font-mono text-[11px] font-semibold tracking-[.14em] uppercase text-muted">{t('nav.lab')}</span>
            <strong className="block mt-1 text-[20px] font-[650] tracking-[-.03em]">{t('deck.methods')}</strong>
          </div>
          <span className="font-mono text-[12px] font-semibold text-muted">{methodCount}</span>
        </div>
        <div className="relative z-10 flex items-center justify-between p-[6px_4px_20px_18px] shrink-0 max-md:hidden">
          <Link
            href="/"
            className="flex items-center gap-[12px]"
            aria-label="Sonli Usullar bosh sahifasi"
          >
            <span className="grid place-items-center w-[46px] h-[46px]">
              {winter ? (
                <Image src="/brand/logo-winter.svg" width={40} height={40} alt="Sonli Usullar" />
              ) : (
                <Image src={logo} width={40} height={40} alt="Sonli Usullar" />
              )}
            </span>
            <span className="flex flex-col leading-none">
              <strong className="relative self-start text-[15px] font-bold tracking-[.16em]">
                {t('app.title')}
                {winter && <SantaHat className="-top-[10px] left-[8px] -rotate-[12deg]" />}
              </strong>
              <small className="mt-[7px] font-mono text-[11.5px] font-semibold tracking-[.08em] text-muted">
                {t('app.subtitle')}
              </small>
            </span>
          </Link>
          <button
            className="hidden max-md:grid place-items-center w-[42px] h-[42px] cursor-pointer border border-line-2 rounded-md bg-panel text-ink transition-all hover:border-brand hover:text-brand hover:bg-brand-soft"
            onClick={() => setMobileOpen(false)}
            aria-label="Menyuni yopish"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable navigation area */}
        <div className="relative z-10 flex-1 min-h-0 -mx-[18px] px-[18px] overflow-y-auto overflow-x-hidden [scrollbar-width:thin] [scrollbar-color:var(--line-2)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-line-2/60 hover:[&::-webkit-scrollbar-thumb]:bg-line-2 [&::-webkit-scrollbar-track]:bg-transparent">
          <div className="flex items-center gap-[10px] p-[0_12px_12px] font-mono text-[12px] font-semibold tracking-[.14em] uppercase text-muted max-md:hidden">
            <span>{t('nav.lab')}</span>
            <i
              className="flex-1 h-px bg-[repeating-linear-gradient(90deg,var(--line-2)_0_4px,transparent_4px_8px)]"
              aria-hidden
            />
          </div>

          <div className="relative pb-3">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-[calc(50%-6px)] -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('deck.search')}
              aria-label={t('deck.search')}
              className="w-full h-10 pl-10 pr-3 rounded-lg border border-line bg-bg-2 text-ink text-[14px] placeholder:text-muted outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft"
            />
          </div>

          <nav className="flex flex-col gap-[6px] w-full min-w-0">
            {visibleNavigation.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : item.href === '/methods/newton'
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  ref={active ? activeLinkRef : undefined}
                  href={item.href}
                  prefetch={false}
                  onClick={() => setMobileOpen(false)}
                  className={`${item.mobileHidden ? 'max-md:hidden ' : ''}group relative flex items-center gap-[10px] min-h-[46px] px-[12px] w-full min-w-0 overflow-hidden border border-transparent rounded-[9px] text-[14.5px] font-semibold transition-all duration-150 ${
                    active
                      ? 'bg-ink text-panel border-ink font-bold shadow-[0_10px_22px_-14px_var(--ink)] before:content-[""] before:absolute before:left-0 before:top-[10px] before:bottom-[10px] before:w-[3px] before:rounded-r-[3px] before:bg-brand'
                      : 'text-muted hover:bg-bg-2 hover:text-ink hover:border-line hover:translate-x-[2px]'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <item.icon
                    size={19}
                    strokeWidth={active ? 2.4 : 2}
                    className={`shrink-0 ${active ? 'text-brand' : ''}`}
                  />
                  <span className="flex-1 min-w-0 truncate pr-1">{item.label}</span>
                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    {item.isTest && (
                      <span className="font-mono text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-cyan/15 text-cyan border border-cyan/30 shrink-0 tracking-wider uppercase">
                        test
                      </span>
                    )}
                    {item.isNew && (
                      <span className="font-mono text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-brand/15 text-brand border border-brand/30 shrink-0 tracking-wider">
                        S2
                      </span>
                    )}
                    <em
                      className={`font-mono text-[11.5px] font-semibold not-italic ${active ? 'text-brand opacity-100' : 'opacity-60'}`}
                    >
                      {item.code}
                    </em>
                  </div>
                </Link>
              );
            })}
          </nav>

          {visibleNavigation.length === 0 && (
            <p className="px-3 py-8 text-center text-[13.5px] text-muted">{t('deck.empty')}</p>
          )}

          {/* V2 Old Version Switcher */}
          <div className="my-3 pt-3 border-t border-line/60 w-full min-w-0">
            <a
              href="https://v2.sonli-usullar.uz"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => {
                if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
                  event.preventDefault();
                  void openExternalLink('https://v2.sonli-usullar.uz');
                }
              }}
              className="group flex items-center justify-between min-h-[42px] px-3 rounded-lg border border-line bg-bg-2/50 text-muted hover:text-ink hover:border-brand/40 hover:bg-brand-soft/40 transition-all text-[13px] font-semibold w-full min-w-0 overflow-hidden"
              title={t('nav.v2_tooltip')}
            >
              <span className="flex items-center gap-2 min-w-0 truncate">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan/40 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan" />
                </span>
                <span className="truncate">{t('nav.v2_link')}</span>
              </span>
              <span className="flex items-center gap-1 font-mono text-[11px] px-1.5 py-0.5 rounded border border-line-2 bg-panel text-muted group-hover:text-brand group-hover:border-brand/40 transition-colors shrink-0 ml-1.5">
                <span>v2.0</span>
                <ExternalLink size={12} />
              </span>
            </a>
          </div>
        </div>

        {/* Bottom footer: "Hisoblash muhiti" + Version */}
        <div className="relative z-10 mt-auto pt-3 shrink-0 grid gap-[14px]">
          <div className="flex items-center gap-[12px] p-[14px] border border-line rounded-[9px] bg-bg-2">
            <span className="w-2 h-2 rounded-full bg-ok shadow-[0_0_0_4px_color-mix(in_srgb,var(--ok)_18%,transparent)] animate-[pulse_2.4s_ease-in-out_infinite]" />
            <div>
              <strong className="block text-[13.5px]">{t('app.env')}</strong>
              <small className="block mt-[3px] font-mono text-[12px] font-medium text-muted">
                Math.js + KaTeX
              </small>
            </div>
          </div>
          <div
            className="flex items-center gap-[10px] font-mono text-[11.5px] font-semibold tracking-[.14em] text-muted"
            aria-hidden
          >
            <span>v{packageJson.version}</span>
            <i className="ps-barcode flex-1 h-[12px] opacity-50" />
            <span>MK-1</span>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <button
          className="fixed inset-0 z-[29] border-0 cursor-pointer bg-[rgba(5,6,8,.55)] backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
          aria-label="Menyuni yopish"
        />
      )}

      <BottomDeck
        menuOpen={mobileOpen}
        onToggleMenu={() => setMobileOpen((open) => !open)}
        onNavigate={() => setMobileOpen(false)}
      />

      {/* ───────── CONTENT ───────── */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen md:ml-[272px]">
        <header className="sticky top-0 z-20 flex items-center justify-between h-[60px] sm:h-[72px] px-3 sm:px-6 md:px-8 bg-head-bg backdrop-blur-[12px] border-b border-line gap-2 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-[1px] after:h-[1px] after:bg-[linear-gradient(90deg,var(--brand)_0_64px,transparent_64px)]">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 mr-1">
            <div className="flex items-center gap-2 text-[13px] sm:text-[14px] text-muted min-w-0 flex-1">
              <span className="hidden lg:inline shrink-0">Sonli Usullar</span>
              <b className="font-normal text-line-2 hidden lg:inline">/</b>
              <strong className="font-[650] text-ink truncate text-[13px] sm:text-[14.5px] leading-normal whitespace-nowrap min-w-0 block">
                {pageTitle}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href="https://v2.sonli-usullar.uz"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(event) => {
                if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
                  event.preventDefault();
                  void openExternalLink('https://v2.sonli-usullar.uz');
                }
              }}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-line bg-panel text-muted hover:text-ink hover:border-brand/40 hover:bg-brand-soft/40 font-mono text-[12px] font-semibold transition-all shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              title={t('nav.v2_tooltip')}
            >
              <span>v2</span>
              <ExternalLink size={12} className="opacity-60" />
            </a>
            <UpdateCheckButton />
            <LangToggle />
            <ThemeToggle />
          </div>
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

export default AppShell;
