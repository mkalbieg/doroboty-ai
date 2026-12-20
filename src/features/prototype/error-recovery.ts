import { STORAGE_KEY, type StoragePort } from "./storage";

export const BACKUP_FILE_NAME = "doroboty-zapis-przegladarki.json";

/**
 * Raw browser save for the recovery screen. It is returned exactly as stored, without
 * parsing, so a broken save can still be downloaded. Never log or transmit the result.
 */
export function readBrowserBackup(storage: Pick<StoragePort, "getItem"> | null): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
