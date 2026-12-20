import { describe, expect, it } from "vitest";
import { BACKUP_FILE_NAME, readBrowserBackup } from "./error-recovery";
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
