// Scan history lives on the device only (localStorage). Max 30 entries.
import type { CheckResponse, Verdict } from "./engine/types";
import type { Lang } from "./i18n";

export interface HistoryEntry {
  id: string;
  date: string;
  verdict: Verdict;
  product?: string;
  batch?: string;
  expiry?: string;
  thumb?: string;
  sample?: boolean;
  lang: Lang;
  /** Kept so tapping an old entry can reopen the result. */
  response: CheckResponse;
}

const KEY = "ndc.history";
export const HISTORY_LIMIT = 30;

export function getHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? (list as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function write(list: HistoryEntry[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function addHistory(entry: HistoryEntry): void {
  const list = [entry, ...getHistory().filter((e) => e.id !== entry.id)].slice(0, HISTORY_LIMIT);
  if (write(list)) return;
  // Quota hit: drop thumbnails, then older entries.
  const slim = list.map((e) => ({ ...e, thumb: undefined }));
  if (write(slim)) return;
  write(slim.slice(0, 10));
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
