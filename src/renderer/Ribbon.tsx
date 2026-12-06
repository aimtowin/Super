import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import appIcon from "../../assets/icons/app.png";
import type { SuperShellApi } from "../shared/external-url";
// 2.5.7：紧凑布局（默认窗口下三个页签命令带完整可见）。必须在 styles.css 之后生效，
// 文件内部用 `.app-shell` 前缀提高特异性，不受 CSS 注入顺序影响。
import "./ribbon-257.css";
import {
  APP_SETTINGS_CATEGORIES,
  type AppSettingsCategoryId,
} from "./app-settings-sections";
import { Icon, type IconName } from "./Icons";
import { useT } from "./i18n";
import type { RibbonTabId } from "./ribbon-preferences";
import { WindowsWindowControls } from "./WindowsWindowControls";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type RibbonScope = "all" | "root" | "trash" | "tags" | "extensions" | "other";

export type RibbonSyncState =
  | "idle"
  | "checking"
  | "unconfigured"
  | "online"
  | "offline";

export interface RibbonChromeProps {
  collapsed: boolean;
  activeTab: RibbonTabId;
  version: string;
  updateBadge: string | null;
  libraryName: string | null;
  libraryOpen: boolean;
  recentLibraries: readonly { path: string; name: string }[];
  syncState: RibbonSyncState;
  syncLabel: string | null;
  busy: boolean;
  shell: SuperShellApi | undefined;
  onToggleCollapsed: () => void;
  onSelectTab: (tab: RibbonTabId) => void;
  onOpenAbout: () => void;
  onOpenAppLog: () => void;
  onCheckUpdates: () => void;
  onOpenLibraryIndex: () => void;
  onOpenRemoteSync: () => void;
  onOpenRecent: (path: string) => void;
  onForgetRecent: (path: string) => void;
  /** 品牌下拉菜单：按设置页左导航分类直接打开对应设置页。 */
  onOpenSettingsCategory: (category: AppSettingsCategoryId) => void;
  /** 品牌下拉菜单：打开独立拓展管理窗口。 */
  onOpenExtensions: () => void;
  /** 品牌下拉菜单：后台任务（顶层状态图标已移除）。 */
  onOpenBackgroundJobs: () => void;
}

export interface RibbonHomePanelProps {
  libraryOpen: boolean;
  busy: boolean;
  scope: RibbonScope;
  allAssetCount: number;
  rootAssetCount: number;
  trashedAssetCount: number;
  onShowAllAssets: () => void;
  onShowRootFolder: () => void;
  onShowTags: () => void;
  onShowExtensions: () => void;
  onShowTrash: () => void;
  onImportFiles: () => void;
  onImportFolder: () => void;
  onImportLinkedFolder: () => void;
  onCreateFolder: () => void;
  onCreateFoldersInBatch: () => void;
  showIgnoredItems: boolean;
  onToggleShowIgnoredItems: () => void;
  canFocusSidebarFilter: boolean;
  onFocusSidebarFilter: () => void;
  sidebarSort: "manual" | "name-asc" | "name-desc";
  onCycleSidebarSort: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  canCopy: boolean;
  onCopy: () => void;
  canPaste: boolean;
  onPaste: () => void;
  canSelectAll: boolean;
  onSelectAll: () => void;
  hasSelection: boolean;
  onInvertSelection: () => void;
  onClearSelection: () => void;
  aiReady: boolean;
  onAiFind: () => void;
  /**
   * 无活动资源库时，常用页签先给出「开始使用」入口。品牌空页本身保持无按钮，
   * 新用户仍然能一眼找到创建 / 打开 / 导入资源库的动作。
   */
  onCreateLibrary: () => void;
  onOpenLibrary: () => void;
  onImportLibrary: () => void;
  /** 资产/文件夹拖入「回收站」的真实拖放目标（保留旧侧栏的拖放能力）。 */
  trashDropActive: boolean;
  onTrashDragEnter: (event: React.DragEvent<HTMLButtonElement>) => void;
  onTrashDragLeave: (event: React.DragEvent<HTMLButtonElement>) => void;
  onTrashDragOver: (event: React.DragEvent<HTMLButtonElement>) => void;
  onTrashDrop: (event: React.DragEvent<HTMLButtonElement>) => void;
}

export interface RibbonLibraryPanelProps {
  libraryOpen: boolean;
  busy: boolean;
  onOpenLibraryIndex: () => void;
  onOpenRemoteSync: () => void;
  onCreateLibrary: () => void;
  onOpenLibrary: () => void;
  onImportLibrary: () => void;
  onExportLibrary: () => void;
  onOpenLibrarySettings: () => void;
  onRemoveLibrary: () => void;
}

export interface RibbonWindowPanelProps {
  busy: boolean;
  directoryTreeVisible: boolean;
  collectionsVisible: boolean;
  inspectorVisible: boolean;
  onToggleDirectoryTree: () => void;
  onToggleCollections: () => void;
  onToggleInspector: () => void;
  onCustomizeLayout: () => void;
  onOpenBackgroundJobs: () => void;
  onOpenAppLog: () => void;
}

export interface RibbonProps {
  chrome: RibbonChromeProps;
  home: RibbonHomePanelProps;
  library: RibbonLibraryPanelProps;
  window: RibbonWindowPanelProps;
}

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

function RibbonBigButton({
  icon,
  label,
  disabled,
  active,
  accent,
  onClick,
  hint,
}: {
  icon: IconName;
  label: string;
  disabled?: boolean;
  active?: boolean;
  accent?: boolean;
  onClick: () => void;
  hint?: string;
}): ReactNode {
  return (
    <button
      aria-pressed={active}
      className={`ribbon-big-btn${active ? " is-active" : ""}${accent ? " is-accent" : ""}`}
      data-hover-tip={hint ?? label}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Icon name={icon} size={20} />
      <span>{label}</span>
    </button>
  );
}

function RibbonMiniButton({
  icon,
  label,
  disabled,
  active,
  danger,
  onClick,
  hint,
  pip,
}: {
  icon?: IconName;
  label: string;
  disabled?: boolean;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  hint?: string;
  pip?: boolean;
}): ReactNode {
  return (
    <button
      aria-pressed={active}
      className={`ribbon-mini-btn${active ? " is-active" : ""}${danger ? " is-danger" : ""}`}
      data-hover-tip={hint ?? label}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {pip ? <span aria-hidden="true" className="ribbon-state-pip" /> : null}
      {icon ? <Icon name={icon} size={16} /> : null}
      <span>{label}</span>
    </button>
  );
}

/** 1:1 库胶囊内显示当前库名称首字符（中文/拉丁均可）。 */
function libraryMonogram(name: string | null): string {
  const trimmed = name?.trim() ?? "";
  if (trimmed === "") return "";
  return Array.from(trimmed)[0]!.toUpperCase();
}

function RibbonGroup({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}): ReactNode {
  return (
    <div aria-label={label} className={`ribbon-group${className ? ` ${className}` : ""}`} role="group">
      <div className="ribbon-group-body">{children}</div>
    </div>
  );
}

function RibbonStack({ children }: { children: ReactNode }): ReactNode {
  return <div className="ribbon-stack">{children}</div>;
}

/** 2.5.4：1:1 图标胶囊，完整说明只在右下角悬浮提示中出现。 */
function RibbonSquareButton({
  icon,
  label,
  hint,
  disabled,
  accent,
  active,
  onClick,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  disabled?: boolean;
  accent?: boolean;
  active?: boolean;
  onClick: () => void;
}): ReactNode {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      className={`ribbon-square-btn${accent ? " is-accent" : ""}${active ? " is-active" : ""}`}
      data-hover-tip={hint ?? label}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Icon name={icon} size={22} />
    </button>
  );
}

function useRibbonPopover(): {
  open: "brand" | "library" | "jobs" | null;
  toggle: (id: "brand" | "library" | "jobs") => void;
  close: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
} {
  const [open, setOpen] = useState<"brand" | "library" | "jobs" | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const toggle = useCallback((id: "brand" | "library" | "jobs") => {
    setOpen((current) => (current === id ? null : id));
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onPointerDown = (event: MouseEvent) => {
      const container = containerRef.current;
      if (!container) return;
      if (event.target instanceof Node && container.contains(event.target)) return;
      setOpen(null);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // 菜单先消费 Esc：阻止外层（资源库索引/查看器等）同一次按键再关闭。
      event.preventDefault();
      setOpen(null);
    };
    document.addEventListener("mousedown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  return { open, toggle, close, containerRef };
}

// ---------------------------------------------------------------------------
// Panels
// ---------------------------------------------------------------------------

function HomePanel(props: RibbonHomePanelProps): ReactNode {
  const t = useT();
  const libraryReady = props.libraryOpen && !props.busy;
  const sortLabel =
    props.sidebarSort === "name-asc"
      ? t("localUpgrade.nameAsc")
      : props.sidebarSort === "name-desc"
        ? t("localUpgrade.nameDesc")
        : t("localUpgrade.manualSort");
  return (
    <>
      {!props.libraryOpen ? (
        <RibbonGroup className="ribbon-group-start" label={t("ribbon.groupStart")}>
          <RibbonBigButton
            accent
            disabled={props.busy}
            icon="plus"
            label={t("shell.createLibrary")}
            onClick={props.onCreateLibrary}
          />
          <RibbonStack>
            <RibbonMiniButton
              disabled={props.busy}
              icon="folder"
              label={t("shell.openLibrary")}
              onClick={props.onOpenLibrary}
            />
            <RibbonMiniButton
              disabled={props.busy}
              icon="download"
              label={t("toolbar.importLibrary")}
              onClick={props.onImportLibrary}
            />
          </RibbonStack>
        </RibbonGroup>
      ) : null}
      <RibbonGroup label={t("ribbon.groupView")}>
        <div className="ribbon-scope-dock" role="group" aria-label={t("ribbon.groupView")}>
          <button
            aria-pressed={props.scope === "all"}
            className={`ribbon-scope-tab${props.scope === "all" ? " is-active" : ""}`}
            disabled={!libraryReady}
            onClick={props.onShowAllAssets}
            type="button"
          >
            <Icon name="grid" size={14} />
            <span>{t("scope.allAssets")}</span>
            {props.libraryOpen ? (
              <span aria-hidden="true" className="nav-count ribbon-count">
                {props.allAssetCount}
              </span>
            ) : null}
          </button>
          <button
            aria-pressed={props.scope === "root"}
            className={`ribbon-scope-tab${props.scope === "root" ? " is-active" : ""}`}
            disabled={!libraryReady}
            onClick={props.onShowRootFolder}
            type="button"
          >
            <Icon name="folder" size={14} />
            <span>{t("scope.rootFolder")}</span>
            {props.libraryOpen ? (
              <span aria-hidden="true" className="nav-count ribbon-count">
                {props.rootAssetCount}
              </span>
            ) : null}
          </button>
          <span aria-hidden="true" className="ribbon-scope-sep" />
          <button
            aria-pressed={props.scope === "tags"}
            className={`ribbon-scope-tab${props.scope === "tags" ? " is-active" : ""}`}
            disabled={!libraryReady}
            onClick={props.onShowTags}
            type="button"
          >
            <Icon name="tag" size={14} />
            <span>{t("nav.tagManagement")}</span>
          </button>
          <button
            aria-pressed={props.scope === "extensions"}
            className={`ribbon-scope-tab${props.scope === "extensions" ? " is-active" : ""}`}
            disabled={props.busy}
            onClick={props.onShowExtensions}
            type="button"
          >
            <Icon name="box" size={14} />
            <span>{t("nav.extensions")}</span>
          </button>
          <button
            aria-pressed={props.scope === "trash"}
            className={`ribbon-scope-tab is-trash${props.scope === "trash" ? " is-active" : ""}${props.trashDropActive ? " is-drop-target" : ""}`}
            disabled={!libraryReady}
            onDragEnter={props.onTrashDragEnter}
            onDragLeave={props.onTrashDragLeave}
            onDragOver={props.onTrashDragOver}
            onDrop={props.onTrashDrop}
            onClick={props.onShowTrash}
            type="button"
          >
            <Icon name="trash" size={14} />
            <span>{t("scope.trash")}</span>
            {props.trashedAssetCount > 0 ? (
              <span aria-hidden="true" className="nav-count ribbon-count">
                {props.trashedAssetCount}
              </span>
            ) : null}
          </button>
        </div>
      </RibbonGroup>

      <RibbonGroup label={t("ribbon.groupImport")}>
        <RibbonBigButton
          disabled={!libraryReady}
          icon="download"
          label={t("toolbar.importFiles")}
          onClick={props.onImportFiles}
        />
        <RibbonStack>
          <RibbonMiniButton
            disabled={!libraryReady}
            icon="folder"
            label={t("toolbar.importFolder")}
            onClick={props.onImportFolder}
          />
          <RibbonMiniButton
            disabled={!libraryReady}
            icon="link"
            label={t("toolbar.importLinkedFolder")}
            onClick={props.onImportLinkedFolder}
          />
        </RibbonStack>
      </RibbonGroup>

      <RibbonGroup label={t("ribbon.groupFolder")}>
        <RibbonStack>
          <RibbonMiniButton
            disabled={!libraryReady}
            icon="plus"
            label={t("ribbon.newFolder")}
            onClick={props.onCreateFolder}
          />
          <RibbonMiniButton
            disabled={!libraryReady}
            icon="folders"
            label={t("ribbon.batchFolders")}
            onClick={props.onCreateFoldersInBatch}
          />
        </RibbonStack>
        <RibbonStack>
          <RibbonMiniButton
            active={props.showIgnoredItems}
            disabled={!libraryReady}
            hint={t("nav.showIgnored")}
            icon={props.showIgnoredItems ? "eye" : "eye-off"}
            label={t("ribbon.showIgnored")}
            onClick={props.onToggleShowIgnoredItems}
            pip
          />
          <RibbonMiniButton
            disabled={!libraryReady || !props.canFocusSidebarFilter}
            hint={t("localUpgrade.sidebarSearch")}
            icon="search"
            label={t("ribbon.filterTree")}
            onClick={props.onFocusSidebarFilter}
          />
        </RibbonStack>
        <RibbonStack>
          <RibbonSquareButton
            accent={false}
            disabled={!libraryReady}
            hint={t("ribbon.sortTreeHint", { mode: sortLabel })}
            icon={props.sidebarSort === "name-desc" ? "sort-desc" : "sort-asc"}
            label={t("ribbon.sortTree", { mode: sortLabel })}
            onClick={props.onCycleSidebarSort}
          />
        </RibbonStack>
      </RibbonGroup>

      <RibbonGroup className="ribbon-group-edit" label={t("ribbon.groupEdit")}>
        <RibbonStack>
          <RibbonMiniButton
            disabled={!props.canUndo}
            hint={t("ribbon.undoHint")}
            icon="undo"
            label={t("shell.mainMenuUndo")}
            onClick={props.onUndo}
          />
          <RibbonMiniButton
            disabled={!props.canRedo}
            hint={t("ribbon.redoHint")}
            icon="refresh"
            label={t("shell.mainMenuRedo")}
            onClick={props.onRedo}
          />
        </RibbonStack>
        <RibbonStack>
          <RibbonMiniButton
            disabled={!props.canCopy}
            icon="copy"
            label={t("shell.mainMenuCopySelection")}
            onClick={props.onCopy}
          />
          <RibbonMiniButton
            disabled={!props.canPaste}
            icon="clipboard"
            label={t("shell.mainMenuPaste")}
            onClick={props.onPaste}
          />
        </RibbonStack>
        <RibbonStack>
          <RibbonMiniButton
            disabled={!props.canSelectAll}
            icon="grid"
            label={t("shell.mainMenuSelectAll")}
            onClick={props.onSelectAll}
          />
          <RibbonMiniButton
            disabled={!props.hasSelection}
            icon="sliders"
            label={t("ribbon.invertSelection")}
            onClick={props.onInvertSelection}
          />
          <RibbonMiniButton
            disabled={!props.hasSelection}
            icon="close"
            label={t("ribbon.clearSelection")}
            onClick={props.onClearSelection}
          />
        </RibbonStack>
      </RibbonGroup>

      <RibbonGroup label={t("ribbon.groupSmart")}>
        <RibbonSquareButton
          accent
          disabled={!libraryReady || !props.aiReady}
          hint={props.aiReady ? t("ribbon.aiFindHint") : t("command.reason.aiNotConfigured")}
          icon="smart"
          label={t("ribbon.aiFind")}
          onClick={props.onAiFind}
        />
      </RibbonGroup>
    </>
  );
}

function LibraryPanel(props: RibbonLibraryPanelProps): ReactNode {
  const t = useT();
  const libraryReady = props.libraryOpen && !props.busy;
  const anyLibraryCommand = props.libraryOpen && !props.busy;
  return (
    <>
      <RibbonGroup label={t("ribbon.groupIndex")}>
        <RibbonBigButton
          disabled={props.busy}
          icon="archive"
          label={t("ribbon.libraryIndex")}
          onClick={props.onOpenLibraryIndex}
        />
        <RibbonBigButton
          disabled={props.busy}
          icon="refresh"
          label={t("ribbon.syncRemote")}
          onClick={props.onOpenRemoteSync}
        />
      </RibbonGroup>

      <RibbonGroup label={t("ribbon.groupLifecycle")}>
        <RibbonBigButton
          disabled={props.busy}
          icon="plus"
          label={t("shell.createLibrary")}
          onClick={props.onCreateLibrary}
        />
        <RibbonStack>
          <RibbonMiniButton
            disabled={props.busy}
            icon="folder"
            label={t("shell.openLibrary")}
            onClick={props.onOpenLibrary}
          />
          <RibbonMiniButton
            disabled={props.busy}
            icon="download"
            label={t("toolbar.importLibrary")}
            onClick={props.onImportLibrary}
          />
        </RibbonStack>
        <RibbonStack>
          <RibbonMiniButton
            disabled={!libraryReady}
            icon="upload"
            label={t("toolbar.exportLibrary")}
            onClick={props.onExportLibrary}
          />
        </RibbonStack>
      </RibbonGroup>

      <RibbonGroup label={t("ribbon.groupMaintain")}>
        <RibbonStack>
          <RibbonMiniButton
            disabled={!anyLibraryCommand}
            icon="settings"
            label={t("settings.librarySettings")}
            onClick={props.onOpenLibrarySettings}
          />
        </RibbonStack>
        <RibbonStack>
          <RibbonMiniButton
            disabled={!anyLibraryCommand}
            icon="archive"
            hint={t("shell.removeLibraryHint")}
            label={t("shell.removeLibrary")}
            onClick={props.onRemoveLibrary}
          />
        </RibbonStack>
      </RibbonGroup>
    </>
  );
}

function WindowPanel(props: RibbonWindowPanelProps): ReactNode {
  const t = useT();
  return (
    <>
      <RibbonGroup label={t("ribbon.groupModules")}>
        <RibbonBigButton
          active={props.directoryTreeVisible}
          disabled={props.busy}
          icon="panel-left"
          label={t("ribbon.moduleDirectoryTree")}
          onClick={props.onToggleDirectoryTree}
        />
        <RibbonBigButton
          active={props.collectionsVisible}
          disabled={props.busy}
          icon="collection"
          label={t("ribbon.moduleCollections")}
          onClick={props.onToggleCollections}
        />
        <RibbonBigButton
          active={props.inspectorVisible}
          disabled={props.busy}
          icon="panel-right"
          label={t("ribbon.moduleInspector")}
          onClick={props.onToggleInspector}
        />
      </RibbonGroup>

      <RibbonGroup label={t("ribbon.groupLayout")}>
        <RibbonBigButton
          disabled={props.busy}
          icon="sliders"
          label={t("ribbon.customizeLayout")}
          onClick={props.onCustomizeLayout}
        />
      </RibbonGroup>

      <RibbonGroup label={t("ribbon.groupSystem")}>
        <RibbonBigButton
          icon="activity"
          label={t("ribbon.backgroundJobs")}
          onClick={props.onOpenBackgroundJobs}
        />
        <RibbonBigButton
          icon="file"
          label={t("ribbon.diagnostics")}
          onClick={props.onOpenAppLog}
        />
      </RibbonGroup>
    </>
  );
}

// ---------------------------------------------------------------------------
// Ribbon
// ---------------------------------------------------------------------------

/**
 * Windows 无边框主窗口的上侧边栏（2.5.1 阶段 5）。
 *
 * 结构：左上品牌按钮与浮层 + 第一层（页签 / 折叠 / 拖拽区 / 库胶囊 / 后台任务 /
 * 唯一设置齿轮 / 原生窗口控制）+ 第二层（当前页签的命令带，支持横向滚动）。
 * 所有按钮都是真实命令，禁用态与业务状态一致；视觉变量全部复用 --ui-* 语义色。
 */
export function Ribbon({ chrome, home, library, window: windowPanel }: RibbonProps): ReactNode {
  const t = useT();
  const {
    open: openPopover,
    toggle: togglePopover,
    close: closePopover,
    containerRef: ribbonRef,
  } = useRibbonPopover();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef(new Map<RibbonTabId, HTMLButtonElement>());
  const [canScroll, setCanScroll] = useState(false);
  // 2.5.9：收起态点击可能被 Windows 窗口拖动区域/失焦首击吞掉；pointerdown 先开菜单，
  // 随后的 click 不再二次切换（键盘 Enter/Space 仍走 click）。
  const brandPointerToggleRef = useRef(false);
  const [scrollbarActive, setScrollbarActive] = useState(false);
  const scrollbarTimerRef = useRef<number | null>(null);
  const [tabIndicator, setTabIndicator] = useState<{ left: number; width: number } | null>(null);

  // 页签高光不使用每个按钮自己的背景，而由一条共用指示条平滑位移，
  // 让「常用 / 资源库 / 窗口与模块」切换具有连续的方向感。
  const measureTabIndicator = useCallback(() => {
    const container = tabsRef.current;
    const active = tabRefs.current.get(chrome.activeTab);
    if (!container || !active) return;
    const containerRect = container.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    setTabIndicator({
      left: activeRect.left - containerRect.left,
      width: activeRect.width,
    });
  }, [chrome.activeTab]);

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(measureTabIndicator);
    return () => window.cancelAnimationFrame(frame);
  }, [measureTabIndicator, chrome.collapsed]);

  useEffect(() => {
    const container = tabsRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => measureTabIndicator());
    observer.observe(container);
    window.addEventListener("resize", measureTabIndicator);
    void document.fonts?.ready.then(measureTabIndicator);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measureTabIndicator);
    };
  }, [measureTabIndicator]);

  const updateScrollable = useCallback(() => {
    const node = scrollRef.current;
    if (!node) return;
    setCanScroll(node.scrollWidth > node.clientWidth + 1);
  }, []);

  useEffect(() => {
    updateScrollable();
    const node = scrollRef.current;
    if (!node) return;
    const observer = new ResizeObserver(updateScrollable);
    observer.observe(node);
    window.addEventListener("resize", updateScrollable);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScrollable);
    };
  }, [updateScrollable, chrome.activeTab, chrome.collapsed]);

  // 2.5.3：滚动条只在悬停/滚动时出现，2 秒无操作后淡出（复用失焦隐藏语义）。
  const revealScrollbar = useCallback(() => {
    setScrollbarActive(true);
    if (scrollbarTimerRef.current !== null) {
      window.clearTimeout(scrollbarTimerRef.current);
    }
    scrollbarTimerRef.current = window.setTimeout(() => {
      scrollbarTimerRef.current = null;
      setScrollbarActive(false);
    }, 2000);
  }, []);

  useEffect(() => {
    const hide = () => setScrollbarActive(false);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("blur", hide);
      if (scrollbarTimerRef.current !== null) {
        window.clearTimeout(scrollbarTimerRef.current);
      }
    };
  }, []);

  // 鼠标滚轮只在第二层确实可横向滚动时接管，避免抢走普通滚轮语义。
  const handleWheel = useCallback((event: React.WheelEvent<HTMLDivElement>) => {
    const node = scrollRef.current;
    if (!node) return;
    if (node.scrollWidth <= node.clientWidth + 1) return;
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    event.preventDefault();
    node.scrollLeft += event.deltaY;
  }, []);

  const closePopoverAnd = useCallback(
    (action: () => void) => () => {
      closePopover();
      action();
    },
    [closePopover],
  );

  const syncState =
    chrome.syncState === "online"
      ? "online"
      : chrome.syncState === "offline"
        ? "offline"
        : "neutral";

  const activePanel =
    chrome.activeTab === "library"
      ? <LibraryPanel {...library} />
      : chrome.activeTab === "window"
        ? <WindowPanel {...windowPanel} />
        : <HomePanel {...home} />;

  return (
    <div
      className={`ribbon-shell${chrome.collapsed ? " is-collapsed" : ""}`}
      data-library-open={chrome.libraryOpen ? "true" : "false"}
      data-ribbon-collapsed={chrome.collapsed ? "true" : "false"}
      ref={ribbonRef}
    >
      <div className="ribbon-brand-zone">
        <button
          aria-expanded={openPopover === "brand"}
          aria-haspopup="menu"
          aria-label={t("ribbon.brandMenu")}
          className={`ribbon-app-btn${openPopover === "brand" ? " is-open" : ""}`}
          data-hover-tip={t("ribbon.brandMenu")}
          onClick={() => {
            if (brandPointerToggleRef.current) {
              brandPointerToggleRef.current = false;
              return;
            }
            togglePopover("brand");
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            brandPointerToggleRef.current = true;
            togglePopover("brand");
          }}
          type="button"
        >
          <img alt="" aria-hidden="true" src={appIcon} />
        </button>
        <span aria-hidden="true" className="ribbon-brand-divider" />
      </div>

      {openPopover === "brand" ? (
          <div className="ribbon-popover ribbon-brand-popover" role="menu" aria-label={t("ribbon.brandMenu")}>
            <div className="ribbon-brand-popover-head">
              <img alt="" aria-hidden="true" src={appIcon} />
              <div>
                <strong>Super Lib</strong>
                <span>v{chrome.version}</span>
              </div>
            </div>
            <div className="ribbon-popover-sep" />
            <div className="ribbon-popover-group">{t("ribbon.settingsGroup")}</div>
            <div className="ribbon-brand-settings-grid" role="group" aria-label={t("ribbon.settingsGroup")}>
              {APP_SETTINGS_CATEGORIES.map((category) => (
                <button
                  className="ribbon-brand-settings-item"
                  key={category.id}
                  onClick={closePopoverAnd(() => chrome.onOpenSettingsCategory(category.id))}
                  role="menuitem"
                  type="button"
                >
                  <Icon name={category.icon} size={14} />
                  <span>{t(category.labelKey)}</span>
                </button>
              ))}
            </div>
            <div className="ribbon-popover-sep" />
            <button
              className="ribbon-popover-item"
              onClick={closePopoverAnd(chrome.onOpenExtensions)}
              role="menuitem"
              type="button"
            >
              <Icon name="box" size={14} />
              <span>{t("ribbon.extensionsManager")}</span>
            </button>
            <button
              className="ribbon-popover-item"
              onClick={closePopoverAnd(chrome.onOpenBackgroundJobs)}
              role="menuitem"
              type="button"
            >
              <Icon name="activity" size={14} />
              <span>{t("ribbon.backgroundJobs")}</span>
            </button>
            <div className="ribbon-popover-sep" />
            <button
              className="ribbon-popover-item"
              onClick={closePopoverAnd(chrome.onOpenAbout)}
              role="menuitem"
              type="button"
            >
              <Icon name="info" size={14} />
              <span>{t("ribbon.about")}</span>
            </button>
            <button
              className="ribbon-popover-item"
              onClick={closePopoverAnd(chrome.onOpenAppLog)}
              role="menuitem"
              type="button"
            >
              <Icon name="file" size={14} />
              <span>{t("ribbon.viewDiagnostics")}</span>
            </button>
            <button
              className="ribbon-popover-item"
              onClick={closePopoverAnd(chrome.onCheckUpdates)}
              role="menuitem"
              type="button"
            >
              <Icon name="refresh" size={14} />
              <span>{t("ribbon.checkUpdates")}</span>
              {chrome.updateBadge ? (
                <span className="ribbon-popover-badge">{chrome.updateBadge}</span>
              ) : null}
            </button>
          </div>
        ) : null}

      <div className="ribbon-tier1">
        <div className="ribbon-tabs" role="tablist" aria-label={t("ribbon.tabsLabel")} ref={tabsRef}>
          {tabIndicator ? (
            <span
              aria-hidden="true"
              className="ribbon-tab-indicator"
              style={{
                width: `${tabIndicator.width}px`,
                transform: `translateX(${tabIndicator.left}px)`,
              }}
            />
          ) : null}
          <button
            aria-controls="ribbon-panel-home"
            aria-selected={chrome.activeTab === "home"}
            className={`ribbon-tab${chrome.activeTab === "home" ? " is-active" : ""}`}
            id="ribbon-tab-home"
            onClick={() => chrome.onSelectTab("home")}
            ref={(node) => {
              if (node) tabRefs.current.set("home", node);
              else tabRefs.current.delete("home");
            }}
            role="tab"
            tabIndex={chrome.activeTab === "home" ? 0 : -1}
            type="button"
          >
            {t("ribbon.tabHome")}
          </button>
          <button
            aria-controls="ribbon-panel-library"
            aria-selected={chrome.activeTab === "library"}
            className={`ribbon-tab${chrome.activeTab === "library" ? " is-active" : ""}`}
            id="ribbon-tab-library"
            onClick={() => chrome.onSelectTab("library")}
            ref={(node) => {
              if (node) tabRefs.current.set("library", node);
              else tabRefs.current.delete("library");
            }}
            role="tab"
            tabIndex={chrome.activeTab === "library" ? 0 : -1}
            type="button"
          >
            {t("ribbon.tabLibrary")}
          </button>
          <button
            aria-controls="ribbon-panel-window"
            aria-selected={chrome.activeTab === "window"}
            className={`ribbon-tab${chrome.activeTab === "window" ? " is-active" : ""}`}
            id="ribbon-tab-window"
            onClick={() => chrome.onSelectTab("window")}
            ref={(node) => {
              if (node) tabRefs.current.set("window", node);
              else tabRefs.current.delete("window");
            }}
            role="tab"
            tabIndex={chrome.activeTab === "window" ? 0 : -1}
            type="button"
          >
            {t("ribbon.tabWindow")}
          </button>
          <button
            aria-expanded={!chrome.collapsed}
            aria-label={chrome.collapsed ? t("ribbon.expand") : t("ribbon.collapse")}
            className="ribbon-fold-btn"
            data-hover-tip={chrome.collapsed ? t("ribbon.expand") : t("ribbon.collapse")}
            onClick={chrome.onToggleCollapsed}
            type="button"
          >
            <Icon name="chevron" size={18} />
          </button>
        </div>

        <div className="ribbon-drag-spacer" />

        <div className="ribbon-tier1-right">
          <span aria-hidden="true" className="ribbon-vsep" />
          <WindowsWindowControls shell={chrome.shell} />
        </div>
      </div>

      <div className="ribbon-tier2">
        <div
          className={`ribbon-tier2-scroll${canScroll ? " is-scrollable" : ""}${scrollbarActive ? " is-scroll-active" : ""}`}
          onPointerEnter={canScroll ? revealScrollbar : undefined}
          onScroll={revealScrollbar}
          onWheel={handleWheel}
          ref={scrollRef}
        >
          <div
            aria-labelledby={`ribbon-tab-${chrome.activeTab}`}
            className="ribbon-panel is-active"
            id={`ribbon-panel-${chrome.activeTab}`}
            role="tabpanel"
          >
            {activePanel}
          </div>
        </div>
        <div className="ribbon-tier2-aside">
          <div className="ribbon-popover-anchor">
            <button
              aria-expanded={openPopover === "library"}
              aria-haspopup="menu"
              aria-label={
                t("ribbon.libraryPill") +
                ": " +
                (chrome.libraryName ?? t("shell.noLibraryOpen"))
              }
              className={`ribbon-library-square${openPopover === "library" ? " is-open" : ""}`}
              data-hover-tip={chrome.libraryName ?? t("shell.noLibraryOpen")}
              onClick={() => togglePopover("library")}
              type="button"
            >
              {chrome.libraryOpen && libraryMonogram(chrome.libraryName) !== "" ? (
                <span aria-hidden="true" className="ribbon-library-initial">
                  {libraryMonogram(chrome.libraryName)}
                </span>
              ) : (
                <Icon name="folder" size={17} />
              )}
              <span
                aria-hidden="true"
                className="ribbon-sync-dot ribbon-library-square-dot"
                data-state={syncState}
                title={chrome.syncLabel ?? undefined}
              />
            </button>
            {openPopover === "library" ? (
              <div className="ribbon-popover align-right ribbon-library-popover" role="menu" aria-label={t("ribbon.libraryPill")}>
                {chrome.recentLibraries.length > 0 ? (
                  <>
                    <div className="ribbon-popover-group">{t("shell.otherLibraries")}</div>
                    {chrome.recentLibraries.map((entry) => (
                      <div className="ribbon-recent-row" key={entry.path}>
                        <button
                          className="ribbon-recent-open"
                          onClick={closePopoverAnd(() => chrome.onOpenRecent(entry.path))}
                          role="menuitem"
                          title={entry.path}
                          type="button"
                        >
                          <span className="ribbon-recent-name">{entry.name}</span>
                          <span className="ribbon-recent-path">{entry.path}</span>
                        </button>
                        <button
                          aria-label={t("shell.forgetRecentLibrary")}
                          className="ribbon-recent-forget"
                          onClick={() => chrome.onForgetRecent(entry.path)}
                          title={t("shell.forgetRecentLibrary")}
                          type="button"
                        >
                          <Icon name="close" size={11} />
                        </button>
                      </div>
                    ))}
                    <div className="ribbon-popover-sep" />
                  </>
                ) : null}
                <button
                  className="ribbon-popover-item"
                  onClick={closePopoverAnd(chrome.onOpenLibraryIndex)}
                  role="menuitem"
                  type="button"
                >
                  <Icon name="archive" size={14} />
                  <span>{t("ribbon.libraryIndex")}</span>
                </button>
                <button
                  className="ribbon-popover-item is-accent"
                  onClick={closePopoverAnd(chrome.onOpenRemoteSync)}
                  role="menuitem"
                  type="button"
                >
                  <Icon name="refresh" size={14} />
                  <span>{t("ribbon.syncRemote")}</span>
                  <span className="ribbon-popover-badge" data-state={syncState}>
                    {chrome.syncState === "online"
                      ? t("libraryIndex.syncOnline")
                      : chrome.syncState === "offline"
                        ? t("libraryIndex.syncOffline")
                        : chrome.syncState === "unconfigured"
                          ? t("libraryIndex.syncUnconfigured")
                          : t("libraryIndex.syncIdle")}
                  </span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
