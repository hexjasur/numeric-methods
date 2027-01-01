'use client';

import { useId, useRef, useState, useSyncExternalStore } from 'react';
import { Check, Copy, Link2, Send, X } from 'lucide-react';
import { useI18n } from '@/components/i18n-provider';
import { TOOL_BUTTON } from '@/components/ui/copy-button';
import { useToast } from '@/components/ui/toast';
import { siteConfig } from '@/lib/config';
import { NOTE_PARAM } from '@/lib/example-link';
import { useIsTauri } from '@/lib/use-is-tauri';

// Name or short note that travels with a shared example: ?note=...
const SHARE_NOTE_MAX = 140;

function readNote(search: string): string {
  return (new URLSearchParams(search).get(NOTE_PARAM) ?? '').trim().slice(0, SHARE_NOTE_MAX);
}

/** Link to the example on the screen, with its note (or without one when it is empty). */
function shareUrl(note: string, isTauri: boolean): string {
  const { pathname, search, origin } = window.location;
  // The address inside the desktop and Android app works only there, so the site is used
  const url = new URL(`${pathname}${search}`, isTauri ? siteConfig.url : origin);
  if (note.trim()) url.searchParams.set(NOTE_PARAM, note.trim());
  else url.searchParams.delete(NOTE_PARAM);
  return url.toString();
}

const noopSubscribe = () => () => {};

/** Shows the note of an opened link as a floating toast until the reader closes it. */
export function SharedNote() {
  const { t } = useI18n();
  // The server render and the first client render both see '', so hydration matches
  const note = useSyncExternalStore(
    noopSubscribe,
    () => readNote(window.location.search),
    () => '',
  );
  const [dismissed, setDismissed] = useState<string | null>(null);
  if (!note || note === dismissed) return null;
  // Colours follow the top loader gradient and adapt to light and dark themes.
  return (
    <div
      role="note"
      className="fixed inset-x-4 top-[calc(80px+var(--titlebar-h))] z-40 mx-auto flex max-w-md items-start gap-3 overflow-hidden rounded-xl border border-line px-4 py-3 shadow-xl bg-[linear-gradient(135deg,color-mix(in_srgb,var(--brand)_10%,var(--panel)),color-mix(in_srgb,var(--cyan)_10%,var(--panel)))]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px] bg-[linear-gradient(90deg,var(--brand)_0%,#ff8c42_55%,var(--cyan)_100%)]"
      />
      <div className="min-w-0 flex-1">
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[.12em] text-ink-2">
          {t('share.banner_label')}
        </div>
        <p className="mt-1 break-words text-[14px] text-ink">{note}</p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(note)}
        aria-label={t('share.banner_dismiss')}
        className="shrink-0 rounded-md p-1 text-muted hover:text-ink"
      >
        <X size={16} />
      </button>
    </div>
  );
}

/** Button with the dialog that names the example and hands out its link. */
export function ShareExample({ onOpen }: { onOpen: () => void }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const isTauri = useIsTauri();
  const titleId = useId();
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();
  // Phones offer Telegram and other apps here; browsers without it only copy
  const canSend = useSyncExternalStore(noopSubscribe, () => 'share' in navigator, () => false);

  const open = () => {
    onOpen();
    dialogRef.current?.showModal();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(note, isTauri));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      close();
      showToast('error', t('actions.copy_error'));
    }
  };
  const send = async () => {
    try {
      await navigator.share({ title: note.trim() || document.title, url: shareUrl(note, isTauri) });
      close();
    } catch {
      // Closed without choosing an app: the dialog stays, the link can still be copied
    }
  };

  // The browser itself traps the focus, closes on Escape and returns the focus afterwards
  return (
    <>
      <button type="button" className={`mt-3 ${TOOL_BUTTON}`} onClick={open}>
        <Link2 size={14} /> {t('share.title')}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-line bg-panel p-0 text-ink shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id={titleId} className="text-lg font-bold text-ink">
              {t('share.title')}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label={t('share.close')}
              className="rounded-md p-1 text-muted hover:text-ink"
            >
              <X size={18} />
            </button>
          </div>

          <label className="mt-4 block">
            <span className="mb-1 flex items-center justify-between text-xs font-semibold text-ink">
              <span>{t('share.note_label')}</span>
              <span className="font-mono text-muted">
                {note.length}/{SHARE_NOTE_MAX}
              </span>
            </span>
            <textarea
              autoFocus
              rows={2}
              maxLength={SHARE_NOTE_MAX}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('share.note_placeholder')}
              className="w-full resize-none rounded-lg border border-line bg-bg-2 px-3 py-2 text-sm text-ink outline-none focus:border-brand"
            />
          </label>
          <p className="mt-2 text-xs leading-relaxed text-muted">{t('share.hint')}</p>

          <div className="mt-4 flex gap-2.5">
            <button
              type="button"
              onClick={copy}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2.5 font-semibold text-brand-ink hover:opacity-90"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? t('share.copied') : t('share.copy')}
            </button>
            {canSend && (
              <button
                type="button"
                onClick={send}
                className="flex items-center justify-center gap-2 rounded-lg border border-line-2 bg-bg-2 px-4 py-2.5 font-semibold text-ink hover:border-brand hover:text-brand"
              >
                <Send size={16} /> {t('share.send')}
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
