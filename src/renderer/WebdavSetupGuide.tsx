import { useId, useState, type ReactNode } from "react";

import { Icon } from "./Icons";
import { useT } from "./i18n";
import "./library-index-v2.css";

/**
 * 从零配置 WebDAV 的逐步指导（2.5.3）。
 *
 * 纯展示组件：不发起网络请求，也不写入任何配置。索引页用它作为操作指引，
 * 同步设置页可以在提供回调后复用它做内嵌向导。所有动作都通过可选回调交给
 * 上层，未接入时退化为「打开同步设置 / 同步向导」的引导，不会假装已经保存。
 */
export interface WebdavSetupDraft {
  readonly baseUrl: string;
  readonly username: string;
  readonly password: string;
  readonly allowInsecureTls: boolean;
}

/** 与资源库索引的 WebDAV 探测状态对齐，额外允许未接入时的 idle。 */
export type WebdavConnectionState =
  | "idle"
  | "checking"
  | "online"
  | "offline"
  | "unconfigured";

export interface WebdavRemoteLibraryEntry {
  readonly id?: string;
  readonly path: string;
  readonly name?: string;
}

export interface WebdavSetupGuideProps {
  /** 打开时预填的连接信息；密码永远不回填。 */
  readonly initialDraft?: Partial<WebdavSetupDraft>;
  /** 真实探测状态，用于测试连接结果行。 */
  readonly connection?: {
    readonly state: WebdavConnectionState;
    readonly message?: string;
  };
  readonly remoteLibraries?: readonly WebdavRemoteLibraryEntry[];
  readonly remoteLibrariesLoading?: boolean;
  readonly busy?: boolean;
  readonly errorMessage?: string;
  readonly onTestConnection?: (draft: WebdavSetupDraft) => void;
  readonly onSaveServer?: (draft: WebdavSetupDraft) => void;
  readonly onLoadRemoteLibraries?: () => void;
  readonly onPullLibrary?: (library: WebdavRemoteLibraryEntry) => void;
  readonly onOpenSyncSettings?: () => void;
  readonly onOpenSyncWizard?: () => void;
  readonly onClose?: () => void;
}

const STEP_KEYS = [
  "stepAddress",
  "stepTest",
  "stepRemote",
  "stepSync",
] as const;

function connectionKey(state: WebdavConnectionState):
  | "testIdle"
  | "testChecking"
  | "testOnline"
  | "testOffline"
  | "testUnconfigured" {
  switch (state) {
    case "checking":
      return "testChecking";
    case "online":
      return "testOnline";
    case "offline":
      return "testOffline";
    case "unconfigured":
      return "testUnconfigured";
    case "idle":
    default:
      return "testIdle";
  }
}

function remoteLibraryLabel(library: WebdavRemoteLibraryEntry): string {
  return library.name ?? library.path;
}

export function WebdavSetupGuide({
  initialDraft,
  connection,
  remoteLibraries = [],
  remoteLibrariesLoading = false,
  busy = false,
  errorMessage,
  onTestConnection,
  onSaveServer,
  onLoadRemoteLibraries,
  onPullLibrary,
  onOpenSyncSettings,
  onOpenSyncWizard,
  onClose,
}: WebdavSetupGuideProps): ReactNode {
  const t = useT();
  const idPrefix = useId();
  const [step, setStep] = useState(0);
  const [baseUrl, setBaseUrl] = useState(initialDraft?.baseUrl ?? "");
  const [username, setUsername] = useState(initialDraft?.username ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [allowInsecureTls, setAllowInsecureTls] = useState(
    initialDraft?.allowInsecureTls ?? false,
  );
  const [selectedRemotePath, setSelectedRemotePath] = useState<string | null>(null);

  const state = connection?.state ?? "idle";
  const statusLabel =
    state === "online" && connection?.message
      ? connection.message
      : state === "offline" && connection?.message
        ? connection.message
        : t(`webdavGuide.${connectionKey(state)}`);
  const totalSteps = STEP_KEYS.length;
  const stepKey = STEP_KEYS[step] ?? "stepAddress";
  const draft: WebdavSetupDraft = {
    baseUrl: baseUrl.trim(),
    username: username.trim(),
    password,
    allowInsecureTls,
  };
  const selectedRemote =
    selectedRemotePath === null
      ? undefined
      : remoteLibraries.find((library) => library.path === selectedRemotePath);
  const hasServerActions =
    onTestConnection !== undefined || onSaveServer !== undefined;

  const fieldId = (suffix: string) => `${idPrefix}-${suffix}`;

  return (
    <section
      aria-label={t("webdavGuide.title")}
      className="webdav-guide"
      data-testid="webdav-setup-guide"
    >
      <header className="webdav-guide-header">
        <div className="webdav-guide-heading">
          <span className="webdav-guide-eyebrow">{t("libraryIndex.webdavGuide")}</span>
          <h2 className="webdav-guide-title">{t("webdavGuide.title")}</h2>
        </div>
        {onClose ? (
          <button
            aria-label={t("webdavGuide.close")}
            className="webdav-guide-close"
            onClick={onClose}
            title={t("webdavGuide.close")}
            type="button"
          >
            <Icon name="close" size={14} />
          </button>
        ) : null}
      </header>

      <ol aria-hidden="true" className="webdav-guide-steps">
        {STEP_KEYS.map((key, index) => (
          <li
            className={`webdav-guide-step${index === step ? " is-current" : ""}${index < step ? " is-done" : ""}`}
            key={key}
          >
            <span>{index + 1}</span>
          </li>
        ))}
      </ol>
      <p className="webdav-guide-progress">
        {t("webdavGuide.progress", { current: step + 1, total: totalSteps })}
        <span className="webdav-guide-step-name">{t(`webdavGuide.${stepKey}`)}</span>
      </p>

      <div className="webdav-guide-panel">
        {step === 0 ? (
          <>
            <p className="webdav-guide-body">{t("webdavGuide.stepAddressBody")}</p>
            <div className="webdav-guide-field">
              <label htmlFor={fieldId("url")}>{t("webdavGuide.urlLabel")}</label>
              <input
                autoComplete="off"
                className="text-field"
                id={fieldId("url")}
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder="https://nas.local:5006/dav/share/"
                spellCheck={false}
                value={baseUrl}
              />
              <span className="webdav-guide-field-hint">{t("webdavGuide.urlHint")}</span>
            </div>
            <div className="webdav-guide-field-row">
              <div className="webdav-guide-field">
                <label htmlFor={fieldId("username")}>{t("webdavGuide.usernameLabel")}</label>
                <input
                  autoComplete="username"
                  className="text-field"
                  id={fieldId("username")}
                  onChange={(event) => setUsername(event.target.value)}
                  value={username}
                />
              </div>
              <div className="webdav-guide-field">
                <label htmlFor={fieldId("password")}>{t("webdavGuide.passwordLabel")}</label>
                <div className="webdav-guide-password">
                  <input
                    autoComplete="current-password"
                    className="text-field"
                    id={fieldId("password")}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={t("webdavGuide.passwordKeepHint")}
                    type={showPassword ? "text" : "password"}
                    value={password}
                  />
                  <button
                    aria-label={
                      showPassword
                        ? t("settings.sync.hidePassword")
                        : t("settings.sync.showPassword")
                    }
                    className="webdav-guide-password-toggle"
                    onClick={() => setShowPassword((current) => !current)}
                    title={
                      showPassword
                        ? t("settings.sync.hidePassword")
                        : t("settings.sync.showPassword")
                    }
                    type="button"
                  >
                    <Icon name={showPassword ? "eye-off" : "eye"} size={14} />
                  </button>
                </div>
              </div>
            </div>
            <label className="webdav-guide-checkbox">
              <input
                checked={allowInsecureTls}
                onChange={(event) => setAllowInsecureTls(event.target.checked)}
                type="checkbox"
              />
              <span>
                <strong>{t("webdavGuide.insecureLabel")}</strong>
                <span className="webdav-guide-field-hint">
                  {t("webdavGuide.insecureHint")}
                </span>
              </span>
            </label>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <p className="webdav-guide-body">{t("webdavGuide.stepTestBody")}</p>
            <p className="webdav-guide-status" data-state={state} role="status">
              <span aria-hidden="true" className="webdav-guide-status-mark" data-state={state} />
              {statusLabel}
            </p>
            {errorMessage ? (
              <p className="webdav-guide-error" role="alert">
                {errorMessage}
              </p>
            ) : null}
            {hasServerActions ? (
              <div className="webdav-guide-inline-actions">
                {onTestConnection ? (
                  <button
                    className="secondary-button"
                    disabled={busy || draft.baseUrl.length === 0}
                    onClick={() => onTestConnection(draft)}
                    type="button"
                  >
                    {state === "checking"
                      ? t("webdavGuide.testChecking")
                      : t("webdavGuide.testButton")}
                  </button>
                ) : null}
                {onSaveServer ? (
                  <button
                    className="primary-button"
                    disabled={busy || draft.baseUrl.length === 0}
                    onClick={() => onSaveServer(draft)}
                    type="button"
                  >
                    {t("webdavGuide.saveButton")}
                  </button>
                ) : null}
              </div>
            ) : (
              <p className="webdav-guide-note">{t("webdavGuide.unavailable")}</p>
            )}
            {onTestConnection ? (
              <p className="webdav-guide-note">{t("webdavGuide.savedHint")}</p>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <p className="webdav-guide-body">{t("webdavGuide.stepRemoteBody")}</p>
            {remoteLibraries.length > 0 ? (
              <div
                aria-label={t("webdavGuide.stepRemote")}
                className="webdav-guide-remote-list"
                role="listbox"
              >
                {remoteLibraries.map((library) => {
                  const selected = selectedRemotePath === library.path;
                  return (
                    <button
                      aria-selected={selected}
                      className={`webdav-guide-remote${selected ? " is-selected" : ""}`}
                      key={library.path}
                      onClick={() => setSelectedRemotePath(library.path)}
                      role="option"
                      type="button"
                    >
                      <Icon name="folder" size={14} />
                      <span className="webdav-guide-remote-name">
                        {remoteLibraryLabel(library)}
                      </span>
                      <span className="webdav-guide-remote-path">{library.path}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="webdav-guide-note">
                {remoteLibrariesLoading
                  ? t("settings.sync.connectionChecking")
                  : t("webdavGuide.remoteEmpty")}
              </p>
            )}
            <div className="webdav-guide-inline-actions">
              {onLoadRemoteLibraries ? (
                <button
                  className="secondary-button"
                  disabled={busy || remoteLibrariesLoading}
                  onClick={onLoadRemoteLibraries}
                  type="button"
                >
                  {t("webdavGuide.remoteLoad")}
                </button>
              ) : null}
              {onPullLibrary ? (
                <button
                  className="primary-button"
                  disabled={busy || selectedRemote === undefined}
                  onClick={() => {
                    if (selectedRemote) onPullLibrary(selectedRemote);
                  }}
                  type="button"
                >
                  {t("webdavGuide.remotePull")}
                </button>
              ) : onOpenSyncWizard ? (
                <button
                  className="secondary-button"
                  disabled={busy}
                  onClick={onOpenSyncWizard}
                  type="button"
                >
                  {t("webdavGuide.openWizard")}
                </button>
              ) : null}
            </div>
            {selectedRemote ? (
              <p className="webdav-guide-note">
                {t("webdavGuide.selected", {
                  name: remoteLibraryLabel(selectedRemote),
                })}
              </p>
            ) : (
              <p className="webdav-guide-note">{t("webdavGuide.remotePullHint")}</p>
            )}
          </>
        ) : null}

        {step === 3 ? (
          <>
            <p className="webdav-guide-body">{t("webdavGuide.stepSyncBody")}</p>
            <h3 className="webdav-guide-subtitle">{t("webdavGuide.syncStepsTitle")}</h3>
            <ol className="webdav-guide-list">
              <li>{t("webdavGuide.syncStep1")}</li>
              <li>{t("webdavGuide.syncStep2")}</li>
              <li>{t("webdavGuide.syncStep3")}</li>
            </ol>
            <h3 className="webdav-guide-subtitle">{t("webdavGuide.troubleTitle")}</h3>
            <ul className="webdav-guide-list webdav-guide-trouble">
              <li>{t("webdavGuide.trouble1")}</li>
              <li>{t("webdavGuide.trouble2")}</li>
              <li>{t("webdavGuide.trouble3")}</li>
              <li>{t("webdavGuide.trouble4")}</li>
              <li>{t("webdavGuide.trouble5")}</li>
              <li>{t("webdavGuide.trouble6")}</li>
            </ul>
          </>
        ) : null}
      </div>

      <footer className="webdav-guide-footer">
        <div className="webdav-guide-footer-actions">
          {onOpenSyncSettings ? (
            <button
              className="text-button"
              disabled={busy}
              onClick={onOpenSyncSettings}
              type="button"
            >
              {t("webdavGuide.openSettings")}
            </button>
          ) : null}
        </div>
        <div className="webdav-guide-footer-actions">
          {step > 0 ? (
            <button
              className="secondary-button"
              disabled={busy}
              onClick={() => setStep((current) => Math.max(0, current - 1))}
              type="button"
            >
              {t("webdavGuide.back")}
            </button>
          ) : null}
          {step < totalSteps - 1 ? (
            <button
              className="primary-button"
              onClick={() => setStep((current) => Math.min(totalSteps - 1, current + 1))}
              type="button"
            >
              {t("webdavGuide.next")}
            </button>
          ) : onClose ? (
            <button className="primary-button" onClick={onClose} type="button">
              {t("webdavGuide.finish")}
            </button>
          ) : null}
        </div>
      </footer>
    </section>
  );
}