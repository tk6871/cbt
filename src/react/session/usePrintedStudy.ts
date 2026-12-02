/* 배포된 문제·해설 전사를 읽고 공유 스냅샷을 React에 전달한다. */

import { useEffect, useSyncExternalStore } from 'react';
import { fetchJson } from '../../cbt/fetchJson';
import type { PrintedStudyData } from '../../cbt/printedStudy';
import { applyPrintedStudyErrata } from '../../cbt/printedStudyErrata';

type Groups<T> = [string[], T][];
type Archive = {
  books: Groups<PrintedStudyData['books'][string]>;
  assets: Groups<PrintedStudyData['assets'][string]>;
  placements: PrintedStudyData['placements'];
  solutions?: PrintedStudyData['solutions'];
};

// 여러 문항을 한 번에 열어도 전사 자료를 한 번만 읽고 같은 결과를 구독한다.
const listeners = new Set<() => void>();
const snapshot = () => window.CBT_PRINTED_STUDY;
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) clearRetry();
  };
}

function expand<T>(groups: Groups<T>): Record<string, T> {
  const records: Record<string, T> = Object.create(null);
  for (const [keys, value] of groups) {
    for (const key of keys) records[key] = value;
  }
  return records;
}

let pending: Promise<void> | undefined;
let retryAfter = 0;
const failedSnapshot = () => retryAfter > 0;

export function retryPrintedStudy() {
  clearRetry();
  retryAfter = 0;
  return loadPrintedStudy();
}
let retryTimer: number | undefined;
function clearRetry() {
  window.clearTimeout(retryTimer);
  retryTimer = undefined;
}

// 같은 전사 묶음을 여러 카드가 요청해도 하나의 공유 스냅샷만 만든다.
export function loadPrintedStudy(retry = true): Promise<void> {
  if (pending) return pending;
  if (snapshot() || Date.now() < retryAfter) return Promise.resolve();
  pending = fetchArchive(retry).finally(() => {
    pending = undefined;
  });
  return pending;
}

async function fetchArchive(retry: boolean) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="cbt-study-data"]');
  if (!meta || document.documentElement.dataset.bundledAssets === 'true') return;
  try {
    const archive = await fetchJson<Archive>(meta.content, 60000, {
      integrity: meta.dataset.integrity,
      credentials: 'omit',
    });
    window.CBT_PRINTED_STUDY = applyPrintedStudyErrata({
      books: expand(archive.books),
      assets: expand(archive.assets),
      placements: archive.placements,
      solutions: archive.solutions,
    });
    clearRetry();
    retryAfter = 0;
    for (const listener of listeners) listener();
  } catch {
    // Keep the existing question bank usable while the separate host is unavailable.
    retryAfter = Date.now() + 10000;
    for (const listener of listeners) listener();
    if (retry && listeners.size) {
      retryTimer = window.setTimeout(() => {
        retryTimer = undefined;
        if (listeners.size) void loadPrintedStudy(false);
      }, 10000);
    }
  }
}

if (typeof window !== 'undefined')
  window.addEventListener('online', () => {
    clearRetry();
    retryAfter = 0;
    if (listeners.size) void loadPrintedStudy();
  });

export function usePrintedStudy(enabled = true) {
  useEffect(() => {
    if (enabled) void loadPrintedStudy();
  }, [enabled]);
  return useSyncExternalStore(subscribe, snapshot);
}

export function usePrintedStudyFailure() {
  return useSyncExternalStore(subscribe, failedSnapshot);
}

// Counts and start buttons wait together when the verified archive can improve a filter.
export function usePrintedStudyForFilters(enabled: boolean) {
  const data = usePrintedStudy(enabled);
  const failed = usePrintedStudyFailure();
  const waiting =
    enabled &&
    !data &&
    !failed &&
    Boolean(document.querySelector('meta[name="cbt-study-data"]')) &&
    document.documentElement.dataset.bundledAssets !== 'true';
  return { data, waiting, failed };
}
