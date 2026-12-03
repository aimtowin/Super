import { Icon } from "./Icons";
import { iconActionAttrs } from "./icon-action-attrs";
import { useT } from "./i18n";
import {
  countVisibleJobStatuses,
  filterSessionJobs,
} from "./task-history-session";
import { DialogShell } from "./ui/patterns";
import { Tooltip } from "./ui/primitives/Tooltip";
import {
  formatPluginJobError,
  formatPluginJobProgressMessage,
  formatPluginJobProgressSummary,
  getPluginJobDisplayProgress,
} from "./plugin-job-display";
import type {
  MediaJobStatus,
  AiJobStatus,
  PluginJobStatus,
  LinkedFolderRemovalJobStatus,
  LinkedFolderIndexJobStatus,
} from "../shared/library-api";

function MediaJobAssetLabel({
  assetName,
  fallback,
}: {
  assetName: string | null | undefined;
  fallback: string;
}) {
  const label = assetName ?? fallback;
  const content = (
    <span className="media-jobs-grid-cell media-jobs-asset-name">
      {label}
    </span>
  );

  return assetName ? <Tooltip label={assetName}>{content}</Tooltip> : content;
}

export interface MediaJobsDialogProps {
  open: boolean;
  mediaJobs: MediaJobStatus | null;
  mediaJobsLoading: boolean;
  aiJobs: AiJobStatus | null;
  pluginJobs: PluginJobStatus | null;
  linkedFolderRemovalJobs: LinkedFolderRemovalJobStatus | null;
  linkedFolderIndexJobs?: LinkedFolderIndexJobStatus | null;
  onClose: () => void;
  onControlMediaJobs: (
    action: "pause" | "resume" | "cancel" | "retry",
    jobIds?: string[],
  ) => void;
  onControlAiJobs: (
    action: "pause" | "resume" | "cancel" | "retry",
    jobIds?: string[],
  ) => void;
  onControlLinkedFolderRemoval: (action: "pause" | "resume", jobIds?: string[]) => void;
  onControlLinkedFolderIndex?: (action: "pause" | "resume", jobIds?: string[]) => void;
  /** Reveal main-process log (Super-iokf). */
  onRevealAppLog?: () => void;
  /** Open the in-app, recent diagnostics view. */
  onViewAppLog?: () => void;
  /**
   * 2.5.1 阶段 6：本次软件会话开始时间（ISO）。上一会话遗留的已完成/失败/
   * 取消任务仍保留在数据库中，但不再显示在任务页面。
   */
  historyCutoff?: string | null;
}

export function MediaJobsDialog({
  open,
  mediaJobs,
  mediaJobsLoading,
  aiJobs,
  pluginJobs,
  linkedFolderRemovalJobs,
  linkedFolderIndexJobs,
  onClose,
  onControlMediaJobs,
  onControlAiJobs,
  onControlLinkedFolderRemoval,
  onControlLinkedFolderIndex = () => undefined,
  onRevealAppLog,
  onViewAppLog,
  historyCutoff = null,
}: MediaJobsDialogProps) {
  const t = useT();
  const mediaControlsPending = mediaJobsLoading;
  // 重启后只显示本次会话的任务历史；排队/运行/暂停任务始终保留以便恢复。
  const cutoff = historyCutoff;
  const visibleMediaJobs = mediaJobs === null
    ? null
    : (() => {
        const jobs = cutoff
          ? filterSessionJobs(mediaJobs.jobs, cutoff)
          : mediaJobs.jobs;
        return { ...countVisibleJobStatuses(jobs), jobs };
      })();
  const visibleAiJobs = aiJobs === null
    ? null
    : (() => {
        const jobs = cutoff ? filterSessionJobs(aiJobs.jobs, cutoff) : aiJobs.jobs;
        return { ...countVisibleJobStatuses(jobs), jobs };
      })();
  const visiblePluginJobs = pluginJobs === null
    ? null
    : (() => {
        const jobs = cutoff
          ? filterSessionJobs(pluginJobs.jobs, cutoff)
          : pluginJobs.jobs;
        return { ...countVisibleJobStatuses(jobs), jobs };
      })();
  if (!open) return null;

  return (
    <div className="dialog-backdrop" role="presentation">
      <DialogShell
        className="create-dialog create-dialog-wide"
        dialogId="media-jobs-dialog"
        headerActions={
          <button
            className="dialog-close"
            onClick={onClose}
            type="button"
            {...iconActionAttrs(t("dialog.mediaJobs.closeAria"))}
          >
            <Icon name="close" size={16} />
          </button>
        }
        onRequestClose={onClose}
        style={{ padding: 0 }}
        title={t("dialog.mediaJobs.title")}
      >
        {mediaJobsLoading && !visibleMediaJobs ? (
          <p className="field-help">{t("dialog.mediaJobs.loading")}</p>
        ) : visibleMediaJobs ? (
          <>
            <p className="field-help">
              {t("dialog.mediaJobs.summary", {
                queued: visibleMediaJobs.queued,
                running: visibleMediaJobs.running,
                paused: visibleMediaJobs.paused,
                failed: visibleMediaJobs.failed,
                completed: visibleMediaJobs.succeeded,
              })}
            </p>
            <div className="dialog-actions dialog-actions-start is-spaced">
              <button
                className="secondary-button"
                disabled={mediaControlsPending || visibleMediaJobs.queued + visibleMediaJobs.running === 0}
                onClick={() => void onControlMediaJobs("pause")}
                type="button"
              >
                {t("dialog.mediaJobs.pauseAll")}
              </button>
              <button
                className="secondary-button"
                disabled={mediaControlsPending || visibleMediaJobs.paused === 0}
                onClick={() => void onControlMediaJobs("resume")}
                type="button"
              >
                {t("dialog.mediaJobs.resumePaused")}
              </button>
              <button
                className="secondary-button"
                disabled={
                  mediaControlsPending || visibleMediaJobs.queued +
                    visibleMediaJobs.running +
                    visibleMediaJobs.paused ===
                  0
                }
                onClick={() => void onControlMediaJobs("cancel")}
                type="button"
              >
                {t("dialog.mediaJobs.cancelIncomplete")}
              </button>
              <button
                className="secondary-button"
                disabled={mediaControlsPending || visibleMediaJobs.failed === 0}
                onClick={() =>
                  void onControlMediaJobs(
                    "retry",
                    visibleMediaJobs.jobs
                      .filter((job) => job.status === "failed")
                      .map((job) => job.jobId),
                  )
                }
                type="button"
              >
                {t("dialog.mediaJobs.retryFailed")}
              </button>
            </div>
            <div
              style={{
                maxHeight: 330,
                overflow: "auto",
                borderTop: "1px solid var(--border)",
              }}
            >
              {visibleMediaJobs.jobs.length ? (
                visibleMediaJobs.jobs.map((job) => (
                  <div
                    key={job.jobId}
                    style={{
                      borderBottom: "1px solid var(--border)",
                      padding: "6px 2px",
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gap: 8,
                        gridTemplateColumns:
                          "minmax(0, 1.4fr) minmax(0, 1.2fr) 90px minmax(0, 2fr)",
                        fontSize: "calc(11px * var(--app-font-scale))",
                      }}
                    >
                      <MediaJobAssetLabel
                        assetName={job.assetName}
                        fallback={t("dialog.mediaJobs.libraryScope")}
                      />
                      <span className="media-jobs-grid-cell">
                        {job.kind
                          .replace("generate_", "")
                          .replaceAll("_", " ")}
                      </span>
                      <strong className="media-jobs-grid-cell">{job.status}</strong>
                      <span
                        className="media-jobs-grid-cell"
                        title={job.errorCode ?? undefined}
                      >
                        {job.errorDetail ??
                          job.errorCode ??
                          `${Math.round(job.progress * 100)}%`}
                      </span>
                    </div>
                    {job.status === "running" && (
                      <div className="task-progress-track">
                        <div
                          className="task-progress-fill"
                          style={{
                            width: `${Math.max(0, Math.min(1, job.progress)) * 100}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="field-help">{t("dialog.mediaJobs.empty")}</p>
              )}
            </div>
            {linkedFolderRemovalJobs && linkedFolderRemovalJobs.jobs.length > 0 && (
              <section
                style={{
                  borderTop: "1px solid var(--border)",
                  marginTop: 16,
                  paddingTop: 12,
                }}
              >
                <h3 className="media-jobs-section-title">
                  {t("dialog.mediaJobs.linkedRemovalSection")}
                </h3>
                {linkedFolderRemovalJobs.jobs.map((job) => {
                  const progress = job.totalAssets === 0
                    ? (job.status === "succeeded" ? 1 : 0)
                    : Math.max(0, Math.min(1, job.removedAssets / job.totalAssets));
                  return (
                    <div
                      key={job.jobId}
                      style={{ borderBottom: "1px solid var(--border)", padding: "8px 2px" }}
                    >
                      <div
                        style={{
                          display: "grid",
                          gap: 8,
                          gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) auto",
                          alignItems: "center",
                          fontSize: "calc(11px * var(--app-font-scale))",
                        }}
                      >
                        <strong className="media-jobs-grid-cell">{job.folderName}</strong>
                        <span className="media-jobs-grid-cell">
                          {t("dialog.mediaJobs.linkedRemovalSummary", {
                            name: job.folderName,
                            removed: job.removedAssets,
                            total: job.totalAssets,
                            status: job.status,
                          })}
                        </span>
                        {job.status === "running" || job.status === "queued" ? (
                          <button
                            className="secondary-button"
                            disabled={mediaControlsPending}
                            onClick={() => void onControlLinkedFolderRemoval("pause", [job.jobId])}
                            type="button"
                          >
                            {t("dialog.mediaJobs.pauseLinkedRemoval")}
                          </button>
                        ) : job.status === "paused" || job.status === "failed" ? (
                          <button
                            className="secondary-button"
                            disabled={mediaControlsPending}
                            onClick={() => void onControlLinkedFolderRemoval("resume", [job.jobId])}
                            type="button"
                          >
                            {t("dialog.mediaJobs.resumeLinkedRemoval")}
                          </button>
                        ) : null}
                      </div>
                      <div className="task-progress-track">
                        <div className="task-progress-fill" style={{ width: `${progress * 100}%` }} />
                      </div>
                      {job.errorDetail && <p className="field-help">{job.errorDetail}</p>}
                    </div>
                  );
                })}
              </section>
            )}
            {linkedFolderIndexJobs && linkedFolderIndexJobs.jobs.length > 0 && (
              <section
                style={{ borderTop: "1px solid var(--border)", marginTop: 16, paddingTop: 12 }}
              >
                <h3 className="media-jobs-section-title">
                  {t("dialog.mediaJobs.linkedIndexSection")}
                </h3>
                {linkedFolderIndexJobs.jobs.map((job) => (
                  <div key={job.jobId} style={{ borderBottom: "1px solid var(--border)", padding: "8px 2px" }}>
                    <div
                      style={{
                        display: "grid", gap: 8,
                        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) auto",
                        alignItems: "center", fontSize: "calc(11px * var(--app-font-scale))",
                      }}
                    >
                      <strong className="media-jobs-grid-cell">{job.folderName}</strong>
                      <span className="media-jobs-grid-cell">
                        {t("dialog.mediaJobs.linkedIndexSummary", {
                          indexed: job.indexedAssets,
                          scanned: job.scannedDirectories,
                          pending: job.pendingDirectories,
                          status: job.status,
                        })}
                      </span>
                      {job.status === "running" || job.status === "queued" ? (
                        <button
                          className="secondary-button"
                          disabled={mediaControlsPending}
                          onClick={() => void onControlLinkedFolderIndex("pause", [job.jobId])}
                          type="button"
                        >
                          {t("dialog.mediaJobs.pauseLinkedIndex")}
                        </button>
                      ) : job.status === "paused" || job.status === "failed" ? (
                        <button
                          className="secondary-button"
                          disabled={mediaControlsPending}
                          onClick={() => void onControlLinkedFolderIndex("resume", [job.jobId])}
                          type="button"
                        >
                          {t("dialog.mediaJobs.resumeLinkedIndex")}
                        </button>
                      ) : null}
                    </div>
                    {job.status === "running" || job.status === "queued" ? (
                      <div className="task-progress-track"><div className="task-progress-indeterminate" /></div>
                    ) : null}
                    {job.errorDetail && <p className="field-help">{job.errorDetail}</p>}
                  </div>
                ))}
              </section>
            )}
            {visibleAiJobs && (
              <section
                style={{
                  borderTop: "1px solid var(--border)",
                  marginTop: 16,
                  paddingTop: 12,
                }}
              >
                <h3 className="media-jobs-section-title">
                  {t("dialog.mediaJobs.aiSection")}
                </h3>
                <p className="field-help">
                  {t("dialog.mediaJobs.summary", {
                    queued: visibleAiJobs.queued,
                    running: visibleAiJobs.running,
                    paused: visibleAiJobs.paused,
                    failed: visibleAiJobs.failed,
                    completed: visibleAiJobs.succeeded,
                  })}
                </p>
                <div className="dialog-actions dialog-actions-start is-tight">
                  <button
                    className="secondary-button"
                    disabled={visibleAiJobs.queued + visibleAiJobs.running === 0}
                    onClick={() => void onControlAiJobs("pause")}
                    type="button"
                  >
                    {t("dialog.mediaJobs.pauseAi")}
                  </button>
                  <button
                    className="secondary-button"
                    disabled={visibleAiJobs.paused === 0}
                    onClick={() => void onControlAiJobs("resume")}
                    type="button"
                  >
                    {t("dialog.mediaJobs.resumeAi")}
                  </button>
                  <button
                    className="secondary-button"
                    disabled={
                      visibleAiJobs.queued + visibleAiJobs.running + visibleAiJobs.paused === 0
                    }
                    onClick={() => void onControlAiJobs("cancel")}
                    type="button"
                  >
                    {t("dialog.mediaJobs.cancelAi")}
                  </button>
                  <button
                    className="secondary-button"
                    disabled={visibleAiJobs.failed === 0}
                    onClick={() =>
                      void onControlAiJobs(
                        "retry",
                        visibleAiJobs.jobs
                          .filter((job) => job.status === "failed")
                          .map((job) => job.jobId),
                      )
                    }
                    type="button"
                  >
                    {t("dialog.mediaJobs.retryAiFailed")}
                  </button>
                  {onRevealAppLog && (
                    <button
                      className="secondary-button"
                      onClick={() => onRevealAppLog()}
                      type="button"
                    >
                      {t("dialog.mediaJobs.revealLog")}
                    </button>
                  )}
                  {onViewAppLog && (
                    <button
                      className="secondary-button"
                      onClick={() => onViewAppLog()}
                      type="button"
                    >
                      {t("dialog.mediaJobs.viewLog")}
                    </button>
                  )}
                </div>
                <div style={{ maxHeight: 180, overflow: "auto" }}>
                  {visibleAiJobs.jobs.map((job) => (
                    <div
                      key={job.jobId}
                      style={{ padding: "5px 2px" }}
                    >
                      <div
                        style={{
                          display: "grid",
                          gap: 8,
                          gridTemplateColumns:
                            "minmax(0, 1.4fr) minmax(0, 1.2fr) 90px minmax(0, 2fr)",
                          fontSize: "calc(11px * var(--app-font-scale))",
                        }}
                      >
                        <MediaJobAssetLabel
                          assetName={job.assetName}
                          fallback={t("dialog.mediaJobs.libraryScope")}
                        />
                        <span className="media-jobs-grid-cell">{job.kind}</span>
                        <strong className="media-jobs-grid-cell">{job.status}</strong>
                        <span
                          className="media-jobs-grid-cell"
                          title={job.errorCode ?? undefined}
                        >
                          {job.errorDetail ?? job.errorCode ?? "—"}
                        </span>
                      </div>
                      {job.status === "running" && (
                        <div className="task-progress-track">
                          <div className="task-progress-indeterminate" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
            {visiblePluginJobs && (
              <section
                style={{
                  borderTop: "1px solid var(--border)",
                  marginTop: 16,
                  paddingTop: 12,
                }}
              >
                <h3 className="media-jobs-section-title">
                  {t("dialog.mediaJobs.pluginSection")}
                </h3>
                <p className="field-help">
                  {t("dialog.mediaJobs.pluginSummary", {
                    queued: visiblePluginJobs.queued,
                    running: visiblePluginJobs.running,
                    paused: visiblePluginJobs.paused,
                    failed: visiblePluginJobs.failed,
                    interrupted: visiblePluginJobs.interrupted,
                    completed: visiblePluginJobs.succeeded,
                  })}
                </p>
                <div style={{ maxHeight: 180, overflow: "auto" }}>
                  {visiblePluginJobs.jobs.length ? (
                    visiblePluginJobs.jobs.map((job) => {
                      const progressSummary = formatPluginJobProgressSummary(job);
                      const progressMessage = formatPluginJobProgressMessage(job);
                      const progress = getPluginJobDisplayProgress(job);
                      return (
                        <div
                          key={job.jobId}
                          style={{ padding: "5px 2px" }}
                        >
                          <div
                            style={{
                              display: "grid",
                              gap: 8,
                              gridTemplateColumns:
                                "minmax(160px, 1.4fr) minmax(90px, 0.8fr) 90px minmax(140px, 1.4fr)",
                              fontSize: "calc(11px * var(--app-font-scale))",
                            }}
                          >
                            <span title={job.ownerPluginId}>
                              {job.ownerPluginId}
                            </span>
                            <span title={job.pluginHandlerId}>
                              {job.pluginHandlerId}
                            </span>
                            <strong>
                              {t(`dialog.mediaJobs.pluginJobStatus.${job.status}`)}
                            </strong>
                            <span title={job.errorCode ?? undefined}>
                              {formatPluginJobError(job.errorDetail, job.errorCode) ||
                                progressSummary}
                            </span>
                          </div>
                          {progressMessage && (
                            <div
                              className="plugin-job-progress-message"
                              title={progressMessage}
                            >
                              {progressMessage}
                            </div>
                          )}
                          {(job.status === "running" || job.status === "paused") && (
                            <div className="task-progress-track">
                              <div
                                className="task-progress-fill"
                                style={{
                                  width: `${progress * 100}%`,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="field-help">
                      {t("dialog.mediaJobs.pluginEmpty")}
                    </p>
                  )}
                </div>
              </section>
            )}
          </>
        ) : (
          <p className="field-help">{t("dialog.mediaJobs.readFailed")}</p>
        )}
      </DialogShell>
    </div>
  );
}
