// ---------------------------------------------------------------------------
// Task history session boundary (2.5.1 stage 6)
// ---------------------------------------------------------------------------

/**
 * 「后台任务」历史按应用会话清理的边界。
 *
 * 用户要求每次软件重启后不再显示上一会话已完成、失败、取消的终态记录，同时
 * 保留当前会话的终态、以及所有排队 / 运行 / 暂停等仍需恢复的任务。这里用
 * `sessionStorage` 记录本次窗口会话的开始时间：渲染进程 reload 属于同一会话，
 * 重新启动应用会得到新的 sessionStorage，因此重启边界与真实进程生命周期一致。
 *
 * 只在渲染层过滤展示，不删除 SQLite 里的任务行、产物、诊断日志或恢复线索。
 */
export const TASK_HISTORY_SESSION_KEY = "superApi.task-history-session.v1";

export const TERMINAL_JOB_STATUSES = [
  "succeeded",
  "failed",
  "cancelled",
  "interrupted",
] as const;

export type TerminalJobStatus = (typeof TERMINAL_JOB_STATUSES)[number];

export type JobLike = {
  readonly status: string;
  readonly updatedAt?: string;
  readonly createdAt?: string;
};

function sessionStore(): Storage | null {
  try {
    return (globalThis as { sessionStorage?: Storage }).sessionStorage ?? null;
  } catch {
    return null;
  }
}

/** Session start (ISO). Persisted for the lifetime of the renderer window. */
export function taskHistorySessionStart(): string {
  const store = sessionStore();
  const now = new Date().toISOString();
  if (!store) return now;
  try {
    const existing = store.getItem(TASK_HISTORY_SESSION_KEY);
    if (existing !== null && Number.isFinite(Date.parse(existing))) return existing;
    store.setItem(TASK_HISTORY_SESSION_KEY, now);
    return now;
  } catch {
    return now;
  }
}

export function isTerminalJobStatus(status: string): boolean {
  return (TERMINAL_JOB_STATUSES as readonly string[]).includes(status);
}

/**
 * 上一会话遗留、且已进入终态的任务：从列表中隐藏。
 * 时间戳无法解析时保守保留，避免把可恢复任务误删。
 */
export function isPreviousSessionTerminalJob(
  job: JobLike,
  cutoffIso: string,
): boolean {
  if (!isTerminalJobStatus(job.status)) return false;
  const cutoff = Date.parse(cutoffIso);
  const stamp = Date.parse(job.updatedAt ?? job.createdAt ?? "");
  if (!Number.isFinite(cutoff) || !Number.isFinite(stamp)) return false;
  return stamp < cutoff;
}

export function filterSessionJobs<T extends JobLike>(
  jobs: readonly T[],
  cutoffIso: string,
): T[] {
  return jobs.filter((job) => !isPreviousSessionTerminalJob(job, cutoffIso));
}

export interface VisibleJobCounts {
  queued: number;
  running: number;
  paused: number;
  succeeded: number;
  failed: number;
  cancelled: number;
  interrupted: number;
}

/** 计数从「当前可见任务」派生，避免旧会话计数与新列表不一致。 */
export function countVisibleJobStatuses(
  jobs: readonly JobLike[],
): VisibleJobCounts {
  const counts: VisibleJobCounts = {
    queued: 0,
    running: 0,
    paused: 0,
    succeeded: 0,
    failed: 0,
    cancelled: 0,
    interrupted: 0,
  };
  for (const job of jobs) {
    switch (job.status) {
      case "queued":
        counts.queued += 1;
        break;
      case "running":
        counts.running += 1;
        break;
      case "paused":
        counts.paused += 1;
        break;
      case "succeeded":
        counts.succeeded += 1;
        break;
      case "failed":
        counts.failed += 1;
        break;
      case "cancelled":
        counts.cancelled += 1;
        break;
      case "interrupted":
        counts.interrupted += 1;
        break;
      default:
        break;
    }
  }
  return counts;
}