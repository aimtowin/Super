import { describe, expect, it } from "vitest";

import {
  TASK_HISTORY_SESSION_KEY,
  countVisibleJobStatuses,
  filterSessionJobs,
  isPreviousSessionTerminalJob,
  isTerminalJobStatus,
  taskHistorySessionStart,
} from "../../src/renderer/task-history-session";

const SESSION_START = "2026-12-03T01:00:00.000Z";

describe("task history session boundary", () => {
  it("treats only finished statuses as terminal", () => {
    for (const status of ["succeeded", "failed", "cancelled", "interrupted"]) {
      expect(isTerminalJobStatus(status)).toBe(true);
    }
    for (const status of ["queued", "running", "paused"]) {
      expect(isTerminalJobStatus(status)).toBe(false);
    }
  });

  it("hides previous-session terminal jobs", () => {
    expect(
      isPreviousSessionTerminalJob(
        { status: "succeeded", updatedAt: "2026-12-02T20:00:00.000Z" },
        SESSION_START,
      ),
    ).toBe(true);
    expect(
      isPreviousSessionTerminalJob(
        { status: "failed", updatedAt: "2026-12-03T01:30:00.000Z" },
        SESSION_START,
      ),
    ).toBe(false);
  });

  it("keeps active jobs from a previous session so they stay recoverable", () => {
    for (const status of ["queued", "running", "paused"]) {
      expect(
        isPreviousSessionTerminalJob(
          { status, updatedAt: "2026-12-01T10:00:00.000Z" },
          SESSION_START,
        ),
      ).toBe(false);
    }
  });

  it("keeps records whose timestamp cannot be parsed instead of dropping them", () => {
    expect(
      isPreviousSessionTerminalJob(
        { status: "failed", updatedAt: "not-a-date" },
        SESSION_START,
      ),
    ).toBe(false);
  });

  it("falls back to createdAt when updatedAt is absent", () => {
    expect(
      isPreviousSessionTerminalJob(
        { status: "cancelled", createdAt: "2026-12-02T08:00:00.000Z" },
        SESSION_START,
      ),
    ).toBe(true);
  });

  it("filters a mixed list to the current session's visible jobs", () => {
    const jobs = [
      { status: "succeeded", updatedAt: "2026-12-02T20:00:00.000Z" },
      { status: "failed", updatedAt: "2026-12-02T21:00:00.000Z" },
      { status: "paused", updatedAt: "2026-12-02T22:00:00.000Z" },
      { status: "succeeded", updatedAt: "2026-12-03T01:10:00.000Z" },
    ];
    const visible = filterSessionJobs(jobs, SESSION_START);
    expect(visible.map((job) => job.status)).toEqual(["paused", "succeeded"]);
  });

  it("derives counters from the visible list", () => {
    const counts = countVisibleJobStatuses([
      { status: "queued" },
      { status: "running" },
      { status: "running" },
      { status: "paused" },
      { status: "succeeded" },
      { status: "cancelled" },
      { status: "unknown-status" },
    ]);
    expect(counts).toEqual({
      queued: 1,
      running: 2,
      paused: 1,
      succeeded: 1,
      failed: 0,
      cancelled: 1,
      interrupted: 0,
    });
  });
});

describe("task history session start", () => {
  it("returns a single stable timestamp for the lifetime of the window", () => {
    const storage = new Map<string, string>();
    const original = globalThis.sessionStorage;
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
      },
    });
    try {
      const first = taskHistorySessionStart();
      const second = taskHistorySessionStart();
      expect(second).toBe(first);
      expect(storage.get(TASK_HISTORY_SESSION_KEY)).toBe(first);
      expect(Number.isFinite(Date.parse(first))).toBe(true);
    } finally {
      if (original === undefined) {
        Reflect.deleteProperty(globalThis, "sessionStorage");
      } else {
        Object.defineProperty(globalThis, "sessionStorage", {
          configurable: true,
          value: original,
        });
      }
    }
  });
});