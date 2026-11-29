import type { BackupSnapshot } from './types';

const STORAGE_KEY = 'lifeng_guest_backup_v1';

export interface LocalBackup {
  savedAt: number;
  snapshot: BackupSnapshot;
}

const isValidSnapshot = (value: unknown): value is BackupSnapshot => {
  if (!value || typeof value !== 'object') return false;
  const snapshot = value as BackupSnapshot;
  return snapshot.version === 1
    && Array.isArray(snapshot.progress)
    && Array.isArray(snapshot.events)
    && Array.isArray(snapshot.attempts)
    && Array.isArray(snapshot.exams)
    && !!snapshot.career
    && Array.isArray(snapshot.career.cases);
};

export function saveLocalSnapshot(snapshot: BackupSnapshot) {
  try {
    const payload: LocalBackup = { savedAt: Date.now(), snapshot };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    window.dispatchEvent(new CustomEvent('lifeng:local-backup', { detail: { savedAt: payload.savedAt } }));
  } catch {
    // Local storage may be unavailable in restricted browsing contexts.
  }
}

export function readLocalSnapshot(): LocalBackup | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalBackup;
    if (!parsed || typeof parsed.savedAt !== 'number' || !isValidSnapshot(parsed.snapshot)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearLocalSnapshot() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function downloadSnapshot(snapshot: BackupSnapshot) {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `lifeng-local-backup-${date}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readSnapshotFile(file: File): Promise<BackupSnapshot> {
  const text = await file.text();
  const parsed = JSON.parse(text) as unknown;
  if (!isValidSnapshot(parsed)) throw new Error('这不是有效的砺锋本地备份文件');
  return parsed;
}
