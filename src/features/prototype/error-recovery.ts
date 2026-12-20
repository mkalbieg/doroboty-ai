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

export const ERROR_LOG_KEY = "doroboty.errors.v1";
export const MAX_ERROR_LOG_ENTRIES = 20;

export interface ErrorLogEntry {
  /** Stable code, e.g. "E-1A2B3C4D", derived from the error type and component names only. */
  code: string;
  at: string;
  /** Error constructor name such as "TypeError"; never the message. */
  kind: string;
  /** Hash route without query string or fragment contents, e.g. "/oferty/slug". */
  view: string;
}
export interface ErrorLogPort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function fnv1a(text: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).toUpperCase().padStart(8, "0");
}
/** Only identifiers are used. The message and the stack text can hold private free text. */
export function componentNames(componentStack: string | null | undefined, limit = 8) {
  return [...(componentStack ?? "").matchAll(/\bat\s+([A-Za-z_$][\w$]*)/g)]
    .map((m) => m[1])
    .slice(0, limit);
}
export function errorCode(kind: string, componentStack: string | null | undefined) {
  return `E-${fnv1a(`${kind}|${componentNames(componentStack).join(">")}`)}`;
}
export function routeOf(hash: string) {
  const path = hash.replace(/^#/, "").split("?")[0] ?? "";
  return path.startsWith("/") ? path.slice(0, 120) : "/";
}
export function buildEntry(
  error: unknown,
  componentStack: string | null | undefined,
  hash: string,
  now = new Date(),
): ErrorLogEntry {
  const kind =
    error instanceof Error && /^[A-Za-z]\w{0,40}$/.test(error.name) ? error.name : "Error";
  return {
    code: errorCode(kind, componentStack),
    at: now.toISOString(),
    kind,
    view: routeOf(hash),
  };
}
function isEntry(value: unknown): value is ErrorLogEntry {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.code === "string" &&
    /^E-[0-9A-F]{8}$/.test(v.code) &&
    typeof v.at === "string" &&
    typeof v.kind === "string" &&
    typeof v.view === "string"
  );
}
export function readErrorLog(storage: Pick<ErrorLogPort, "getItem"> | null): ErrorLogEntry[] {
  if (!storage) return [];
  try {
    const parsed: unknown = JSON.parse(storage.getItem(ERROR_LOG_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(-MAX_ERROR_LOG_ENTRIES) : [];
  } catch {
    return [];
  }
}
/** Appends an entry, keeping the newest MAX_ERROR_LOG_ENTRIES. Never throws. */
export function recordError(storage: ErrorLogPort | null, entry: ErrorLogEntry): boolean {
  if (!storage) return false;
  try {
    const next = [...readErrorLog(storage), entry].slice(-MAX_ERROR_LOG_ENTRIES);
    storage.setItem(ERROR_LOG_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}
