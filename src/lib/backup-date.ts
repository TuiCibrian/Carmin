import 'expo-sqlite/localStorage/install';

export const BACKUP_DATE = 'carmin.backupAt';

export function markBackup(): void {
  localStorage.setItem(BACKUP_DATE, String(Date.now()));
}

/** Días desde la última copia; la primera vez empieza a contar desde hoy. */
export function backupAge(now: number): number {
  const at = Number(localStorage.getItem(BACKUP_DATE));
  if (!at) {
    localStorage.setItem(BACKUP_DATE, String(now));
    return 0;
  }
  return Math.max(0, Math.floor((now - at) / 86_400_000));
}
