'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Info, LayoutDashboard, Menu, Settings, X, type LucideIcon } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';

interface BottomDeckProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
  onNavigate: () => void;
}

interface DeckLinkItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const itemClass =
  'relative flex flex-col items-center justify-center gap-1 min-h-[52px] w-full min-w-0 rounded-[9px] border border-transparent font-mono text-[10.5px] font-semibold tracking-[.06em] uppercase transition-colors duration-150';
const activeClass =
  'text-brand bg-brand-soft border-brand/30 before:content-[""] before:absolute before:top-0 before:left-[30%] before:right-[30%] before:h-[3px] before:rounded-b-[3px] before:bg-brand';
const idleClass = 'text-muted hover:text-ink hover:bg-bg-2';

/**
 * Fixed bottom navigation for small screens. Keeps the primary controls
 * within thumb reach; the full method list opens in the drawer above it.
 */
export function BottomDeck({ menuOpen, onToggleMenu, onNavigate }: BottomDeckProps) {
  const pathname = usePathname();
  const { t } = useI18n();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  const leftItems: DeckLinkItem[] = [
    { href: '/', label: t('nav.workspace'), icon: LayoutDashboard },
  ];
  const rightItems: DeckLinkItem[] = [
    { href: '/about', label: t('nav.about'), icon: Info },
    { href: '/settings', label: t('nav.settings'), icon: Settings },
  ];

  const renderLink = ({ href, label, icon: Icon }: DeckLinkItem) => {
    const active = isActive(href);
    return (
      <Link
        key={href}
        href={href}
        prefetch={false}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={`${itemClass} ${active ? activeClass : idleClass}`}
      >
        <Icon size={20} strokeWidth={active ? 2.4 : 2} aria-hidden />
        <span className="truncate max-w-full">{label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label={t('deck.label')}
      className="fixed inset-x-0 bottom-0 z-[31] md:hidden border-t border-line bg-head-bg backdrop-blur-[12px] shadow-[var(--shadow)]"
    >
      <ul className="grid grid-cols-[repeat(4,minmax(0,1fr))] gap-1 px-2 pt-2 pb-[calc(8px+var(--sab))]">
        {leftItems.map((item) => (
          <li key={item.href} className="flex">{renderLink(item)}</li>
        ))}
        <li className="flex">
          <button
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="app-sidebar"
            className={`${itemClass} ${menuOpen ? activeClass : idleClass}`}
          >
            {menuOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
            <span className="truncate max-w-full">{t('deck.methods')}</span>
          </button>
        </li>
        {rightItems.map((item) => (
          <li key={item.href} className="flex">{renderLink(item)}</li>
        ))}
      </ul>
    </nav>
  );
}
