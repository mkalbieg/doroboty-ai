import { describe, expect, it } from "vitest";
import {
  BACKUP_FILE_NAME,
  ERROR_LOG_KEY,
  MAX_ERROR_LOG_ENTRIES,
  buildEntry,
  componentNames,
  errorCode,
  readBrowserBackup,
  readErrorLog,
  recordError,
  routeOf,
} from "./error-recovery";
import { STORAGE_KEY } from "./storage";

describe("error recovery backup", () => {
  it("returns the stored save exactly as written, even when it is not valid JSON", () => {
    const raw = "{ broken";
    const storage = { getItem: (key: string) => (key === STORAGE_KEY ? raw : null) };
    expect(readBrowserBackup(storage)).toBe(raw);
  });
  it("returns null when nothing is stored or storage is unavailable", () => {
    expect(readBrowserBackup({ getItem: () => null })).toBeNull();
    expect(readBrowserBackup(null)).toBeNull();
  });
  it("does not throw when reading storage fails", () => {
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readBrowserBackup(storage)).toBeNull();
  });
  it("uses a descriptive file name", () => {
    expect(BACKUP_FILE_NAME).toMatch(/\.json$/);
  });
});

function memory() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    values,
  };
}
const stack = "\n    at JobCard (http://x/a.js:1:1)\n    at JobsPage (http://x/a.js:2:2)";

describe("error code register", () => {
  it("derives the same code from the same type and components, and a different one otherwise", () => {
    expect(errorCode("TypeError", stack)).toBe(errorCode("TypeError", stack));
    expect(errorCode("TypeError", stack)).toMatch(/^E-[0-9A-F]{8}$/);
    expect(errorCode("RangeError", stack)).not.toBe(errorCode("TypeError", stack));
    expect(errorCode("TypeError", "\n    at Other (x)")).not.toBe(errorCode("TypeError", stack));
  });
  it("uses component names only, not file locations", () => {
    expect(componentNames(stack)).toEqual(["JobCard", "JobsPage"]);
  });
  it("never stores the message, and keeps only the route path", () => {
    const entry = buildEntry(
      new TypeError("Anna Kowalska, tel. 600 100 200"),
      stack,
      "#/oferty/ai-pm?q=secret",
      new Date("2026-01-02T03:04:05Z"),
    );
    expect(entry).toEqual({
      code: errorCode("TypeError", stack),
      at: "2026-01-02T03:04:05.000Z",
      kind: "TypeError",
      view: "/oferty/ai-pm",
    });
    expect(JSON.stringify(entry)).not.toMatch(/Kowalska|600|secret/);
  });
  it("falls back to a generic kind for non-errors and odd names", () => {
    expect(buildEntry("boom", null, "", new Date()).kind).toBe("Error");
    const odd = new Error("x");
    odd.name = "Anna Kowalska";
    expect(buildEntry(odd, null, "", new Date()).kind).toBe("Error");
    expect(routeOf("")).toBe("/");
  });
  it("keeps only the newest entries and survives unreadable storage", () => {
    const storage = memory();
    for (let i = 0; i < MAX_ERROR_LOG_ENTRIES + 5; i++)
      recordError(
        storage,
        buildEntry(new Error("x"), `\n    at C${i} (x)`, "#/", new Date(i * 1000)),
      );
    const log = readErrorLog(storage);
    expect(log).toHaveLength(MAX_ERROR_LOG_ENTRIES);
    expect(log.at(-1)?.at).toBe(new Date((MAX_ERROR_LOG_ENTRIES + 4) * 1000).toISOString());
    storage.values.set(ERROR_LOG_KEY, "{ not json");
    expect(readErrorLog(storage)).toEqual([]);
    storage.values.set(ERROR_LOG_KEY, JSON.stringify([{ code: "x", message: "private" }]));
    expect(readErrorLog(storage)).toEqual([]);
  });
  it("never throws when storage is missing or full", () => {
    const entry = buildEntry(new Error("x"), null, "#/", new Date());
    expect(recordError(null, entry)).toBe(false);
    expect(
      recordError(
        {
          getItem: () => null,
          setItem: () => {
            throw new Error("quota");
          },
        },
        entry,
      ),
    ).toBe(false);
  });
});
