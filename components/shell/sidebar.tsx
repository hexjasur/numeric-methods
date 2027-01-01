'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, ChevronDown, Search } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { ExternalLink } from '@/components/shell/external-link';
import { isActivePath, NAVIGATION, type NavItem } from '@/components/shell/navigation';
import { SeasonHat } from '@/components/season/season-hat';
import { METHOD_CATEGORIES, METHODS, type MethodCategory } from '@/lib/methods';
import { useIsTauri } from '@/lib/use-is-tauri';
import packageJson from '@/package.json';
import logo from '@/public/logo.webp';

export const V2_URL = 'https://v2.sonli-usullar.uz';

/** Left column on wide screens, a sheet above the bottom deck on phones. */
export function Sidebar({ open, collapsed, onNavigate }: { open: boolean; collapsed: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  const isTauri = useIsTauri();
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const activeLinkRef = useRef<HTMLAnchorElement | null>(null);
  const activeCategory = NAVIGATION.find((item) => isActivePath(item.href, pathname))?.category;
  const [openCategories, setOpenCategories] = useState<ReadonlySet<MethodCategory>>(
    () => new Set(activeCategory ? [activeCategory] : []),
  );
  const [seenPathname, setSeenPathname] = useState(pathname);

  // Opening another method must reveal it, so expand its category.
  if (seenPathname !== pathname) {
    setSeenPathname(pathname);
    if (activeCategory) setOpenCategories((open) => new Set(open).add(activeCategory));
  }

  const toggleCategory = (category: MethodCategory) =>
    setOpenCategories((open) => {
      const next = new Set(open);
      if (!next.delete(category)) next.add(category);
      return next;
    });

  const visibleNavigation = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return NAVIGATION.filter(
      (item) =>
        !(isTauri && item.href === '/download') && t(item.label).toLowerCase().includes(needle),
    );
  }, [query, isTauri, t]);

  useEffect(() => {
    activeLinkRef.current?.scrollIntoView({ block: 'nearest' });
  }, [pathname]);

  const searching = query.trim() !== '';

  const renderLink = (item: NavItem) => {
    const active = isActivePath(item.href, pathname);
    return (
      <Link
        key={item.href}
        ref={active ? activeLinkRef : undefined}
        href={item.href}
        prefetch={false}
        onClick={onNavigate}
        className={`${item.mobileHidden ? 'max-md:hidden ' : ''}group relative flex items-center gap-[10px] min-h-[46px] px-[12px] w-full min-w-0 overflow-hidden border border-transparent rounded-[9px] text-[14.5px] font-semibold transition-colors duration-150 ${
          active
            ? 'bg-ink text-panel border-ink font-bold shadow-[0_10px_22px_-14px_var(--ink)] before:content-[""] before:absolute before:left-0 before:top-[10px] before:bottom-[10px] before:w-[3px] before:rounded-r-[3px] before:bg-brand'
            : 'text-muted hover:bg-bg-2 hover:text-ink hover:border-line'
        }`}
        aria-current={active ? 'page' : undefined}
      >
        <item.icon
          size={19}
          strokeWidth={active ? 2.4 : 2}
          className={`shrink-0 ${active ? 'text-brand' : ''}`}
        />
        <span className="flex-1 min-w-0 truncate pr-1">{t(item.label)}</span>
        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {item.badge && (
            <span
              className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-wider ${
                item.badge === 'test' ? 'border-cyan/30 bg-cyan/15 text-cyan' : 'border-brand/30 bg-brand/15 text-brand'
              }`}
            >
              {item.badge}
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
  };

  return (
      <aside
        id="app-sidebar"
        className={`ps-side-panel select-none fixed top-[var(--titlebar-h)] bottom-0 left-0 z-30 w-[272px] flex flex-col p-[26px_18px_18px] bg-panel border-r border-line transition-[transform,visibility] duration-300 ease-out overflow-hidden max-md:inset-x-0 max-md:top-auto max-md:bottom-[calc(68px+var(--sab))] max-md:h-[min(72vh,580px)] max-md:w-auto max-md:p-[10px_16px_16px] max-md:rounded-t-[24px] max-md:border-r-0 max-md:border-t max-md:border-line-2 max-md:shadow-[0_-28px_56px_-28px_rgba(0,0,0,.6)] ${
          open ? 'max-md:translate-y-0 max-md:visible' : 'max-md:translate-y-[110%] max-md:invisible'
        } ${collapsed ? 'md:-translate-x-full md:invisible' : ''}`}
        aria-label={t('nav.main_label')}
      >
        <span className="hidden max-md:block mx-auto mb-3 h-1.5 w-12 rounded-full bg-line-2" aria-hidden />
        <div className="hidden max-md:flex items-end justify-between pb-3 pl-1 shrink-0">
          <div>
            <span className="block font-mono text-[11px] font-semibold tracking-[.14em] uppercase text-muted">{t('nav.lab')}</span>
            <strong className="block mt-1 text-[20px] font-[650] tracking-[-.03em]">{t('deck.methods')}</strong>
          </div>
          <span className="font-mono text-[12px] font-semibold text-muted">{METHODS.length}</span>
        </div>
        <div className="relative z-10 flex items-center justify-between p-[6px_4px_20px_18px] shrink-0 max-md:hidden">
          <Link
            href="/"
            className="flex items-center gap-[12px]"
            aria-label={t('nav.home_label')}
          >
            <span className="grid place-items-center w-[46px] h-[46px]">
              <Image src={logo} width={40} height={40} alt="Sonli Usullar" />
            </span>
            <span className="flex flex-col leading-none">
              <strong className="relative self-start text-[15px] font-bold tracking-[.16em]">
                {t('app.title')}
                <SeasonHat className="-left-[13px] -top-[15px] w-[27px] -rotate-[20deg]" />
              </strong>
              <small className="mt-[7px] font-mono text-[11.5px] font-semibold tracking-[.08em] text-muted">
                {t('app.subtitle')}
              </small>
            </span>
          </Link>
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
            {visibleNavigation.filter((item) => !item.category).map(renderLink)}

            {METHOD_CATEGORIES.map((category) => {
              const items = visibleNavigation.filter((item) => item.category === category);
              if (items.length === 0) return null;
              // Search results are always shown, whatever was collapsed before.
              const expanded = searching || openCategories.has(category);
              const panelId = `sidebar-${category}`;
              return (
                <div key={category} className="flex flex-col min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleCategory(category)}
                    disabled={searching}
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    className={`flex items-center justify-between gap-2 min-h-[42px] w-full px-[12px] rounded-[9px] text-left font-mono text-[11px] font-semibold uppercase tracking-[.1em] transition-colors hover:bg-bg-2 hover:text-ink ${
                      category === activeCategory ? 'text-ink' : 'text-muted'
                    }`}
                  >
                    <span className="min-w-0 truncate">{t(`dashboard.cat_${category}`)}</span>
                    <ChevronDown
                      size={15}
                      className={`shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                      aria-hidden
                    />
                  </button>
                  <div id={panelId} hidden={!expanded} className="flex flex-col gap-[6px] min-w-0 pt-1">
                    {items.map(renderLink)}
                  </div>
                </div>
              );
            })}
          </nav>

          {visibleNavigation.length === 0 && (
            <p className="px-3 py-8 text-center text-[13.5px] text-muted">{t('deck.empty')}</p>
          )}

          {/* V2 Old Version Switcher */}
          <div className="my-3 pt-3 border-t border-line/60 w-full min-w-0">
            <ExternalLink
              href={V2_URL}
              className="group flex items-center justify-between min-h-[42px] px-3 rounded-lg border border-line bg-bg-2/50 text-muted hover:text-ink hover:border-brand/40 hover:bg-brand-soft/40 transition-colors text-[13px] font-semibold w-full min-w-0 overflow-hidden"
              title={t('nav.v2_tooltip')}
            >
              <span className="flex items-center gap-2 min-w-0 truncate">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan/40 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan" />
                </span>
                <span className="truncate">{t('nav.v2_link')}</span>
              </span>
              <span className="flex items-center gap-1 font-mono text-[11px] px-1.5 py-0.5 rounded border border-line-2 bg-panel text-muted group-hover:text-brand group-hover:border-brand/40 transition-colors shrink-0 ml-1.5">
                <span>v2.0</span>
                <ArrowUpRight size={12} />
              </span>
            </ExternalLink>
          </div>
        </div>

        {/* Bottom footer: version */}
        <div
          className="relative z-10 mt-auto pt-3 shrink-0 flex items-center gap-[10px] font-mono text-[11.5px] font-semibold tracking-[.14em] text-muted"
          aria-hidden
        >
          <span>v{packageJson.version}</span>
          <i className="ps-barcode flex-1 h-[12px] opacity-50" />
          <span>MK-1</span>
        </div>
      </aside>
  );
}
