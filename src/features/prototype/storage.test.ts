import { describe, expect, it } from "vitest";
import { initialState } from "./model";
import legacySave from "./fixtures/legacy-save-81682a8.json" with { type: "json" };
import {
  MAX_IMPORT_BYTES,
  parseState,
  readState,
  saveState,
  serializeState,
  STORAGE_KEY,
  adoptExternalState,
} from "./storage";
function memory(raw: string | null = null) {
  const values = new Map(raw === null ? [] : [[STORAGE_KEY, raw]]);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}
describe("browser persistence and recovery", () => {
  it("round-trips a complete valid scenario", () => {
    const storage = memory();
    const s = initialState();
    saveState(storage, s);
    expect(readState(storage).state).toEqual(s);
    expect(parseState(serializeState(s))).toEqual(s);
  });
  it("protects incompatible/corrupt original saves", () => {
    for (const raw of ["{", JSON.stringify({ ...initialState(), version: 2 })]) {
      const storage = memory(raw);
      const loaded = readState(storage);
      expect(loaded.blocked).toBe(true);
      expect(loaded.original).toBe(raw);
      expect(storage.getItem(STORAGE_KEY)).toBe(raw);
    }
  });
  it("does not fail startup when storage access is denied", () => {
    expect(readState(null).state.jobs.length).toBeGreaterThan(0);
    expect(
      readState({
        getItem() {
          throw new Error("Denied");
        },
        setItem() {},
      }).blocked,
    ).toBe(true);
  });
  it("reports quota/write failure without altering the original", () => {
    const old = "old";
    const storage = {
      getItem: () => old,
      setItem() {
        throw new Error("QuotaExceededError");
      },
    };
    expect(() => saveState(storage, initialState())).toThrow("Wyeksportuj");
    expect(storage.getItem()).toBe(old);
  });
  it("rejects invalid references and oversized files", () => {
    const s = initialState();
    s.saved = [{ candidateId: "missing", jobId: s.jobs[0].id }];
    expect(() => parseState(JSON.stringify(s))).toThrow("Dotychczasowy stan");
    expect(() => parseState(" ".repeat(MAX_IMPORT_BYTES + 1))).toThrow("za duży");
  });
  it("accepts legacy appearance preferences without changing scenario data", () => {
    const state = initialState();
    for (const theme of ["dark", "system", "light"]) {
      expect(parseState(JSON.stringify({ ...state, theme }))).toEqual(state);
    }
  });
});
describe("changes made in another tab", () => {
  it("adopts a valid newer scenario", () => {
    const s = initialState();
    expect(adoptExternalState(serializeState(s))).toEqual(s);
  });
  it("ignores a removed key, broken JSON, invalid data and oversized data", () => {
    expect(adoptExternalState(null)).toBeNull();
    expect(adoptExternalState("{ broken")).toBeNull();
    expect(adoptExternalState(JSON.stringify({ version: 999 }))).toBeNull();
    expect(adoptExternalState(" ".repeat(MAX_IMPORT_BYTES + 1))).toBeNull();
  });
});
describe("saves written by an earlier release", () => {
  // Generated with the model of commit 81682a8 (before the work example): one submitted
  // application and one draft, synthetic personas only.
  const legacy = JSON.stringify(legacySave);
  it("still loads and keeps the user's application and draft", () => {
    const state = parseState(legacy);
    expect(state.applications.length).toBeGreaterThan(0);
    expect(state.drafts.at(-1)?.answer).toBe("szkic");
    expect(state.applications[0].contribution).toBeUndefined();
  });
  it("is read from browser storage without being treated as unreadable", () => {
    const read = readState(memory(legacy));
    expect(read.blocked).toBe(false);
    expect(read.issue).toBe("");
  });
  it("survives a save and load cycle after the new release writes it", () => {
    const state = parseState(legacy);
    const storage = memory();
    saveState(storage, state);
    expect(readState(storage).state).toEqual(state);
  });
});
