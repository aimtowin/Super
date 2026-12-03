import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import appIcon from "../../assets/icons/app.png";
import { Icon, type IconName } from "./Icons";
import { iconActionAttrs } from "./icon-action-attrs";
import { useLocale, useT, type LocalePreference } from "./i18n";
import {
  indexedLibraryName,
  orderRecentLibraries,
  type LibraryIndexPreferences,
} from "./library-index-preferences";
import {
  WebdavSetupGuide,
  type WebdavConnectionState,
} from "./WebdavSetupGuide";
import "./library-index-v2.css";

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface LibraryIndexEntry {
  readonly path: string;
  readonly name: string;
  readonly libraryId?: string;
  /** 磁盘可访问性来自 Main 的存在性检查，不是网络探测。 */
  readonly available?: boolean;
}

export type RemoteSyncStatus =
  | { readonly state: "idle" }
  | { readonly state: "checking" }
  | { readonly state: "unconfigured" }
  | { readonly state: "online"; readonly serverLabel: string }
  | {
      readonly state: "offline";
      readonly serverLabel?: string;
      readonly message?: string;
    };

/**
 * 资源库索引的目录节点。嵌套 `children` 与扁平的 `depth` 两种返回形态都接受：
 * Lead 的 IPC 既可以返回完整树，也可以返回按 depth 标注的一维列表。
 */
export interface LibraryTreeFolder {
  readonly id: string;
  readonly name: string;
  /** 扁平返回时的相对深度（根为 0）；嵌套返回时由层级推导。 */
  readonly depth?: number;
  readonly children?: readonly LibraryTreeFolder[];
}

export interface LibraryTreeSnapshot {
  readonly name?: string;
  /** 与 `LibraryIndexEntry.path` 对应的资源库绝对路径。 */
  readonly path: string;
  readonly folders: readonly LibraryTreeFolder[];
}

export type LoadLibraryTree = (
  path: string,
) => Promise<LibraryTreeSnapshot>;

export interface LibraryIndexPageProps {
  entries: readonly LibraryIndexEntry[];
  /** 当前打开的资源库路径；用于标记当前项而不是把它从列表中移除。 */
  activeLibraryPath: string | null;
  busy: boolean;
  preferences: LibraryIndexPreferences;
  remoteSync: RemoteSyncStatus;
  onSetOrder: (paths: readonly string[]) => void;
  onSetDisplayName: (path: string, name: string) => void;
  onForgetRecent: (path: string) => void;
  onCreateLibrary: () => void;
  onOpenExistingLibrary: () => void;
  onImportLibrary: () => void;
  onOpenRecent: (path: string) => void;
  onRevealInFolder: (path: string) => void;
  onCopyLibraryId: (libraryId: string) => void;
  onOpenRemoteSync: () => void;
  onOpenSyncSettings: () => void;
  /** 首次进入时显示；跨重启记录已提示，之后不再主动展开。 */
  showSyncTutorial: boolean;
  onDismissSyncTutorial: () => void;
  onClose: () => void;

  // ---- 2.5.3 新增（全部可选，App 未接线时组件仍可工作） ----------------
  /** 真实版本号（App 传 packageJson.version），显示在底栏。 */
  version?: string;
  /** 语言偏好；缺省时读取 LocaleProvider 的当前偏好。 */
  locale?: LocalePreference;
  /** 语言切换回调；缺省时直接写入 LocaleProvider。 */
  onLocaleChange?: (locale: LocalePreference) => void;
  /** 单击资源库行时按需读取目录层级；缺省时显示未接入占位。 */
  loadLibraryTree?: LoadLibraryTree;
  /** 从硬盘删除资源库；缺省时菜单项禁用。确认弹窗由 Lead 实现。 */
  onDeleteFromDisk?: (path: string) => void;
}

// ---------------------------------------------------------------------------
// Constants & module-level caches
// ---------------------------------------------------------------------------

/** 单击展开 / 双击打开的冲突窗口。 */
const ROW_CLICK_DELAY_MS = 220;
const MENU_WIDTH_ESTIMATE = 286;
const MENU_HEIGHT_ESTIMATE = 380;
const MENU_EDGE_GAP = 8;

/**
 * 已读取的目录与展开状态跨「关闭索引 → 重新打开」保留（同一渲染进程内）。
 * App 关闭索引时会卸载本组件，故用模块级缓存而不是组件 state；不做持久化，
 * 重启后按需重新读取。
 */
const libraryTreeCache = new Map<string, LibraryTreeSnapshot>();
let rememberedExpandedLibraryPath: string | null = null;

// ---------------------------------------------------------------------------
// Tree helpers (pure)
// ---------------------------------------------------------------------------

interface FlatTreeFolder {
  readonly id: string;
  readonly name: string;
  readonly depth: number;
  readonly hasChildren: boolean;
}

function collectFlatFolders(
  folders: readonly LibraryTreeFolder[],
  depth: number,
  output: { id: string; name: string; depth: number }[],
): void {
  for (const folder of folders) {
    const nodeDepth =
      typeof folder.depth === "number" && Number.isFinite(folder.depth)
        ? Math.max(0, Math.floor(folder.depth))
        : depth;
    output.push({ id: folder.id, name: folder.name, depth: nodeDepth });
    if (folder.children !== undefined && folder.children.length > 0) {
      collectFlatFolders(folder.children, nodeDepth + 1, output);
    }
  }
}

/** 把嵌套或扁平返回统一成一维层级行，hasChildren 由后续行深度推导。 */
function buildFlatTree(
  snapshot: LibraryTreeSnapshot,
): readonly FlatTreeFolder[] {
  const collected: { id: string; name: string; depth: number }[] = [];
  collectFlatFolders(snapshot.folders, 0, collected);
  return collected.map((node, index) => ({
    id: node.id,
    name: node.name,
    depth: node.depth,
    hasChildren:
      index + 1 < collected.length &&
      collected[index + 1]!.depth > node.depth,
  }));
}

/** 首次展开某个库时只显示一级目录：所有 depth >= 1 且有子节点的条目先折叠。 */
function initialCollapsedForTree(
  snapshot: LibraryTreeSnapshot,
): readonly string[] {
  return buildFlatTree(snapshot)
    .filter((node) => node.depth >= 1 && node.hasChildren)
    .map((node) => node.id);
}

/** 折叠节点后仍应显示的层级行。 */
function visibleTreeRows(
  flat: readonly FlatTreeFolder[],
  collapsed: ReadonlySet<string>,
): readonly FlatTreeFolder[] {
  const rows: FlatTreeFolder[] = [];
  let hideDeeperThan: number | null = null;
  for (const node of flat) {
    if (hideDeeperThan !== null && node.depth > hideDeeperThan) continue;
    hideDeeperThan = null;
    rows.push(node);
    if (node.hasChildren && collapsed.has(node.id)) hideDeeperThan = node.depth;
  }
  return rows;
}

function treeErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.length > 0) return error.message;
  if (typeof error === "string" && error.length > 0) return error;
  if (
    error !== null &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return "";
}

function clampMenuPosition(x: number, y: number): { x: number; y: number } {
  const viewportWidth =
    document.documentElement.clientWidth || window.innerWidth;
  const viewportHeight =
    document.documentElement.clientHeight || window.innerHeight;
  return {
    x: Math.max(
      MENU_EDGE_GAP,
      Math.min(x, viewportWidth - MENU_WIDTH_ESTIMATE - MENU_EDGE_GAP),
    ),
    y: Math.max(
      MENU_EDGE_GAP,
      Math.min(y, viewportHeight - MENU_HEIGHT_ESTIMATE - MENU_EDGE_GAP),
    ),
  };
}

function syncStatusKey(status: RemoteSyncStatus):
  | "syncIdle"
  | "syncChecking"
  | "syncUnconfigured"
  | "syncOnline"
  | "syncOffline" {
  switch (status.state) {
    case "checking":
      return "syncChecking";
    case "unconfigured":
      return "syncUnconfigured";
    case "online":
      return "syncOnline";
    case "offline":
      return "syncOffline";
    case "idle":
    default:
      return "syncIdle";
  }
}

function availabilityKey(
  available: boolean | undefined,
): "pathAvailable" | "pathUnavailable" | "pathUnknown" {
  if (available === true) return "pathAvailable";
  if (available === false) return "pathUnavailable";
  return "pathUnknown";
}

function availabilityState(
  available: boolean | undefined,
): "online" | "offline" | "unknown" {
  if (available === true) return "online";
  if (available === false) return "offline";
  return "unknown";
}

// ---------------------------------------------------------------------------
// Tree panel
// ---------------------------------------------------------------------------

function LibraryTreePanel({
  path,
  snapshot,
  collapsed,
  label,
  emptyLabel,
  onToggleNode,
  onRequestCollapse,
}: {
  readonly path: string;
  readonly snapshot: LibraryTreeSnapshot;
  readonly collapsed: ReadonlySet<string>;
  readonly label: string;
  readonly emptyLabel: string;
  readonly onToggleNode: (path: string, nodeId: string) => void;
  readonly onRequestCollapse: (path: string) => void;
}): ReactNode {
  const flat = useMemo(() => buildFlatTree(snapshot), [snapshot]);
  const rows = useMemo(
    () => visibleTreeRows(flat, collapsed),
    [flat, collapsed],
  );

  const focusButton = (button: HTMLElement | undefined) => {
    button?.focus({ preventScroll: true });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        ".library-index-tree-row",
      ),
    );
    if (buttons.length === 0) return;
    const currentIndex = buttons.indexOf(
      document.activeElement as HTMLElement,
    );
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusButton(buttons[Math.min(buttons.length - 1, currentIndex + 1)]);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      focusButton(buttons[Math.max(0, currentIndex - 1)]);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      focusButton(buttons[0]);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      focusButton(buttons[buttons.length - 1]);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onRequestCollapse(path);
      return;
    }
    const active = buttons[currentIndex];
    if (active === undefined) return;
    const nodeId = active.dataset.treeNodeId;
    if (nodeId === undefined) return;
    const hasChildren = active.dataset.hasChildren === "true";
    if (!hasChildren) return;
    const isCollapsed = active.dataset.collapsed === "true";
    if (event.key === "ArrowRight" && isCollapsed) {
      event.preventDefault();
      onToggleNode(path, nodeId);
    } else if (event.key === "ArrowLeft" && !isCollapsed) {
      event.preventDefault();
      onToggleNode(path, nodeId);
    }
  };

  return (
    <div
      aria-label={label}
      className="library-index-tree"
      onKeyDown={handleKeyDown}
      role="group"
    >
      {rows.length === 0 ? (
        <p className="library-index-tree-empty">{emptyLabel}</p>
      ) : (
        rows.map((node, index) => {
          const isCollapsed = collapsed.has(node.id);
          return (
            <button
              aria-expanded={node.hasChildren ? !isCollapsed : undefined}
              className="library-index-tree-row"
              data-collapsed={node.hasChildren ? String(isCollapsed) : undefined}
              data-has-children={node.hasChildren ? "true" : undefined}
              data-tree-node-id={node.id}
              key={`${node.id}:${index}`}
              onClick={() => {
                if (node.hasChildren) onToggleNode(path, node.id);
              }}
              style={{ "--library-tree-depth": node.depth } as CSSProperties}
              type="button"
            >
              <span
                aria-hidden="true"
                className={`library-index-tree-disclosure${
                  node.hasChildren ? "" : " is-empty"
                }${isCollapsed ? "" : " is-expanded"}`}
              >
                {node.hasChildren ? (
                  <Icon name="chevron-right" size={11} />
                ) : null}
              </span>
              <span aria-hidden="true" className="library-index-tree-folder">
                <Icon name="folder" size={13} />
              </span>
              <span className="library-index-tree-name">{node.name}</span>
            </button>
          );
        })
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Context menu primitives (reuse the shared .context-menu look)
// ---------------------------------------------------------------------------

function IndexMenuButton({
  icon,
  label,
  danger = false,
  disabled = false,
  disabledReason,
  confirmDelete = false,
  onAction,
}: {
  readonly icon?: IconName;
  readonly label: string;
  readonly danger?: boolean;
  readonly disabled?: boolean;
  readonly disabledReason?: string;
  readonly confirmDelete?: boolean;
  readonly onAction: () => void;
}): ReactNode {
  return (
    <button
      aria-disabled={disabled || undefined}
      aria-label={label}
      className={`context-menu-item${danger ? " is-danger" : ""}${
        disabled ? " is-disabled" : ""
      }`}
      data-menu-confirm-delete={confirmDelete ? "true" : undefined}
      onClick={() => {
        if (disabled) return;
        onAction();
      }}
      role="menuitem"
      tabIndex={-1}
      title={disabled ? disabledReason : undefined}
      type="button"
    >
      {icon ? (
        <span className="context-menu-item-icon">
          <Icon name={icon} size={14} />
        </span>
      ) : null}
      <span className="context-menu-item-label">{label}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

type MenuState = { path: string; x: number; y: number } | null;

type TreeLoadState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly snapshot: LibraryTreeSnapshot }
  | { readonly status: "error"; readonly message: string };

/**
 * 资源库索引（2.5.3 重做）。
 *
 * 正方形「流光玻璃」浮窗覆盖在品牌空页背景上：左列「我的资源库」列出全部
 * 登记资源库，单击行展开目录层级、双击进入；右侧保留创建 / 打开 / 导入 /
 * 同步同级入口与 WebDAV 状态。右键菜单复用应用统一的 context-menu 语义类，
 * 支持键盘导航与危险操作二次确认。组件只做展示与本地交互，不写库元数据、
 * 不删除磁盘文件（删除动作交由 Lead 传入的 onDeleteFromDisk 处理）。
 */
export function LibraryIndexPage({
  entries,
  activeLibraryPath,
  busy,
  preferences,
  remoteSync,
  onSetOrder,
  onSetDisplayName,
  onForgetRecent,
  onCreateLibrary,
  onOpenExistingLibrary,
  onImportLibrary,
  onOpenRecent,
  onRevealInFolder,
  onCopyLibraryId,
  onOpenRemoteSync,
  onOpenSyncSettings,
  showSyncTutorial,
  onDismissSyncTutorial,
  onClose,
  version,
  locale: localeProp,
  onLocaleChange,
  loadLibraryTree,
  onDeleteFromDisk,
}: LibraryIndexPageProps): ReactNode {
  const t = useT();
  const { preference: contextLocalePreference, setLocale } = useLocale();
  const [menu, setMenu] = useState<MenuState>(null);
  const [armedDeletePath, setArmedDeletePath] = useState<string | null>(null);
  const [reorderMode, setReorderMode] = useState(false);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [draggingPath, setDraggingPath] = useState<string | null>(null);
  const [webdavGuideOpen, setWebdavGuideOpen] = useState(false);
  const [expandedPath, setExpandedPath] = useState<string | null>(
    () => rememberedExpandedLibraryPath,
  );
  const [collapsedNodes, setCollapsedNodes] = useState<
    Readonly<Record<string, readonly string[]>>
  >({});
  const [treeStates, setTreeStates] = useState<Record<string, TreeLoadState>>(
    () => {
      const initial: Record<string, TreeLoadState> = {};
      for (const [path, snapshot] of libraryTreeCache) {
        initial[path] = { status: "ready", snapshot };
      }
      return initial;
    },
  );

  const pendingFocusPath = useRef<string | null>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuFocusReturnRef = useRef<string | null>(null);
  const rowClickTimerRef = useRef<number | null>(null);
  const treeLoadTokensRef = useRef(new Map<string, number>());

  const ordered = useMemo(
    () => orderRecentLibraries(entries, preferences.order),
    [entries, preferences.order],
  );

  const orderedPaths = useCallback(
    () => ordered.map((entry) => entry.path),
    [ordered],
  );

  const expandedCollapsed = useMemo<ReadonlySet<string>>(() => {
    if (expandedPath === null) return new Set<string>();
    return new Set(collapsedNodes[expandedPath] ?? []);
  }, [collapsedNodes, expandedPath]);

  const activeLocalePreference: LocalePreference =
    localeProp ?? contextLocalePreference;

  const moveEntry = useCallback(
    (path: string, delta: number) => {
      const paths = orderedPaths();
      const from = paths.indexOf(path);
      if (from < 0) return;
      const to = from + delta;
      if (to < 0 || to >= paths.length) return;
      const next = [...paths];
      const [moved] = next.splice(from, 1);
      if (moved === undefined) return;
      next.splice(to, 0, moved);
      pendingFocusPath.current = path;
      onSetOrder(next);
    },
    [onSetOrder, orderedPaths],
  );

  const dropOn = useCallback(
    (targetPath: string) => {
      if (draggingPath === null || draggingPath === targetPath) return;
      const paths = orderedPaths();
      const from = paths.indexOf(draggingPath);
      const to = paths.indexOf(targetPath);
      if (from < 0 || to < 0) return;
      const next = [...paths];
      const [moved] = next.splice(from, 1);
      if (moved === undefined) return;
      next.splice(to, 0, moved);
      onSetOrder(next);
      setDraggingPath(null);
    },
    [draggingPath, onSetOrder, orderedPaths],
  );

  const focusRow = useCallback((path: string) => {
    window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>(
          `[data-library-path="${CSS.escape(path)}"]`,
        )
        ?.focus({ preventScroll: true });
    });
  }, []);

  const closeMenu = useCallback((restoreFocus = true) => {
    const returnPath = menuFocusReturnRef.current;
    menuFocusReturnRef.current = null;
    if (restoreFocus && returnPath !== null) {
      window.requestAnimationFrame(() => {
        document
          .querySelector<HTMLElement>(
            `[data-library-path="${CSS.escape(returnPath)}"]`,
          )
          ?.focus({ preventScroll: true });
      });
    }
    setMenu(null);
    setArmedDeletePath(null);
  }, []);

  const openMenuAt = useCallback((path: string, x: number, y: number) => {
    const clamped = clampMenuPosition(x, y);
    menuFocusReturnRef.current = path;
    setArmedDeletePath(null);
    setMenu({ path, x: clamped.x, y: clamped.y });
  }, []);

  const loadTree = useCallback(
    (path: string) => {
      if (loadLibraryTree === undefined) {
        setTreeStates((current) => ({
          ...current,
          [path]: {
            status: "error",
            message: t("libraryIndex.treeUnavailable"),
          },
        }));
        return;
      }
      const token = (treeLoadTokensRef.current.get(path) ?? 0) + 1;
      treeLoadTokensRef.current.set(path, token);
      setTreeStates((current) => ({
        ...current,
        [path]: { status: "loading" },
      }));
      void loadLibraryTree(path)
        .then((snapshot) => {
          if (treeLoadTokensRef.current.get(path) !== token) return;
      setCollapsedNodes((current) =>
        current[path] === undefined
          ? { ...current, [path]: initialCollapsedForTree(snapshot) }
          : current,
      );
          libraryTreeCache.set(path, snapshot);
          setTreeStates((current) => ({
            ...current,
            [path]: { status: "ready", snapshot },
          }));
        })
        .catch((error: unknown) => {
          if (treeLoadTokensRef.current.get(path) !== token) return;
          const detail =
            treeErrorMessage(error) || t("libraryIndex.treeErrorUnknown");
          setTreeStates((current) => ({
            ...current,
            [path]: { status: "error", message: detail },
          }));
        });
    },
    [loadLibraryTree, t],
  );

  const expandPath = useCallback(
    (path: string) => {
      rememberedExpandedLibraryPath = path;
      setExpandedPath(path);
      const state = treeStates[path];
      if (state?.status === "ready") {
        setCollapsedNodes((current) =>
          current[path] === undefined
            ? { ...current, [path]: initialCollapsedForTree(state.snapshot) }
            : current,
        );
      }
      if (
        loadLibraryTree !== undefined &&
        (state === undefined || state.status === "error")
      ) {
        loadTree(path);
      } else if (state === undefined) {
        setTreeStates((current) => ({
          ...current,
          [path]: {
            status: "error",
            message: t("libraryIndex.treeUnavailable"),
          },
        }));
      }
    },
    [loadLibraryTree, loadTree, t, treeStates],
  );

  const toggleExpanded = useCallback(
    (path: string) => {
      if (expandedPath === path) {
        rememberedExpandedLibraryPath = null;
        setExpandedPath(null);
        return;
      }
      expandPath(path);
    },
    [expandPath, expandedPath],
  );

  const toggleTreeNode = useCallback(
    (path: string, nodeId: string) => {
      setCollapsedNodes((current) => {
        const existing = new Set(current[path] ?? []);
        if (existing.has(nodeId)) existing.delete(nodeId);
        else existing.add(nodeId);
        return { ...current, [path]: [...existing] };
      });
    },
    [],
  );

  const collapseLibraryTree = useCallback((path: string) => {
    rememberedExpandedLibraryPath = null;
    setExpandedPath(null);
    focusRow(path);
  }, [focusRow]);

  const commitRename = useCallback(() => {
    if (renamingPath === null) return;
    onSetDisplayName(renamingPath, renameValue);
    setRenamingPath(null);
  }, [onSetDisplayName, renameValue, renamingPath]);

  const startRename = useCallback(
    (entry: LibraryIndexEntry) => {
      setRenamingPath(entry.path);
      setRenameValue(indexedLibraryName(entry, preferences.displayNames));
    },
    [preferences.displayNames],
  );

  // 单击/双击冲突：单击延迟执行展开，双击取消计时并直接打开。
  const scheduleRowToggle = useCallback(
    (path: string) => {
      if (rowClickTimerRef.current !== null) {
        window.clearTimeout(rowClickTimerRef.current);
      }
      rowClickTimerRef.current = window.setTimeout(() => {
        rowClickTimerRef.current = null;
        toggleExpanded(path);
      }, ROW_CLICK_DELAY_MS);
    },
    [toggleExpanded],
  );

  const openLibraryNow = useCallback(
    (path: string) => {
      if (rowClickTimerRef.current !== null) {
        window.clearTimeout(rowClickTimerRef.current);
        rowClickTimerRef.current = null;
      }
      onOpenRecent(path);
    },
    [onOpenRecent],
  );

  useEffect(() => {
    return () => {
      if (rowClickTimerRef.current !== null) {
        window.clearTimeout(rowClickTimerRef.current);
        rowClickTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const path = pendingFocusPath.current;
    if (path === null) return;
    pendingFocusPath.current = null;
    document
      .querySelector<HTMLButtonElement>(
        `[data-library-path="${CSS.escape(path)}"]`,
      )
      ?.focus();
  }, [ordered]);

  useEffect(() => {
    if (renamingPath === null) return;
    renameInputRef.current?.focus();
    renameInputRef.current?.select();
  }, [renamingPath]);

  // 菜单：点击外部 / Esc / 窗口缩放都会关闭；滚动不关闭（浮窗内部可滚动）。
  useEffect(() => {
    if (menu === null) return;
    const handleMouseDown = (event: MouseEvent) => {
      if (
        menuRef.current !== null &&
        event.target instanceof Node &&
        menuRef.current.contains(event.target)
      ) {
        return;
      }
      closeMenu(false);
    };
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
    };
    const handleResize = () => closeMenu(false);
    document.addEventListener("mousedown", handleMouseDown, true);
    document.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("resize", handleResize);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [closeMenu, menu]);

  useEffect(() => {
    if (menu === null) return;
    const first =
      armedDeletePath !== null
        ? menuRef.current?.querySelector<HTMLElement>(
            '[data-menu-confirm-delete="true"]',
          )
        : menuRef.current?.querySelector<HTMLElement>(
            '[role="menuitem"]:not([aria-disabled="true"])',
          );
    first?.focus({ preventScroll: true });
  }, [armedDeletePath, menu]);

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])',
      ),
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    const focusAt = (index: number) => {
      items[(index + items.length) % items.length]?.focus({
        preventScroll: true,
      });
    };
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusAt(currentIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusAt(currentIndex - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusAt(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusAt(items.length - 1);
    } else if (event.key === "Tab") {
      event.preventDefault();
      focusAt(currentIndex + (event.shiftKey ? -1 : 1));
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
    }
  };

  const handleRowKeyDown = useCallback(
    (
      event: KeyboardEvent<HTMLButtonElement>,
      path: string,
      index: number,
    ) => {
      if (event.altKey && event.key === "ArrowUp") {
        event.preventDefault();
        moveEntry(path, -1);
        return;
      }
      if (event.altKey && event.key === "ArrowDown") {
        event.preventDefault();
        moveEntry(path, 1);
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        const next = ordered[index + 1];
        if (next) focusRow(next.path);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        const previous = ordered[index - 1];
        if (previous) focusRow(previous.path);
        return;
      }
      if (event.key === "Home") {
        event.preventDefault();
        const first = ordered[0];
        if (first) focusRow(first.path);
        return;
      }
      if (event.key === "End") {
        event.preventDefault();
        const last = ordered[ordered.length - 1];
        if (last) focusRow(last.path);
        return;
      }
      if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
        event.preventDefault();
        const rect = event.currentTarget.getBoundingClientRect();
        openMenuAt(path, rect.left + 24, rect.top + rect.height);
        return;
      }
      if (event.key === "Escape" && expandedPath === path) {
        event.preventDefault();
        rememberedExpandedLibraryPath = null;
        setExpandedPath(null);
      }
    },
    [expandedPath, focusRow, moveEntry, openMenuAt, ordered],
  );

  const handleListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (!reorderMode) return;
    if (event.key === "Escape" || event.key === "Enter") {
      event.preventDefault();
      setReorderMode(false);
    }
  };

  const handleLocaleChange = (next: LocalePreference) => {
    if (onLocaleChange !== undefined) onLocaleChange(next);
    else setLocale(next);
  };

  const statusKey = syncStatusKey(remoteSync);
  const statusLabel =
    remoteSync.state === "online"
      ? remoteSync.serverLabel
      : remoteSync.state === "offline"
        ? (remoteSync.message ??
          remoteSync.serverLabel ??
          t("libraryIndex.syncOffline"))
        : t(`libraryIndex.${statusKey}`);

  const guideConnection = {
    state: remoteSync.state as WebdavConnectionState,
    message:
      remoteSync.state === "offline"
        ? remoteSync.message
        : remoteSync.state === "online"
          ? remoteSync.serverLabel
          : undefined,
  };

  const menuEntry =
    menu === null
      ? undefined
      : ordered.find((entry) => entry.path === menu.path);
  const menuDisplayName =
    menuEntry === undefined
      ? ""
      : indexedLibraryName(menuEntry, preferences.displayNames);
  const menuDeleteTarget =
    menuEntry !== undefined && armedDeletePath === menuEntry.path;

  const renderTreeState = (path: string, label: string) => {
    const state = treeStates[path];
    if (state === undefined || state.status === "loading") {
      return (
        <div
          aria-live="polite"
          className="library-index-tree-placeholder"
          role="status"
        >
          <span aria-hidden="true" className="library-index-tree-spinner">
            <Icon name="loader" size={13} />
          </span>
          {t("libraryIndex.treeLoading")}
        </div>
      );
    }
    if (state.status === "error") {
      return (
        <div className="library-index-tree-placeholder is-error">
          <p className="library-index-tree-error">
            {t("libraryIndex.treeError", { message: state.message })}
          </p>
          {loadLibraryTree !== undefined ? (
            <button
              className="text-button library-index-tree-retry"
              onClick={() => loadTree(path)}
              type="button"
            >
              {t("libraryIndex.treeRetry")}
            </button>
          ) : null}
        </div>
      );
    }
    return (
      <LibraryTreePanel
        collapsed={expandedCollapsed}
        emptyLabel={t("libraryIndex.treeEmpty")}
        label={t("libraryIndex.treeLabel", { name: label })}
        onRequestCollapse={collapseLibraryTree}
        onToggleNode={toggleTreeNode}
        path={path}
        snapshot={state.snapshot}
      />
    );
  };

  const renderEntry = (entry: LibraryIndexEntry, index: number) => {
    const current =
      activeLibraryPath !== null && entry.path === activeLibraryPath;
    const displayName = indexedLibraryName(
      entry,
      preferences.displayNames,
    );
    const markState = availabilityState(entry.available);
    const markLabel = t(`libraryIndex.${availabilityKey(entry.available)}`);
    const isExpanded = expandedPath === entry.path;
    const isDragging = draggingPath === entry.path;

    if (renamingPath === entry.path) {
      return (
        <li className="library-index-entry" key={entry.path}>
          <div className="library-index-row is-renaming">
            <span
              aria-hidden="true"
              className="library-index-status-mark"
              data-state={markState}
            />
            <input
              aria-label={t("libraryIndex.renameLabel", { name: displayName })}
              className="text-field library-index-rename-input"
              maxLength={200}
              onBlur={commitRename}
              onChange={(event) => setRenameValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitRename();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  setRenamingPath(null);
                }
              }}
              ref={renameInputRef}
              value={renameValue}
            />
            <span className="library-index-row-path">{entry.path}</span>
          </div>
        </li>
      );
    }

    return (
      <li
        className={`library-index-entry${isExpanded ? " is-expanded" : ""}`}
        key={entry.path}
      >
        <div
          className={`library-index-row${current ? " is-current" : ""}${
            isDragging ? " is-dragging" : ""
          }${isExpanded ? " is-expanded" : ""}`}
          onDragOver={(event) => {
            if (draggingPath === null) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
          }}
          onDrop={(event) => {
            event.preventDefault();
            dropOn(entry.path);
          }}
        >
          <span
            aria-label={markLabel}
            className="library-index-status-mark"
            data-state={markState}
            role="img"
            title={markLabel}
          />
          <button
            aria-current={current ? "true" : undefined}
            aria-expanded={isExpanded}
            className="library-index-row-button"
            data-library-path={entry.path}
            disabled={busy}
            draggable={!busy}
            onClick={() => scheduleRowToggle(entry.path)}
            onContextMenu={(event) => {
              event.preventDefault();
              event.stopPropagation();
              openMenuAt(entry.path, event.clientX, event.clientY);
            }}
            onDoubleClick={() => openLibraryNow(entry.path)}
            onDragEnd={() => setDraggingPath(null)}
            onDragStart={(event) => {
              setDraggingPath(entry.path);
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", entry.path);
            }}
            onKeyDown={(event) => handleRowKeyDown(event, entry.path, index)}
            title={t("libraryIndex.singleClickHint")}
            type="button"
          >
            <span
              aria-hidden="true"
              className={`library-index-row-disclosure${
                isExpanded ? " is-expanded" : ""
              }`}
            >
              <Icon name="chevron-right" size={12} />
            </span>
            <span className="library-index-row-texts">
              <span className="library-index-row-name">{displayName}</span>
              <span className="library-index-row-path">{entry.path}</span>
            </span>
            {current ? (
              <span
                aria-label={t("libraryIndex.current")}
                className="library-index-current-arrow"
                role="img"
                title={t("libraryIndex.current")}
              >
                <Icon name="chevron-right" size={15} />
              </span>
            ) : null}
          </button>
        </div>
        {isExpanded ? (
          <div className="library-index-tree-wrap">
            {renderTreeState(entry.path, displayName)}
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <section
      aria-label={t("libraryIndex.title")}
      className="library-index-page library-index-window"
      data-library-index-window="true"
      data-testid="library-index-page"
    >
      <span aria-hidden="true" className="library-index-window-sheen" />

      <header className="library-index-header library-index-window-header">
        <div className="library-index-heading">
          <span className="library-index-eyebrow">
            {t("brandEmpty.wordmark")}
          </span>
          <h1 className="library-index-title">{t("libraryIndex.title")}</h1>
          <p className="library-index-lead">{t("libraryIndex.lead")}</p>
        </div>
        <button
          className="library-index-close"
          onClick={onClose}
          type="button"
          {...iconActionAttrs(t("libraryIndex.close"))}
        >
          <Icon name="close" size={16} />
        </button>
      </header>

      <div className="library-index-window-body">
        <section
          aria-label={t("libraryIndex.myLibraries")}
          className="library-index-libraries"
        >
          <div className="library-index-section-head">
            <span>{t("libraryIndex.myLibraries")}</span>
            <span className="library-index-count">
              {t("libraryIndex.libraryCount", { count: entries.length })}
            </span>
          </div>
          {reorderMode ? (
            <p className="library-index-reorder-hint" role="status">
              {t("libraryIndex.moveHint")}
            </p>
          ) : null}
          <ul className="library-index-list" onKeyDown={handleListKeyDown}>
            {ordered.map((entry, index) => renderEntry(entry, index))}
            {ordered.length === 0 ? (
              <li className="library-index-empty">
                {t("libraryIndex.emptyRecents")}
              </li>
            ) : null}
          </ul>
          <p className="library-index-order-hint">
            {t("libraryIndex.orderHint")}
          </p>
        </section>

        <section
          aria-label={t("libraryIndex.actionsLabel")}
          className="library-index-actions"
        >
          <div className="library-index-brand">
            <img
              alt=""
              aria-hidden="true"
              className="library-index-brand-icon"
              src={appIcon}
            />
            <span className="library-index-brand-name">
              {t("brandEmpty.wordmark")}
            </span>
            {version !== undefined && version.length > 0 ? (
              <span className="library-index-brand-version">v{version}</span>
            ) : null}
          </div>
          <p className="library-index-actions-lead">
            {t("libraryIndex.actionsLead")}
          </p>
          <div className="library-index-primary-actions">
            <button
              className="primary-button library-index-primary-action"
              disabled={busy}
              onClick={onCreateLibrary}
              type="button"
            >
              <Icon name="plus" size={15} />
              {t("shell.createLibrary")}
            </button>
            <button
              className="secondary-button library-index-primary-action"
              disabled={busy}
              onClick={onOpenExistingLibrary}
              type="button"
            >
              <Icon name="folder" size={15} />
              {t("shell.openLibrary")}
            </button>
            <button
              className="secondary-button library-index-primary-action"
              disabled={busy}
              onClick={onImportLibrary}
              type="button"
            >
              <Icon name="download" size={15} />
              {t("toolbar.importLibrary")}
            </button>
            <button
              aria-describedby="library-index-sync-status"
              className="secondary-button library-index-primary-action library-index-sync-action"
              disabled={busy}
              onClick={onOpenRemoteSync}
              type="button"
            >
              <span
                aria-hidden="true"
                className="library-index-sync-mark"
                data-state={
                  remoteSync.state === "online"
                    ? "online"
                    : remoteSync.state === "offline"
                      ? "offline"
                      : "neutral"
                }
              />
              {t("ribbon.syncRemote")}
            </button>
          </div>
          <p
            className="library-index-sync-status-line"
            data-state={remoteSync.state}
            id="library-index-sync-status"
          >
            {statusLabel}
          </p>

          {webdavGuideOpen ? (
            <WebdavSetupGuide
              busy={busy}
              connection={guideConnection}
              onClose={() => setWebdavGuideOpen(false)}
              onOpenSyncSettings={onOpenSyncSettings}
              onOpenSyncWizard={onOpenRemoteSync}
            />
          ) : (
            <div className="library-index-sync-tools">
              <button
                aria-describedby="library-index-sync-status"
                className="text-button library-index-webdav-guide-button"
                onClick={() => setWebdavGuideOpen(true)}
                type="button"
              >
                <Icon name="globe" size={13} />
                {t("libraryIndex.webdavGuide")}
              </button>
              <span className="library-index-webdav-guide-hint">
                {t("libraryIndex.webdavGuideHint")}
              </span>
            </div>
          )}

          {showSyncTutorial && !webdavGuideOpen ? (
            <div className="library-index-tutorial" role="note">
              <strong>{t("libraryIndex.tutorialTitle")}</strong>
              <ol className="library-index-tutorial-steps">
                <li>{t("libraryIndex.tutorialStep1")}</li>
                <li>{t("libraryIndex.tutorialStep2")}</li>
                <li>{t("libraryIndex.tutorialStep3")}</li>
              </ol>
              <div className="library-index-tutorial-actions">
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={onOpenSyncSettings}
                  type="button"
                >
                  {t("libraryIndex.remoteSyncSettings")}
                </button>
                <button
                  className="text-button library-index-tutorial-dismiss"
                  onClick={onDismissSyncTutorial}
                  type="button"
                >
                  {t("libraryIndex.tutorialDismiss")}
                </button>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <footer className="library-index-footer">
        <span
          aria-label={
            version !== undefined && version.length > 0
              ? t("libraryIndex.versionLabel", { version })
              : t("libraryIndex.versionPending")
          }
          className="library-index-version"
        >
          {version !== undefined && version.length > 0 ? `v${version}` : null}
        </span>
        <label className="library-index-locale">
          <span className="library-index-locale-label">
            {t("shell.language")}
          </span>
          <select
            aria-label={t("libraryIndex.languageLabel")}
            className="library-index-locale-select"
            onChange={(event) =>
              handleLocaleChange(event.target.value as LocalePreference)
            }
            value={activeLocalePreference}
          >
            <option value="zh-CN">{t("shell.languageZh")}</option>
            <option value="en">{t("shell.languageEn")}</option>
            <option value="system">{t("shell.languageSystem")}</option>
          </select>
        </label>
      </footer>

      {menu !== null && menuEntry !== undefined
        ? createPortal(
            <>
              <div className="context-menu-backdrop" />
              <div
                aria-label={t("libraryIndex.menuLabel")}
                className="context-menu library-index-menu"
                onKeyDown={handleMenuKeyDown}
                ref={menuRef}
                role="menu"
                style={{ left: menu.x, top: menu.y }}
              >
                <IndexMenuButton
                  disabled={menuEntry.libraryId === undefined}
                  disabledReason={t("libraryIndex.copyIdUnavailable")}
                  icon="copy"
                  label={t("libraryIndex.copyId")}
                  onAction={() => {
                    if (menuEntry.libraryId === undefined) return;
                    onCopyLibraryId(menuEntry.libraryId);
                    closeMenu();
                  }}
                />
                <IndexMenuButton
                  icon="edit"
                  label={t("libraryIndex.rename")}
                  onAction={() => {
                    startRename(menuEntry);
                    closeMenu(false);
                  }}
                />
                <IndexMenuButton
                  icon="sort-asc"
                  label={t("libraryIndex.move")}
                  onAction={() => {
                    setReorderMode(true);
                    closeMenu();
                  }}
                />
                <IndexMenuButton
                  icon="folder"
                  label={t("libraryIndex.reveal")}
                  onAction={() => {
                    onRevealInFolder(menuEntry.path);
                    closeMenu();
                  }}
                />
                <div className="context-menu-section">
                  <IndexMenuButton
                    danger
                    disabled={
                      activeLibraryPath !== null &&
                      menuEntry.path === activeLibraryPath
                    }
                    disabledReason={t("libraryIndex.forgetCurrentBlocked")}
                    icon="close"
                    label={t("libraryIndex.forget")}
                    onAction={() => {
                      if (
                        activeLibraryPath !== null &&
                        menuEntry.path === activeLibraryPath
                      ) {
                        return;
                      }
                      onForgetRecent(menuEntry.path);
                      closeMenu();
                    }}
                  />
                  {menuDeleteTarget ? (
                    <>
                      <div className="context-menu-scope-note">
                        {t("libraryIndex.deleteConfirmNote", {
                          name: menuDisplayName,
                        })}
                      </div>
                      <IndexMenuButton
                        confirmDelete
                        danger
                        icon="trash"
                        label={t("libraryIndex.deleteConfirm")}
                        onAction={() => {
                          onDeleteFromDisk?.(menuEntry.path);
                          closeMenu();
                        }}
                      />
                      <IndexMenuButton
                        icon="undo"
                        label={t("libraryIndex.deleteCancel")}
                        onAction={() => setArmedDeletePath(null)}
                      />
                    </>
                  ) : (
                    <IndexMenuButton
                      danger
                      disabled={onDeleteFromDisk === undefined}
                      disabledReason={t("libraryIndex.deleteFromDiskUnavailable")}
                      icon="trash"
                      label={t("libraryIndex.deleteFromDisk")}
                      onAction={() => setArmedDeletePath(menuEntry.path)}
                    />
                  )}
                </div>
              </div>
            </>,
            document.body,
          )
        : null}
    </section>
  );
}