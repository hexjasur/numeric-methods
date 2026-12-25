import { NOTE_PARAM } from '@/lib/example-link';
import { METHODS, type MethodId } from '@/lib/methods';

/** A problem that was solved on this device. Nothing of it leaves the browser. */
export interface RecentExample {
  id: MethodId;
  /** Address of the method page with the example in it. */
  href: string;
  /** Problem and answer in one line. */
  text: string;
}

const KEY = 'recent-examples';
const EVENT = 'recent-examples-change';
const MAX = 6;
const NONE: RecentExample[] = [];

function parse(raw: string | null): RecentExample[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return NONE;
    return list
      .filter(
        (item): item is RecentExample =>
          typeof item?.text === 'string' &&
          METHODS.some(({ id, href }) => id === item.id && String(item.href).startsWith(`${href}?`)),
      )
      .slice(0, MAX);
  } catch {
    return NONE;
  }
}

let cachedRaw: string | null = null;
let cached = NONE;

/** Newest first. The same array is returned until the stored list changes. */
export function getRecentExamples(): RecentExample[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked: there is nothing to continue
  }
  if (raw !== cachedRaw) [cachedRaw, cached] = [raw, parse(raw)];
  return cached;
}

function save(list: RecentExample[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage can be blocked or full; the list is only a convenience
  }
  window.dispatchEvent(new Event(EVENT));
}

export const clearRecentExamples = () => save([]);

/** Remembers the example in the address bar. `summary` is "Method: problem → answer". */
export function rememberExample(summary: string): void {
  const { pathname, search } = window.location;
  const method = METHODS.find(({ href }) => href === pathname.replace(/\/$/, ''));
  if (!method || !search) return;
  const href = `${method.href}${search}`;
  const text = summary.slice(summary.indexOf(': ') + 2).slice(0, 300);
  const rest = getRecentExamples().filter((item) => item.href !== href);
  save([{ id: method.id, href, text }, ...rest].slice(0, MAX));
}

/** Name given to the example when it was shared, if there is one. */
export function exampleNote({ href }: RecentExample): string {
  return new URLSearchParams(href.slice(href.indexOf('?'))).get(NOTE_PARAM)?.trim() ?? '';
}

export function subscribeRecentExamples(callback: () => void): () => void {
  window.addEventListener(EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}
