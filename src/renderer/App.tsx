import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { createPortal, flushSync } from "react-dom";

import { Icon, type IconName } from "./Icons";
import { resolvePreviewKeyboardAsset } from "./preview-keyboard";
import { iconActionAttrs } from "./icon-action-attrs";
import { Progress } from "./ui/primitives";
import { EditTextContextMenuHost } from "./edit-text-context-menu";
import { HoverTipHost } from "./hover-tip";
import {
  corruptAssetAffordance,
  isCorruptAsset,
  missingAssetAffordance,
  shouldShowMissingAssetOverlay,
} from "./availability-affordance";
import {
  assetTypeBadgeLabel,
  fileExtensionLabel,
  formatSequenceDuration,
  shouldShowAssetCardBadges,
  shouldShowDurationBadge,
  shouldShowExtensionBadge,
  shouldShowTypeBadgeAlongsideExtension,
} from "./asset-card-badges";
import {
  resolveAssetSourceBadgeLabel,
  shouldShowAssetSourceBadge,
} from "./asset-source-badge";
import {
  assetCardKey,
  isCardHoverPreviewable,
  isCardSequencePlayable,
  resolveAssetCardCoverUrl,
} from "./asset-card-hover-preview";
import { shouldShowThumbnailFailureBadge } from "./thumbnail-failure-badge";
import {
  normalizeVisibleWindowAssetIds,
  visibleWindowReportKey,
} from "./visible-window";
import {
  assetSupportsThumbnail,
  isBenignThumbnailErrorCode,
} from "../shared/thumbnail-support";
import { AssetCardMedia } from "./AssetCardMedia";
import { FileTypeThumbnail } from "./FileTypeThumbnail";
import { useAssetCardHoverPreview } from "./use-asset-card-hover-preview";
import { resolveSearchSnippetCaption } from "./search-snippet-caption";
import { parseSearchExpression, splitSearchHighlights } from "./search-expression";
import { ConvertLinkedDialog } from "./ConvertLinkedDialog";
import { LinkedFolderCollectionDialog } from "./LinkedFolderCollectionDialog";
import { LinkedRulesDialog } from "./LinkedRulesDialog";
import { TagManagementWorkspace } from "./TagManagementWorkspace";
import { useFolderDeleteActions } from "./use-folder-delete-actions";
import { useFolderOrganizeActions } from "./use-folder-organize-actions";
import { useFolderCommandShortcuts } from "./use-folder-command-shortcuts";
import { useWindowsBrowseShortcutBridge } from "./use-windows-browse-shortcut-bridge";
import { useCollectionCommandShortcuts } from "./use-collection-command-shortcuts";
import { ExportDialog } from "./ExportDialog";
import { ImportDialog } from "./ImportDialog";
import { ImportLibraryChooserDialog, OpenLibraryChooserDialog } from "./ImportLibraryChooserDialog";
import { QuickStartGuide } from "./QuickStartGuide";
import { ConfirmActionDialog } from "./ConfirmActionDialog";
import { EmptyWorkspacePage } from "./EmptyWorkspacePage";
import { useQuickStart } from "./use-quick-start";
import {
  NavigationSidebar,
} from "./NavigationSidebar";
import { resolveCollectionDrop } from "./collection-drag-drop";
import { LibrarySwitcher, buildRecentLibraryMenuEntries, type RecentLibraryMenuEntry } from "./LibrarySwitcher";
import { BrandEmptyPage } from "./BrandEmptyPage";
import {
  LibraryIndexPage,
  type LibraryTreeSnapshot,
  type RemoteSyncStatus,
} from "./LibraryIndexPage";
import { useLibraryIndexPreferences } from "./use-library-index-preferences";
import { Ribbon, type RibbonScope, type RibbonSyncState } from "./Ribbon";
import {
  loadRibbonPreferences,
  saveRibbonPreferences,
  withRibbonCollapsed,
  withRibbonTab,
  type RibbonPreferences,
} from "./ribbon-preferences";
import { WorkspaceSearch } from "./WorkspaceSearch";
import type { SidebarSort } from "./sidebar-discovery";
import {
  buildMainMenuSections,
  SUPER_VERSION,
  type MainMenuItem,
} from "./main-menu-items";
import { CanvasToolbarControls } from "./CanvasToolbarControls";
import { ScopeHistoryButtons } from "./ScopeHistoryButtons";
import {
  ScopeBreadcrumbs,
  buildScopeBreadcrumbSegments,
} from "./ScopeBreadcrumbs";
import {
  buildLinkedFolderBreadcrumbTrail,
  buildManagedFolderBreadcrumbTrail,
} from "./folder-breadcrumb-trail";
import { folderBrowseScope } from "./folder-browse-scope";
import { useFolderBrowseEntries, type FolderBrowseRequest } from "./use-folder-browse-entries";
import {
  linkedDirectoryName,
  linkedRevealFolderId,
  parseLinkedVirtualFolderId,
} from "../shared/linked-folder-tree";
import {
  resolveBrowseCanvasBodyLayout,
  resolveFolderBrowseParentId,
  shouldShowFolderBrowseCards,
} from "./folder-browse-canvas";
import { collectFolderCoverCandidateAssetIds } from "./folder-cover-refresh";
import {
  decrementScopeCount,
  removeAssetIdsLocally,
} from "./asset-local-refresh";
import { FolderCard } from "./FolderCard";
import {
  folderRecursivePreference,
  loadFolderRecursivePreferences,
  saveFolderRecursivePreferences,
  withFolderRecursiveEnabled,
} from "./folder-recursive-preferences";
import { useT, useLocale, translateForLocale, type AppLocale } from "./i18n";
import type { AiApiFormat } from "../shared/ai-endpoints";
import type { ApplicationMenuCommand } from "../shared/application-menu";
import type { SuperMcpSettingsApi } from "../shared/mcp";
import type { AssetChangeEvent, HistoryStatus } from "../shared/protocol/responses";
import { createCoalescedRefresh } from "./coalesced-refresh";
import { hydrateContent } from "./content-hydration";
import { nextAssetNotificationCandidate } from "./watcher-notification-policy";
import { createSerialPoll } from "./serial-poll";
import { invalidateChangedAssetArtifacts } from "./asset-change-cache";
import { isEditableTextTarget } from "../shared/edit-context-menu";
import type { SearchQuery } from "../shared/asset-types";
import {
  createWorkspaceNavHistory,
  type WorkspaceNavLocation,
} from "./workspace-nav-history";
import { mergeAssetSummaries } from "./merge-asset-summaries";
import {
  RelinkPreview,
  type BatchRelinkPreviewSession,
  formatRelinkExamplePath,
} from "./RelinkPreview";
import { MoveDialog } from "./MoveDialog";
import { RestoreDialog } from "./RestoreDialog";
import { ImageSequenceDialog } from "./ImageSequenceDialog";
import { ImageSequenceImportDialog } from "./ImageSequenceImportDialog";
import {
  isImageSequenceImportOffer,
  isImportConflictPlan,
} from "../shared/import-outcome";
import { DEFAULT_IMAGE_SEQUENCE_FPS } from "../shared/image-sequence";
import { NameConflictDialog } from "./NameConflictDialog";
import { ContentDuplicateDialog } from "./ContentDuplicateDialog";
import {
  loadImportConflictPreferences,
  rememberDuplicateDecision,
  rememberNameConflictDecision,
  type RememberedDuplicateDecision,
  type RememberedNameConflictDecision,
} from "./import-conflict-preferences";
import {
  nextImportConflictPhaseAfterName,
  resolveImportConflictPresentation,
  type ImportConflictPhase,
} from "./import-conflict-flow";
import { RenameDialog } from "./RenameDialog";
import {
  CreateDialog,
  type CreateLibraryPhase,
} from "./CreateDialog";
import { CollectionEditorDialog } from "./CollectionEditorDialog";
import { AiSmartCollectionDialog } from "./AiSmartCollectionDialog";
import {
  AiBatchReviewDialog,
  type AiBatchReview,
  type AiBatchReviewItem,
} from "./AiBatchReviewDialog";
import {
  AiConfigDialog,
  type AiConnectionState,
} from "./AiConfigDialog";
import {
  cancellationAffectsAiBatch,
  collectRecentAiFailureCodes,
  computeAiBatchProgressForJobs,
  type AiBatchProgressSnapshot,
} from "./ai-analyze-progress";
import { summarizeAiFailureCodes } from "./ai-job-error-message";
import {
  DEFAULT_AI_ANALYSIS_SETTINGS,
  normalizeAiAnalysisSettings,
  toWireAiAnalysisSettings,
  type AiAnalysisSettingsWire,
} from "../shared/ai-analysis-settings";
import { AppSettingsDialog } from "./AppSettingsDialog";
import { LibrarySettingsDialog } from "./LibrarySettingsDialog";
import { OpenSyncLibraryDialog } from "./OpenSyncLibraryDialog";
import { AppLogDialog } from "./AppLogDialog";
import { LibraryRecoveryDialog } from "./LibraryRecoveryDialog";
import { ScriptSandboxPreviewDialog } from "./ScriptSandboxPreviewDialog";
import {
  shouldApplyLibraryLifecycleEvent,
  shouldUpdateLibrarySummaryEvent,
  shouldDetachLibraryOnOpening,
} from "./library-lifecycle-sync";
import { shouldRefreshContentForLibraryChange } from "./library-change-refresh";
import { AboutDialog } from "./AboutDialog";
import { AppSettingsEntry } from "./AppSettingsEntry";
import type { AppSettingsCategoryId } from "./app-settings-sections";
import {
  loadAiUiPreferences,
  saveAiUiPreferences,
  type AiUiPreferences,
} from "./ai-ui-preferences";
import {
  loadImageSequencePreferences,
  saveImageSequencePreferences,
} from "./image-sequence-preferences";
import { MediaJobsDialog } from "./MediaJobsDialog";
import { PluginJobActivityBanner } from "./PluginJobActivityBanner";
import { PluginManagerDialog } from "./PluginManagerDialog";
import { AiConnectionFailureDialog } from "./AiConnectionFailureDialog";
import { FatalAlertDialog } from "./FatalAlertDialog";
import { useAiConnectionFailure } from "./use-ai-connection-failure";
import {
  hasActivePluginJobs,
  selectPluginJobActivity,
} from "./plugin-job-activity";
import { useScrollbarActivity } from "./use-scrollbar-activity";
import { splitFilenameForDisplay } from "./filename-display";

import {
  ContextMenuProvider,
  useContextMenu,
} from "./context-menu";
import { resolveBrowseContextMenuIntent } from "./browse-selection-menu";
import { buildMultiAssetMenuSkipReport } from "./menu-skip-report";
import { useAssetSelection } from "./useAssetSelection";
import { buildMarqueeLayoutKey } from "./marquee-layout-key";
import {
  MASONRY_DIMENSIONS_CAPTION_BAND_PX,
  readPublishedCanvasAssetLayout,
} from "./canvas-asset-layout";
import { useSelectionKeyboard } from "./use-selection-keyboard";
import { useBrowseCommandKeyboard } from "./use-browse-command-keyboard";
import { resolveBrowsePasteDestination } from "./browse-paste-target";
import { useWorkspaceMouseNavigation } from "./use-workspace-mouse-navigation";
import {
  shouldOpenTrashRestoreDialog,
  silentTrashRestoreRequest,
  type TrashRestoreRequest,
} from "./trash-restore-flow";
import { isBrowseScopeAffectedByFolderTrash } from "./folder-trash-scope";
import {
  useBrowserSessionPersist,
  useBrowserSessionRestore,
  usePendingRestoredAssetFocus,
} from "./use-browser-session-restore";
import { useExtensionActiveContext } from "./use-extension-active-context";
import { useExtensionSaveReveal } from "./use-extension-save-reveal";
import { usePendingAssetReveal } from "./use-pending-asset-reveal";
import {
  cancelPendingAssetReveal,
  currentScopeShowsRevealAssets,
  pendingRevealFromAssets,
  sharedBrowseScopeForAssets,
  type PendingAssetReveal,
} from "./pending-asset-reveal";
import { resolveInspectorTagTarget } from "./inspector-tag-target";
import { useBatchActions } from "./useBatchActions";
import { useShellFileActions } from "./use-shell-file-actions";
import { useInspectorMultiEdit } from "./use-inspector-multi-edit";
import { useInspectorAssetMetadata } from "./use-inspector-asset-metadata";
import { createMetadataReadController, type MetadataSessionOwner } from "./metadata-read-controller";
import { useInspectorFieldHandlers } from "./use-inspector-field-handlers";
import { useAssetDragDropHandlers } from "./use-asset-drag-drop-handlers";
import { useDialogEscapeDismiss } from "./use-dialog-escape-dismiss";
import { isImeKeyboardEvent } from "./ime-safe-dismiss";
import { PluginToolbarButtons } from "./plugin-toolbar-contributions";
import { usePluginShortcutKeyboard } from "./plugin-shortcut-contributions";
import { usePluginInputCaptureFanIn } from "./use-plugin-input-capture-fanin";
import { usePluginInputCaptureModalSeam } from "./use-plugin-input-capture-modal-seam";
import {
  isPluginSidebarViewsEnabled,
  PluginSidebarViewPanel,
  usePluginSidebarViews,
} from "./plugin-sidebar-views";
import { PluginWorkspaceViews } from "./plugin-workspace-views";
import { useExternalImportHandlers } from "./use-external-import-handlers";
import { useFolderDragDropHandlers } from "./use-folder-drag-drop-handlers";
import { WorkspaceNoticeBanner } from "./WorkspaceNoticeBanner";
import { WorkspaceToolsOverflow } from "./WorkspaceToolsOverflow";
import {
  MANAGED_FOLDERS_DRAG_TYPE,
  parseManagedFolderDrag,
  resolveDraggedFolderIds,
  supportsManagedFolderDrag,
} from "./folder-drag-drop";
import { importSummaryMessage } from "./import-summary";
import { automationCommandToast } from "./automation-command-toast";
import type { DialogEscapeSnapshot } from "./dialog-escape-stack";
import { useAssetRename } from "./useAssetRename";
import { AssetInlineRenameField } from "./AssetInlineRenameField";
import { taskHistorySessionStart } from "./task-history-session";
import { useInlineFolderEdit } from "./use-inline-folder-edit";
import { useInlineSmartCollectionEdit } from "./use-inline-smart-collection-edit";
import { usePanelResize } from "./use-panel-resize";
import {
  isLeftPaneNeeded,
  isRightPaneNeeded,
} from "./module-visibility-preferences";
import { useModuleVisibility } from "./use-module-visibility";
import { useLayoutTransition } from "./use-layout-transition";
import { useToastNotifications } from "./useToastNotifications";
import {
  aiConnectionHeartbeatDelay,
  aiAnalyzeConnectionReady,
  aiAnalyzeShowsDisconnectGlyph,
  shouldRunAiConnectionHeartbeat,
} from "./ai-connection-heartbeat";
import {
  MANAGED_ASSETS_DRAG_TYPE,
  parseManagedAssetDrag,
  resolveDragDropMode,
  resolveDraggedAssetIds,
  supportsManagedAssetDrag,
} from "./asset-drag-drop";
import {
  ASSET_DRAG_PREVIEW_HEIGHT,
  ASSET_DRAG_PREVIEW_WIDTH,
  dismissAssetDragPreview,
  setAssetDragPreviewCopyMode,
  showAssetDragPreview,
} from "./asset-drag-preview";
import { DimensionFilterBar } from "./DimensionFilterBar";
import {
  buildActiveFilterChips,
  type ClearableFilterId,
} from "./active-discovery-filters";
import { resolveBrowseEmptyState, resolveImportMenuCopy } from "./browse-empty-state";
import { trashedFromLabel } from "./trashed-from-label";
import {
  buildTrashBreadcrumbHops,
  filterTrashedAssetsAtTombstone,
  filterTrashedFoldersAtTombstone,
} from "./trash-browse";
import { invertSelection } from "./invert-selection";
import { trashedFoldersToBrowseEntries } from "./trashed-folder-entries";
import { computeMasonrySelectionAssetIds } from "./masonry-selection-order";
import { resolveMasonryTabTarget } from "./masonry-focus-order";
import { shuffleBrowseItems } from "./client-shuffle";
import { toMessage, messageForPublicError, LibraryOperationError } from "./error-utils";

import type {
  AiSearchPlan,
  AssetSummary,
  BrowseLayoutEntry,
  AssetMetadataResult,
  CollectionSummary,
  FilterClause,
  LinkedFolderRule,
  LinkedFolderSummary,
  ManagedFolderSummary,
  SearchScope,
  SmartCollectionSummary,
  SortDefinition,
  TagSummary,
  TrashedFolderSummary,
} from "../shared/asset-types";
import {
  hasConfiguredSmartCollectionQuery,
  hasMeaningfulSmartCollectionCondition,
} from "../shared/smart-collection-query";
import { normalizeFormatFilterTokens } from "../shared/text-media";
import type {
  SuperLibraryApi,
  LibraryApiResult,
  ImportValidatedResult,
  MediaJobStatus,
  AiJobStatus,
  PluginJobStatus,
  LinkedFolderRemovalJobStatus,
  LinkedFolderIndexJobStatus,
} from "../shared/library-api";
import type { SuperShellApi } from "../shared/external-url";
import type { SuperWindowStateApi } from "../shared/window-state";
import type { SuperAutomationScriptApi } from '../shared/automation-script-api';
import type { SuperPluginManagerApi } from '../shared/plugin-manager-api';
import type { PluginContributionContext } from "../plugins/plugin-context";
import type { AppLogEntry, ReadAppLogResult } from "../shared/app-log";
import type {
  ImportConflictPlan,
  ImageSequenceImportOffer,
  RendererLibrarySummary,
  ExportProgressEvent,
  ImportProgressEvent,
  SyncProgressEvent,
} from "../shared/protocol/responses";
import { AssetPreviewModal, type AssetPreviewModalHandle } from "./AssetPreviewModal";
import { TextAssetPreviewTile } from "./TextAssetPreviewTile";
import { WindowsWindowControls } from "./WindowsWindowControls";
import { useViewerChromeIdle } from "./use-viewer-chrome-idle";
import { useViewerPreferences } from './viewer-preferences';
import { withLinkedVisibility } from './linked-visibility';
import { FolderCoverDialog } from './FolderCoverDialog';
import { viewerDeleteAction } from './viewer-delete-shortcut';
import { useViewerVolume } from "./use-viewer-volume";
import { useDialogFocusTrap } from "./use-dialog-focus-trap";
import { AssetContextMenu } from "./AssetContextMenu";
import {
  buildPluginBrowseScope,
  buildPluginViewerState,
} from "./plugin-context-state";
import { createPluginMenuContributionContext } from "./plugin-contribution-context";
import { InspectorPanel } from "./InspectorPanel";
import { addSearchHistory, loadSearchHistory } from "./search-history";
import { BatchFoldersDialog } from "./BatchFoldersDialog";
import { WorkspacePreviewContext, type WorkspacePreviewSession } from "./workspace-preview-session";
import { closeWorkspace, MAX_WORKSPACES, nextWorkspaceName, useWorkspaces, useWorkspaceValue } from "./use-workspaces";
import {
  assetCaptionAlignClass,
  CARD_SIZE_MAX,
  CARD_SIZE_MIN,
  loadCanvasPreferences,
  saveCanvasPreferences,
  shouldShowGridDimensions,
  type CanvasPreferences,
} from "./canvas-preferences";
import {
  loadBrowseSortPreferences,
  saveBrowseSortPreferences,
} from "./browse-sort-preferences";
import {
  FOLDER_CARD_ROW_INLINE_PADDING_PX,
  masonryAlignedFolderWidthPx,
} from "./folder-card-width";
import { BrowseLayoutPreview } from "./BrowseLayoutPreview";
import { assetSummaryFromLayoutEntry } from "./browse-window-slots";
import { formatBytes, formatShortDate } from "./format-file-meta";
import type {
  AppUpdateCheckResult,
  AppUpdateProgress,
  SuperAppUpdateApi,
} from "../shared/app-update";
import {
  isLibraryOpenTransferKind,
  libraryTransferHeadlineKey,
  libraryTransferKindFromOperation,
  type LibraryTransferKind,
} from "./library-transfer-progress";
import {
  BROWSE_PAGE_SIZE,
  registerBrowseSearchPage,
  registerBrowseSmartCollectionPage,
  useBrowsePagination,
} from "./use-browse-pagination";
import {
  enumerateDiscreteCardSizes,
  nearestDiscreteCardSize,
  nextDiscreteCardSizeFromWheelDelta,
  stepDiscreteCardSize,
} from "./card-size-stops";
import { assetGridLayoutStyle } from "./asset-grid-layout";
import { JustifiedAssetRows } from "./justified-asset-rows";
import { MasonryColumns } from "./masonry-columns";
import {
  applyAssetThumbnailPatches,
  mergeAssetThumbnailPatch,
  type AssetThumbnailPatch,
} from "./asset-thumbnail-patches";
import {
  captureAnchor,
  pickNearestCard,
  rectLikeFromDomRect,
  type AnchorCard,
  type CanvasAnchor,
} from "./canvas-scroll-anchor";
import {
  captureReflowAnchorFromCards,
  retainReflowAnchor,
  scheduleAnchorRestore,
  type ScrollOffsetSnapshot,
} from "./canvas-reflow-restore";
import {
  captureBrowseViewSnapshot,
  resolveBrowseRestoreScroll,
  type BrowseViewSnapshot,
} from "./view-restore";
import {
  isMacPlatform,
  type CommandPlatform,
} from "./commands/command-types";
import { resolveRendererPlatform } from "./renderer-platform";
import {
  defaultKeyboardCardSize,
  matchGlobalZoomShortcut,
  shouldIgnoreGlobalZoomShortcut,
} from "./global-zoom-shortcuts";

// 2.5.1 阶段 6：后台任务历史以本次应用会话为界（reload 不重置）。
const TASK_HISTORY_SESSION_START = taskHistorySessionStart();

const IS_MAC_PLATFORM = isMacPlatform(navigator.userAgent);
const IS_WINDOWS_PLATFORM =
  resolveRendererPlatform(navigator.userAgent) === "windows";

const SHORTCUT_PLATFORM: CommandPlatform = IS_MAC_PLATFORM ? "mac" : "windows";
const NETWORK_LIBRARY_RELOAD_INTERVAL_MS = 750;
/**
 * A restore after this hidden window makes the Worker replay queued watcher
 * changes, so the UI announces the pending check instead of staying silent.
 */
const DISK_SYNC_RESUME_NOTICE_AFTER_MS = 60_000;
/** Safety net: retire the status line if no completion notice ever arrives.
 *  2.5.4: a large cold scan can legitimately exceed 20s; keep the status line
 *  for 90s so a long-but-healthy reconciliation is not mistaken for a timeout. */
const DISK_SYNC_PROGRESS_TIMEOUT_MS = 90_000;

type RendererWindow = Window & {
  super?: {
    library?: SuperLibraryApi;
    shell?: SuperShellApi;
    windowState?: SuperWindowStateApi;
    appUpdate?: SuperAppUpdateApi;
    automation?: SuperAutomationScriptApi;
    plugins?: SuperPluginManagerApi;
    mcp?: SuperMcpSettingsApi;
    e2e?: {
      getRequestCount: (type: string) => number;
    };
  };
};
type UiState =
  | "booting"
  | "idle"
  | "creating"
  | "opening"
  | "closing"
  | "loading"
  | "importing"
  | "ready";
type QueryNumericRangeState = {
  min: string;
  max: string;
  exclude: boolean;
};
type QueryFilterSnapshot = {
  formatFilter: string;
  excludeFormatFilter: boolean;
  tagFilter: string;
  excludeTagFilter: boolean;
  tagFilterMatch: "any" | "all";
  ratingFilter: string;
  excludeRatingFilter: boolean;
  favoriteFilter: "any" | "yes" | "no";
  sourceUrlFilter: "any" | "yes" | "no";
  availabilityFilter: "any" | "available" | "missing";
  excludeAvailabilityFilter: boolean;
  analysisStatusFilter: "any" | "analyzed" | "unanalyzed";
  generationStatusFilter?: "any" | "marked" | "unmarked";
  widthRange: QueryNumericRangeState;
  heightRange: QueryNumericRangeState;
  aspectRatioRange: QueryNumericRangeState;
  longEdgeRange: QueryNumericRangeState;
  durationRange: QueryNumericRangeState;
};
// REQ-FOLDER-007 removed the "folder" kind: folder create/rename now happens
// inline in the directory tree (use-inline-folder-edit), not in a dialog.
type DialogKind = "library" | "tag" | "collection" | null;
type AssetScope = "all" | "root" | string;
type OrganizationKind = "collection" | "smart";
type OrganizationRenameTarget = {
  kind: OrganizationKind;
  id: string;
  name: string;
};
function renderFilenameHighlights(value: string, searchValue: string, keyPrefix: string): ReactNode {
  const segments = splitSearchHighlights(value, searchValue, "filename");
  // Keep the ordinary, non-search path as a text node. Wrapping every
  // segment in an inline span prevents text-overflow from producing the
  // intended middle ellipsis inside the flex prefix.
  if (segments.length === 1 && !segments[0]!.matched) {
    return segments[0]!.text;
  }
  return segments.map((segment, index) =>
    segment.matched ? (
      <mark className="search-text-highlight" key={`${keyPrefix}-match-${index}`}>
        {segment.text}
      </mark>
    ) : (
      <span key={`${keyPrefix}-text-${index}`}>{segment.text}</span>
    ),
  );
}

function renderMiddleEllipsisFilename(name: string, searchValue: string): ReactNode {
  const parts = splitFilenameForDisplay(name);
  return (
    <>
      <span className="asset-filename-prefix">
        {renderFilenameHighlights(parts.prefix, searchValue, "filename-prefix")}
      </span>
      {parts.tail ? (
        <span className="asset-filename-tail">
          {renderFilenameHighlights(parts.tail, searchValue, "filename-tail")}
        </span>
      ) : null}
      {parts.extension ? (
        <span className="asset-filename-extension">
          {renderFilenameHighlights(parts.extension, searchValue, "filename-extension")}
        </span>
      ) : null}
    </>
  );
}

type SearchDefinition = {
  search?: SearchQuery;
  filters?: FilterClause[];
  sort?: SortDefinition;
};

function ToolButton({
  label,
  icon,
  onClick,
  pressed,
  disabled,
}: {
  label: string;
  icon: IconName;
  onClick?: () => void;
  pressed?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      aria-pressed={pressed}
      className="tool-button"
      disabled={disabled}
      onClick={onClick}
      type="button"
      {...iconActionAttrs(label)}
    >
      <Icon name={icon} />
    </button>
  );
}

function AppInner() {
  const t = useT();
  const { locale } = useLocale();
  const { hideMissingLinked } = useViewerPreferences();
  const rawApi = (window as RendererWindow).super?.library;
  const api = useMemo(() => withLinkedVisibility(rawApi, hideMissingLinked), [rawApi, hideMissingLinked]);
  const shellApi = (window as RendererWindow).super?.shell;

  useEffect(() => {
    document.body.classList.toggle("platform-darwin", IS_MAC_PLATFORM);
  }, []);

  useScrollbarActivity();

  // Keep AI readiness (hasKey) in sync without requiring the settings dialog.
  useEffect(() => {
    if (!api) return;
    void loadAiConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per api identity
  }, [api]);
  // Library / folder / assets (existing)
  const [library, setLibrary] = useState<RendererLibrarySummary | null>(null);
  const [folderCoverTarget, setFolderCoverTarget] = useState<{ libraryId: string; folderId: string; name: string } | null>(null);
  const [batchFolderTarget, setBatchFolderTarget] = useState<{libraryId: string; parent: string | null; linked: boolean} | null>(null);
  if (batchFolderTarget && batchFolderTarget.libraryId !== library?.libraryId) setBatchFolderTarget(null);
  const workspaces = useWorkspaces();
  const setWorkspaceRegistry = workspaces.setRegistry;
  const [recentLibraries, setRecentLibraries] = useState<
    RecentLibraryMenuEntry[]
  >([]);
  const [folders, setFolders] = useState<ManagedFolderSummary[]>([]);
  const [linkedFolders, setLinkedFolders] = useState<LinkedFolderSummary[]>([]);
  const [linkedRulesEditor, setLinkedRulesEditor] = useState<{
    folderId: string;
    name: string;
    rules: LinkedFolderRule[];
  } | null>(null);
  const [convertLinkedDialog, setConvertLinkedDialog] = useState<{
    folderId: string;
    name: string;
    targetFolderId: string;
  }>({ folderId: "", name: "", targetFolderId: "" });
  const [linkedFolderCollectionDialog, setLinkedFolderCollectionDialog] = useState<{
    linkedFolderId: string;
    relativePath: string;
    name: string;
    collectionId: string;
    recursive: boolean;
    submitting: boolean;
  } | null>(null);
  const [assets, setAssets] = useState<AssetSummary[]>([]);
  // Do not treat the initial empty React array as an empty library while the
  // first paged result for the current scope is still on its way from Worker.
  const [contentLoading, setContentLoading] = useState(false);
  const [contentReadFailed, setContentReadFailed] = useState(false);
  const [browseLayout, setBrowseLayout] = useState<BrowseLayoutEntry[]>([]);
  const [layoutThumbnailArtifacts, setLayoutThumbnailArtifacts] = useState<{
    libraryId: string;
    ids: Map<string, string>;
  }>({ libraryId: "", ids: new Map() });
  const [assetScope, setAssetScope] = useWorkspaceValue<AssetScope>(workspaces, "assetScope", "all");
  // The highlighted sidebar folder is normally the browse scope. A deliberate
  // toolbar double-click may instead reset only the create target to root while
  // keeping the current folder's canvas and preview entirely intact.
  const [sidebarFolderScope, setSidebarFolderScope] =
    useWorkspaceValue<AssetScope>(workspaces, "sidebarFolderScope", "all");
  // REQ-FOLDER-001/002/003/010: direct child folder cards shown above assets
  // when the current browse parent is a managed folder or the managed root.
  // Super-d0nv: bump to re-fetch folder browse entries when a cover
  // candidate's thumbnail becomes ready (progressive cover refresh).
  const [folderBrowseRefreshToken, setFolderBrowseRefreshToken] = useState(0);
  const folderCoverCandidateAssetIdsRef = useRef<ReadonlySet<string>>(new Set());
  /** Full trash tombstone list for hierarchy browse (Super-6pcd). */
  const [trashedFolders, setTrashedFolders] = useState<TrashedFolderSummary[]>(
    [],
  );
  const [trashBrowseTombstoneId, setTrashBrowseTombstoneId] = useWorkspaceValue<
    string | null
  >(workspaces, "trashBrowseTombstoneId", null);
  const [masonryGridWidth, setMasonryGridWidth] = useState(0);
  const assetGridRef = useRef<HTMLDivElement | null>(null);
  const [fatalDialogTitle, setFatalDialogTitle] = useState<string | null>(null);
  const [selectedFolderIds, setSelectedFolderIds] = useWorkspaceValue<string[]>(workspaces, "selectedFolderIds", []);
  const managedImportTargetFolderIdRef = useRef<string | undefined>(undefined);
  const [allAssetCount, setAllAssetCount] = useState(0);
  const [rootAssetCount, setRootAssetCount] = useState(0);
  const [selectedAssetId, setSelectedAssetId] = useWorkspaceValue<string | undefined>(workspaces, "selectedAssetId", undefined);
  const [selectedAssetIds, setSelectedAssetIds] = useWorkspaceValue<string[]>(workspaces, "selectedAssetIds", []);
  // Session persistence must wait until the startup restore has applied the
  // saved scope and selection; otherwise the initial empty React state can
  // overwrite the last browsed asset in localStorage.
  const [browserSessionReady, setBrowserSessionReady] = useState(false);
  const [recentLibrariesReady, setRecentLibrariesReady] = useState(false);
  const quickStart = useQuickStart({
    ready: browserSessionReady,
    hasLibrary: library !== null,
    recentReady: recentLibrariesReady,
    hasRecent: recentLibraries.length > 0,
  });
  const [uiState, setUiState] = useState<UiState>("booting");
  const uiStateRef = useRef(uiState);
  /** Which flow owns the disk-sync status line, so a stale timer cannot clear
   *  another flow's progress entry. */
  const diskSyncProgressOwnerRef = useRef<"manual" | "resume" | undefined>(undefined);
  uiStateRef.current = uiState;
  const busy = [
    "booting",
    "creating",
    "opening",
    "closing",
    "loading",
    "importing",
  ].includes(uiState);
  // Toast + fatal alert (REQ-SHELL-010 / Super-99lv): controller owns
  // auto-dismiss, stack ordering, and the toast closing lifecycle.
  const {
    renderedStack: renderedToastStack,
    fatal: fatalAlertMessage,
    setError,
    setWarning,
    setNotice,
    setProgress,
    setFatal,
    dismissToast,
    handleToastTransitionEnd,
  } = useToastNotifications();
  const topVisibleToastId = renderedToastStack.find(
    (entry) => !entry.closing,
  )?.id;
  const dismissFatalAlert = useCallback(() => {
    setFatalDialogTitle(null);
    setFatal(null);
  }, [setFatal]);

  const showBlockingError = useCallback(
    (title: string, message: string) => {
      setFatalDialogTitle(title);
      setFatal(message);
    },
    [setFatal],
  );

  // NAS/SMB 库提示不再用常驻 banner（破坏界面一体性），改为每次打开库时
  // 弹一次普通 warning toast。networkStorage 由打开动作决定，同一库不变，
  // 按库身份（libraryId）去重即可，不必依赖整个 library 对象。
  useEffect(() => {
    if (library?.networkStorage) {
      setWarning(t("shell.networkStorageNotice"));
    }
  }, [library?.networkStorage, library?.libraryId, setWarning, t]);

  // 恢复提示（备份/抢救后）不再用常驻 banner，改为打开库时弹一次确认弹窗；
  // 同一库只弹一次（ref 记录），避免 recovery 对象引用抖动导致重复弹窗。
  const recoveryNotifiedLibraryIdRef = useRef<string | null>(null);
  useEffect(() => {
    const recovery = library?.recovery;
    if (
      recovery &&
      library?.libraryId !== recoveryNotifiedLibraryIdRef.current
    ) {
      recoveryNotifiedLibraryIdRef.current = library.libraryId;
      setLibraryRecoveryDialogOpen(true);
    }
  }, [library?.recovery, library?.libraryId]);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [createLibraryPhase, setCreateLibraryPhase] =
    useState<CreateLibraryPhase>("start");
  const hadLibraryRef = useRef(false);
  const [dialogValue, setDialogValue] = useState(() => t("shell.myLibrary"));
  const [conflicts, setConflicts] = useState<ImportConflictPlan | null>(null);
  const [imageSequenceImportOffer, setImageSequenceImportOffer] =
    useState<ImageSequenceImportOffer | null>(null);
  const [imageSequenceImportIndex, setImageSequenceImportIndex] = useState(0);
  const imageSequenceOfferIdRef = useRef<string | null>(null);
  const [imageSequenceImportError, setImageSequenceImportError] = useState<
    string | null
  >(null);
  const [imageSequenceImportSubmitting, setImageSequenceImportSubmitting] =
    useState(false);

  useEffect(() => {
    const offerId = imageSequenceImportOffer?.offerId ?? null;
    if (offerId !== imageSequenceOfferIdRef.current) {
      imageSequenceOfferIdRef.current = offerId;
      setImageSequenceImportIndex(0);
    }
  }, [imageSequenceImportOffer]);
  const [conflictPhase, setConflictPhase] = useState<ImportConflictPhase | null>(
    null,
  );
  const [duplicateDecision, setDuplicateDecision] =
    useState<RememberedDuplicateDecision>("skip");
  const [nameDecision, setNameDecision] =
    useState<RememberedNameConflictDecision>("keep-both");
  const [rememberNameConflict, setRememberNameConflict] = useState(false);
  const [rememberDuplicate, setRememberDuplicate] = useState(false);
  const importConfirmationInFlight = useRef(false);
  const [importConfirmationSubmitting, setImportConfirmationSubmitting] = useState(false);
  const resolveImportConflictsRef = useRef<
    (
      plan: ImportConflictPlan,
      name: RememberedNameConflictDecision,
      duplicate: RememberedDuplicateDecision,
    ) => Promise<void>
  >(async () => {});
  const presentImportConflicts = useCallback((plan: ImportConflictPlan) => {
    const prefs = loadImportConflictPreferences();
    const presentation = resolveImportConflictPresentation(plan, prefs);
    setConflicts(plan);
    setNameDecision(presentation.nameDecision);
    setDuplicateDecision(presentation.duplicateDecision);
    setRememberNameConflict(false);
    setRememberDuplicate(false);
    setConflictPhase(presentation.phase);
    if (presentation.phase === null) {
      void resolveImportConflictsRef.current(
        plan,
        presentation.nameDecision,
        presentation.duplicateDecision,
      );
    }
  }, []);
  const clearImportConflictsUi = useCallback(() => {
    setConflicts(null);
    setConflictPhase(null);
  }, []);
  const [leftOpen, setLeftOpen] = useState(() => window.innerWidth > 800);
  const [rightOpen, setRightOpen] = useState(() => window.innerWidth > 1020);
  // 2.5.1 阶段 2：目录树 / 合集 / 检查器三项应用全局显隐偏好。
  // 阶段 5 的「窗口与模块」页签通过 setModuleVisible/toggleModule 提供开关。
  const workspaceRef = useRef<HTMLElement | null>(null);
  const layoutTransition = useLayoutTransition(workspaceRef);
  const {
    visibility: moduleVisibility,
    setModuleVisible,
  } = useModuleVisibility({
    onPersistError: () => setError(t("shell.moduleVisibilitySaveFailed")),
  });
  const leftPaneNeeded = isLeftPaneNeeded(moduleVisibility);
  const rightPaneNeeded = isRightPaneNeeded(moduleVisibility);
  // 侧栏内容全部依赖活动资源库：无库时只有品牌页 / 资源库索引。
  const hasLibrary = Boolean(library);
  const leftPaneVisible = leftOpen && leftPaneNeeded && hasLibrary;
  const rightPaneVisible = rightOpen && rightPaneNeeded && hasLibrary;
  // 2.5.1 阶段 4：资源库索引页与品牌空页。
  const [libraryIndexOpen, setLibraryIndexOpen] = useState(false);
  const [removeLibraryConfirmOpen, setRemoveLibraryConfirmOpen] = useState(false);
  // 2.5.3：索引打开会自动退出当前库；记住刚刚退出的库用于「当前」箭头与保护。
  const [indexActiveLibraryPath, setIndexActiveLibraryPath] = useState<string | null>(null);
  const [indexActiveLibraryName, setIndexActiveLibraryName] = useState<string | null>(null);
  // 打开动作是异步的：只有索引仍停留在发起动作的那一次会话时，成功后才关闭。
  const libraryIndexSessionRef = useRef(0);
  const [indexLibraries, setIndexLibraries] = useState<RecentLibraryMenuEntry[]>([]);
  const [remoteSyncStatus, setRemoteSyncStatus] = useState<RemoteSyncStatus>({
    state: "idle",
  });
  const libraryIndexPrefs = useLibraryIndexPreferences({
    onPersistError: () => setError(t("libraryIndex.persistFailed")),
  });
  // 2.5.1 阶段 5：Windows 上侧边栏折叠状态与页签（手动折叠、跨重启保存）。
  const [ribbonPrefs, setRibbonPrefs] = useState<RibbonPreferences>(() =>
    loadRibbonPreferences(),
  );
  const updateRibbonPrefs = useCallback(
    (next: RibbonPreferences) => {
      setRibbonPrefs(next);
      if (!saveRibbonPreferences(next)) setError(t("ribbon.persistFailed"));
    },
    [setError, t],
  );
  // 目录排序状态提升到 App，供 Ribbon「目录排序」与侧栏下拉共用。
  const [sidebarSortOrder, setSidebarSortOrder] = useState<SidebarSort>(() => {
    try {
      const stored = localStorage.getItem("super.sidebar-sort.v1");
      return stored === "name-asc" || stored === "name-desc" ? stored : "manual";
    } catch {
      return "manual";
    }
  });
  const updateSidebarSortOrder = useCallback((sort: SidebarSort) => {
    setSidebarSortOrder(sort);
    try {
      localStorage.setItem("super.sidebar-sort.v1", sort);
    } catch {
      // Session still works when storage is unavailable.
    }
  }, []);
  const sidebarSearchInputRef = useRef<HTMLInputElement | null>(null);
  // 2.5.1 阶段 5：侧栏回收站行移除后，Ribbon「回收站」继续作为拖放目标。
  const [trashDropActive, setTrashDropActive] = useState(false);
  const ribbonSyncState: RibbonSyncState = remoteSyncStatus.state;
  const ribbonSyncLabel =
    remoteSyncStatus.state === "online"
      ? remoteSyncStatus.serverLabel
      : remoteSyncStatus.state === "offline"
        ? (remoteSyncStatus.message ?? t("libraryIndex.syncOffline"))
        : remoteSyncStatus.state === "unconfigured"
          ? t("libraryIndex.syncUnconfigured")
          : remoteSyncStatus.state === "checking"
            ? t("libraryIndex.syncChecking")
            : t("libraryIndex.syncIdle");
  const panelResizeReleaseRef = useRef<() => void>(() => undefined);
  // REQ-SHELL-007 / REQ-SHELL-011: draggable nav/inspector pane widths + auto-hide.
  const {
    navPanelWidth,
    inspectorPanelWidth,
    resizing: panelResizing,
    shellStyle: panelResizeShellStyle,
    beginResize: beginPanelResize,
    beginEdgeRestore: beginPanelEdgeRestore,
    resetPanel: resetPanelWidth,
  } = usePanelResize({
    onAutoHide: (panel) => {
      if (panel === "nav") setLeftOpen(false);
      else setRightOpen(false);
    },
    onEdgeRestore: (panel) => {
      if (panel === "nav") setLeftOpen(true);
      else setRightOpen(true);
    },
    onResizeEnd: () => panelResizeReleaseRef.current(),
  });
  const [workspaceNavHistory] = useWorkspaceValue(workspaces, "history", () => createWorkspaceNavHistory());
  const navHistoryRef = useRef(workspaceNavHistory);
  navHistoryRef.current = workspaceNavHistory;
  const suppressNavHistoryRef = useRef(false);
  const [navHistoryUi, setNavHistoryUi] = useWorkspaceValue(workspaces, "navHistoryUi", {
    canBack: false,
    canForward: false,
  });

  // Tags
  const [tags, setTags] = useState<TagSummary[]>([]);
  const [activeTagId, setActiveTagId] = useWorkspaceValue<string | null>(workspaces, "activeTagId", null);

  // Collections
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [activeCollectionId, setActiveCollectionId] = useWorkspaceValue<string | null>(workspaces, "activeCollectionId",
    null,
  );
  const [collectionRecursive, setCollectionRecursive] = useWorkspaceValue(workspaces, "collectionRecursive", true);
  const collectionRecursiveRef = useRef(collectionRecursive);
  /** Virtual linked directory currently opened inside a collection (read-only grouping). */
  const [collectionSourceFolderId, setCollectionSourceFolderId] = useWorkspaceValue<string | null>(workspaces, "collectionSourceFolderId", null);
  // REQ-FOLDER-009: folder browse/search recurse only when explicitly enabled.
  const [folderRecursive, setFolderRecursive] = useWorkspaceValue(workspaces, "folderRecursive", false);
  const folderRecursiveRef = useRef(folderRecursive);
  const [folderRecursivePrefs, setFolderRecursivePrefs] = useState(() =>
    loadFolderRecursivePreferences(),
  );
  // Legacy builds silently wrote `true` for linked roots. Keep only an
  // explicit toggle made in this application session authoritative for a
  // root, so opening an old saved browser session cannot flatten its tree.
  const explicitLinkedRootRecursionRef = useRef(new Set<string>());
  const [collectionEditor, setCollectionEditor] = useState<{
    collectionId: string;
    description: string;
    coverAssetId: string;
  } | null>(null);
  const [draggedCollectionId, setDraggedCollectionId] = useState<string | null>(
    null,
  );
  const [draggedMemberId, setDraggedMemberId] = useState<string | null>(null);

  // Smart collections
  const [smartCollections, setSmartCollections] = useState<
    SmartCollectionSummary[]
  >([]);
  const [activeSmartCollectionId, setActiveSmartCollectionId] = useWorkspaceValue<
    string | null
  >(workspaces, "activeSmartCollectionId", null);
  const [aiSmartSearchOpen, setAiSmartSearchOpen] = useState(false);
  const [aiSmartSearchPlanning, setAiSmartSearchPlanning] = useState(false);
  const [aiSmartSearchPlan, setAiSmartSearchPlan] = useState<AiSearchPlan | null>(null);
  const [aiSmartTemporaryCollection, setAiSmartTemporaryCollection] =
    useState<SmartCollectionSummary | null>(null);
  const [searchValue, setSearchValue] = useWorkspaceValue(workspaces, "searchValue", "");
  const [generationStatusFilter, setGenerationStatusFilter] = useWorkspaceValue<"any" | "marked" | "unmarked">(workspaces,"generationStatusFilter","any");
  const searchHistoryGeneration = useRef(0);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  useEffect(() => {
    searchHistoryGeneration.current++;
    queueMicrotask(() => { try { setSearchHistory(library ? loadSearchHistory(localStorage, library.libraryId) : []); } catch { setSearchHistory([]); } });
  }, [library]);
  useEffect(() => {
    if (!library || !searchValue.trim()) return;
    const generation = searchHistoryGeneration.current;
    const timer = setTimeout(() => {
      if (generation !== searchHistoryGeneration.current) return;
      setSearchHistory(current => {
        const next = addSearchHistory(current, searchValue);
        try { localStorage.setItem("super.search-history.v1." + library.libraryId, JSON.stringify(next)); } catch { /* quota/private browsing */ }
        return next;
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [library, searchValue]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [formatFilter, setFormatFilter] = useWorkspaceValue(workspaces, "formatFilter", "");
  const [excludeFormatFilter, setExcludeFormatFilter] = useWorkspaceValue(workspaces, "excludeFormatFilter", false);
  const [colorFilter, setColorFilter] = useWorkspaceValue(workspaces, "colorFilter", "");
  const [excludeColorFilter, setExcludeColorFilter] = useWorkspaceValue(workspaces, "excludeColorFilter", false);
  const [tagFilter, setTagFilter] = useWorkspaceValue(workspaces, "tagFilter", "");
  const [excludeTagFilter, setExcludeTagFilter] = useWorkspaceValue(workspaces, "excludeTagFilter", false);
  // Super-eaxs: tag-management AND search ("包含 N 个标签") splits the tag
  // names into separate clauses (clauses are ANDed; values within one clause
  // are ORed). Any explicit filter-bar edit resets this to "any".
  const [tagFilterMatch, setTagFilterMatch] = useWorkspaceValue<"any" | "all">(workspaces, "tagFilterMatch", "any");
  const [ratingFilter, setRatingFilter] = useWorkspaceValue(workspaces, "ratingFilter", "");
  const [excludeRatingFilter, setExcludeRatingFilter] = useWorkspaceValue(workspaces, "excludeRatingFilter", false);
  const [favoriteFilter, setFavoriteFilter] = useWorkspaceValue<"any" | "yes" | "no">(workspaces, "favoriteFilter",
    "any",
  );
  const [sourceUrlFilter, setSourceUrlFilter] = useWorkspaceValue<"any" | "yes" | "no">(workspaces, "sourceUrlFilter",
    "any",
  );
  const [availabilityFilter, setAvailabilityFilter] = useWorkspaceValue<
    "any" | "available" | "missing"
  >(workspaces, "availabilityFilter", "any");
  const [excludeAvailabilityFilter, setExcludeAvailabilityFilter] =
    useWorkspaceValue(workspaces, "excludeAvailabilityFilter", false);
  const [analysisStatusFilter, setAnalysisStatusFilter] = useWorkspaceValue<
    "any" | "analyzed" | "unanalyzed"
  >(workspaces, "analysisStatusFilter", "any");
  const [widthRange, setWidthRange] = useWorkspaceValue(workspaces, "widthRange", {
    min: "",
    max: "",
    exclude: false,
  });
  const [heightRange, setHeightRange] = useWorkspaceValue(workspaces, "heightRange", {
    min: "",
    max: "",
    exclude: false,
  });
  const [aspectRatioRange, setAspectRatioRange] = useWorkspaceValue(workspaces, "aspectRatioRange", {
    min: "",
    max: "",
    exclude: false,
  });
  /** Shape/aspect preset OR ranges (Super-gp4). */
  const [aspectRatioRanges, setAspectRatioRanges] = useWorkspaceValue<
    Array<{ min: string; max: string }>
  >(workspaces, "aspectRatioRanges", []);
  // REQ-FILTER-010: resolution buckets filter on the longer edge (long_edge).
  const [longEdgeRange, setLongEdgeRange] = useWorkspaceValue(workspaces, "longEdgeRange", {
    min: "",
    max: "",
    exclude: false,
  });
  const [durationRange, setDurationRange] = useWorkspaceValue(workspaces, "durationRange", {
    min: "",
    max: "",
    exclude: false,
  });
  const [sortField, setSortField] = useWorkspaceValue<SortDefinition["field"]>(workspaces, "sortField",
    () => loadBrowseSortPreferences().field,
  );
  const [sortOrder, setSortOrder] = useWorkspaceValue<SortDefinition["order"]>(workspaces, "sortOrder",
    () => loadBrowseSortPreferences().order,
  );
  /** Super-hm28: null = normal sort; otherwise client shuffle seed. */
  const [shuffleSeed, setShuffleSeed] = useWorkspaceValue<number | null>(workspaces, "shuffleSeed", null);
  const [, setSearchOffset] = useState(0);
  const [searchTotal, setSearchTotal] = useState<number | null>(null);
  const [searchSnippets, setSearchSnippets] = useState<Map<string, string>>(
    new Map(),
  );
  const { open: openContextMenu, close: closeContextMenu } =
    useContextMenu();
  const hadDiscoveryInput = useRef(false);
  // Auto-search requests can resolve out of order while the user is still
  // typing. Only the newest first-page request may replace the canvas.
  const searchRequestGenerationRef = useRef(0);
  // Browse loads can overlap a destructive folder mutation. An older request
  // may then reject with FOLDER_NOT_FOUND after the UI has already navigated
  // away from that scope. Ignore every result (including errors) from a load
  // generation that is no longer current so stale reads cannot cover the
  // undoable mutation receipt with a misleading error toast.
  const contentLoadGenerationRef = useRef(0);
  // Library organization/counts outlive a foreground search or sort change.
  // Separate epochs let count-only navigation preserve a pending sidebar load.
  const sidebarLoadGenerationRef = useRef(0);
  const libraryCountLoadGenerationRef = useRef(0);
  const reloadCurrentContentRef = useRef<(options?: { awaitHydration?: boolean }) => Promise<void>>(
    async () => undefined,
  );
  const backgroundContentRefreshRef = useRef<{
    owner: MetadataSessionOwner;
    request: (assetIds?: readonly string[], options?: { reportError?: boolean }) => Promise<void> | undefined;
  } | null>(null);
  const loadAiContentForAssetRef = useRef<(assetId: string) => Promise<void>>(
    async () => undefined,
  );
  const refreshAfterAiRef = useRef<(assetId: string) => Promise<void>>(
    async () => undefined,
  );

  // Metadata editor
  const [assetMetadata, setAssetMetadata] =
    useState<AssetMetadataResult | null>(null);
  const [versionConflict, setVersionConflict] = useState(false);
  const selectedAssetIdRef = useRef(selectedAssetId);
  useEffect(() => {
    selectedAssetIdRef.current = selectedAssetId;
  }, [selectedAssetId]);
  const [metadataController] = useState(() => createMetadataReadController(async (input) => {
    const libraryApi = (window as RendererWindow).super?.library;
    if (!libraryApi) throw new Error("Library bridge unavailable");
    return libraryApi.getAssetMetadata(input);
  }));
  const [metadataSession, setMetadataSession] = useState<MetadataSessionOwner | null>(null);
  const metadataSessionRef = useRef<MetadataSessionOwner | null>(null);
  // Pending edit values
  const [editDescription, setEditDescription] = useState("");
  const [editRating, setEditRating] = useState(0);
  const [editFavorite, setEditFavorite] = useState(false);
  const [editSourceUrl, setEditSourceUrl] = useState("");
  const [editAuthor, setEditAuthor] = useState("");
  // REQ-SELECT-004: UE-style multi-select Inspector model (null when <2 selected).
  const selectedAssetIdsRef = useRef(selectedAssetIds);
  useEffect(() => {
    selectedAssetIdsRef.current = selectedAssetIds;
  }, [selectedAssetIds]);

  // Inline collection editors
  const [showCollectionInput, setShowCollectionInput] = useState(false);
  const [collectionInputValue, setCollectionInputValue] = useState("");
  const [newCollectionParentId, setNewCollectionParentId] = useState<
    string | null
  >(null);
  const [inlineCollectionRename, setInlineCollectionRename] = useState<{
    collectionId: string;
    value: string;
  } | null>(null);
  const [renameTarget, setRenameTarget] =
    useState<OrganizationRenameTarget | null>(null);

  // Trash / Delete / Relink state
  const [showTrash, setShowTrash] = useWorkspaceValue(workspaces, "showTrash", false);
  useEffect(() => {
    if (!showTrash) {
      queueMicrotask(() => setTrashBrowseTombstoneId(null));
    }
  }, [showTrash, setTrashBrowseTombstoneId]);
  const [showTagManagement, setShowTagManagement] = useWorkspaceValue(workspaces, "showTagManagement", false);
  const [activePluginSidebarViewId, setActivePluginSidebarViewId] = useWorkspaceValue<string | null>(workspaces, "activePluginSidebarViewId", null);
  const [trashedAssets, setTrashedAssets] = useState<AssetSummary[]>([]);
  const [trashedAssetCount, setTrashedAssetCount] = useState(0);

  // Super-ws4k: paginated browse/search loading. First pages render
  // immediately; a scroll sentinel appends the next page; select-all/invert
  // resolve the full scope id set on demand (idsOnly).
  const onBrowseLoadMoreFailed = useCallback(
    () => setError(t("toast.loadMoreFailed")),
    [setError, t],
  );
  const browsePagination = useBrowsePagination({
    api: api ?? null,
    setAssets,
    setTrashedAssets,
    setBrowseLayout,
    setSearchTotal,
    setSearchOffset,
    setSearchSnippets,
    onLoadMoreFailed: onBrowseLoadMoreFailed,
  });
  // All controller members are stable useCallback identities; destructure so
  // downstream useCallback deps do not churn every render.
  const {
    beginPage: beginBrowsePage,
    ensureVisibleRange: ensureBrowseVisibleRange,
    fetchScopeAssetIds: fetchBrowseScopeAssetIds,
    removeLocally: removeLocallyFromBrowse,
    reset: resetBrowsePagination,
  } = browsePagination;

  const {
    multiEdit,
    metadataReadState: multiMetadataReadState,
    retryMetadata: retryMultiMetadata,
    rebuildAndApplyMultiEdit,
    saveMetadataForSelection,
    batchSetRatingForSelection,
  } = useInspectorMultiEdit({
    api: api ?? null,
    library,
    selectedAssetIds,
    selectedAssetIdRef,
    metadataController,
    metadataSession,
    setEditDescription,
    setEditRating,
    setEditFavorite,
    setEditSourceUrl,
    setEditAuthor,
    setAssetMetadata,
    setAssets,
    setTrashedAssets,
    setNotice,
    setError,
  });
  // Super-c9r3: bridge the multi-edit rebuilder into the ai.content.cleared
  // event effect (whose deps intentionally exclude it) via a ref, matching the
  // reloadCurrentContentRef / refreshAfterAiRef pattern.
  const rebuildAndApplyMultiEditRef = useRef<(ids: string[]) => void>(
    () => undefined,
  );

  const [restoreDialog, setRestoreDialog] = useState<{
    assetIds: string[];
    target: "original" | "root" | string;
    conflictStrategy: "keep-both" | "replace" | "skip";
  } | null>(null);
  const [moveDialog, setMoveDialog] = useState<{
    assetIds: string[];
    folderIds: string[];
    targetFolderId: string | null;
    conflictStrategy: "keep-both" | "replace" | "skip";
  } | null>(null);
  const [operationHistory, setOperationHistory] = useState<HistoryStatus | null>(null);
  const [editableTextFocused, setEditableTextFocused] = useState(false);
  useEffect(() => {
    const update = (target: EventTarget | null) => {
      setEditableTextFocused(isEditableTextTarget(target));
    };
    const onFocusIn = (event: FocusEvent) => update(event.target);
    update(document.activeElement);
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);
  const historyRefreshRef = useRef<ReturnType<typeof createCoalescedRefresh> | null>(null);
  const refreshOperationHistory = useCallback(async () => {
    await historyRefreshRef.current?.refresh();
  }, []);
  const historyLibraryId = library?.libraryId;
  useEffect(() => {
    let disposed = false;
    const controller = createCoalescedRefresh(async () => {
      if (!api || !historyLibraryId) return;
      try {
        const result = await api.getOperationHistoryStatus({ libraryId: historyLibraryId });
        if (!disposed && result.ok) setOperationHistory(result.value);
      } catch {
        // A failed background read must not create a retry/error notification storm.
      }
    });
    historyRefreshRef.current = controller;
    const refreshTimer = window.setTimeout(() => {
      setOperationHistory(null);
      void controller.refresh();
    }, 0);
    return () => {
      disposed = true;
      controller.dispose();
      if (historyRefreshRef.current === controller) historyRefreshRef.current = null;
      window.clearTimeout(refreshTimer);
    };
  }, [api, historyLibraryId]);
  const [imageSequenceDialog, setImageSequenceDialog] = useState<{
    assetIds: string[];
    mode: "create" | "update";
    sequenceId?: string;
    frameCount?: number;
    fps: number;
    submitting: boolean;
    error: string | null;
  } | null>(null);
  const [batchRelinkPreview, setBatchRelinkPreview] =
    useState<BatchRelinkPreviewSession | null>(null);
  const [batchRelinkKeepMetadata, setBatchRelinkKeepMetadata] = useState(true);

  // Export / Import state
  const [exportProgress, setExportProgress] =
    useState<ExportProgressEvent | null>(null);
  const [importProgress, setImportProgress] =
    useState<ImportProgressEvent | null>(null);
  const importProgressRef = useRef(importProgress);
  importProgressRef.current = importProgress;
  const [libraryTransferKind, setLibraryTransferKind] = useState<LibraryTransferKind>("import");
  const [libraryTransferName, setLibraryTransferName] = useState("");

  // REQ-PREF-001: browse-area general settings panel (theme/language/canvas).
  const [appSettingsOpen, setAppSettingsOpen] = useState(false);
  const [appSettingsCategory, setAppSettingsCategory] =
    useState<AppSettingsCategoryId>("general");
  const [pluginContributionEpoch, setPluginContributionEpoch] = useState(0);
  const pluginContributionRefreshKey = `${appSettingsOpen ? "settings" : "browse"}:${pluginContributionEpoch}`;
  const pluginSidebarRefreshKey = pluginContributionRefreshKey;
  useEffect(() => {
    const api = (window as RendererWindow).super?.plugins;
    if (api?.onContributionsChanged === undefined) return;
    return api.onContributionsChanged(() => {
      setPluginContributionEpoch((current) => current + 1);
    });
  }, []);
  const pluginSidebarViews = usePluginSidebarViews(
    (window as RendererWindow).super?.plugins,
    library?.libraryId,
    isPluginSidebarViewsEnabled(library?.libraryId),
    pluginSidebarRefreshKey,
  );
  const activePluginSidebarView = useMemo(
    () => pluginSidebarViews.find((view) => view.id === activePluginSidebarViewId),
    [activePluginSidebarViewId, pluginSidebarViews],
  );
  const showPluginSidebarView = activePluginSidebarView !== undefined;
  const [appLogOpen, setAppLogOpen] = useState(false);
  const [libraryRecoveryDialogOpen, setLibraryRecoveryDialogOpen] =
    useState(false);
  const [scriptSandboxPreviewOpen, setScriptSandboxPreviewOpen] = useState(false);
  // 2.5.1 阶段 3：拓展管理从设置分类迁出为独立窗口；阶段 5 的「常用 > 拓展」
  // 直接打开它。
  const [pluginManagerOpen, setPluginManagerOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [appUpdateResult, setAppUpdateResult] = useState<AppUpdateCheckResult | null>(null);
  const [appUpdateProgress, setAppUpdateProgress] = useState<AppUpdateProgress | null>(null);
  const [appUpdateChecking, setAppUpdateChecking] = useState(false);
  const [appUpdateDownloading, setAppUpdateDownloading] = useState(false);
  const [availableAppUpdate, setAvailableAppUpdate] = useState<Extract<AppUpdateCheckResult, { ok: true; status: 'available' }> | null>(null);
  const [preparedAppUpdate, setPreparedAppUpdate] = useState<{ version: string; releaseNotes: string } | null>(null);
  const [completedAppUpdate, setCompletedAppUpdate] = useState<{ version: string; releaseNotes: string } | null>(null);
  const [appUpdateRestarting, setAppUpdateRestarting] = useState(false);
  const appUpdatePercent = appUpdateProgress?.totalBytes && appUpdateProgress.totalBytes > 0
    ? Math.max(0, Math.min(100, Math.round(appUpdateProgress.downloadedBytes / appUpdateProgress.totalBytes * 100)))
    : undefined;
  // Retained solely for the shared Escape-stack contract. The proprietary
  // Super UI no longer mounts an open-source licenses dialog.
  const [openSourceLicensesOpen, setOpenSourceLicensesOpen] = useState(false);
  const [librarySettingsOpen, setLibrarySettingsOpen] = useState(false);
  const [openSyncLibraryOpen, setOpenSyncLibraryOpen] = useState(false);
  const [gitignoreContent, setGitignoreContent] = useState("");
  /** 同步传输进度（手动/自动），供资源库设置同步页显示进度条与速度。 */
  const [syncProgress, setSyncProgress] = useState<SyncProgressEvent | null>(null);
  /** 当前库的同步绑定状态（库切换器 link/link-off 图标）。 */
  const [syncBindingStatus, setSyncBindingStatus] = useState<"none" | "disabled" | "enabled">("none");
  /** 本次同步是否已弹过「正在同步」toast（有实际传输才提示）。 */
  const syncRunNotifiedRef = useRef(false);
  const [showIgnoredItems, setShowIgnoredItems] = useState(false);
  const [appLogEntries, setAppLogEntries] = useState<AppLogEntry[]>([]);
  const [appLogLoading, setAppLogLoading] = useState(false);
  const [appLogAutomationCorrelationId, setAppLogAutomationCorrelationId] = useState("");
  const [appLogErrorCode, setAppLogErrorCode] = useState<
    Extract<ReadAppLogResult, { ok: false }>["code"] | null
  >(null);

  const appUpdateApi = (window as RendererWindow).super?.appUpdate;

  useEffect(() => {
    if (appUpdateApi === undefined) return;
    return appUpdateApi.onDownloadProgress((progress) => setAppUpdateProgress(progress));
  }, [appUpdateApi]);

  useEffect(() => {
    if (appUpdateApi === undefined) return;
    return appUpdateApi.onUpdateAvailable((update) => {
      setAppUpdateResult(update);
      setAvailableAppUpdate(update);
    });
  }, [appUpdateApi]);

  useEffect(() => {
    if (appUpdateApi === undefined) return;
    return appUpdateApi.onPreparedUpdate(({ version, releaseNotes }) => {
      setAppUpdateProgress(null);
      setAppUpdateDownloading(false);
      setAvailableAppUpdate(null);
      setPreparedAppUpdate({ version, releaseNotes });
    });
  }, [appUpdateApi]);

  useEffect(() => {
    if (appUpdateApi === undefined) return;
    void appUpdateApi.consumeCompletedUpdate().then((update) => {
      if (update !== null) setCompletedAppUpdate(update);
    });
  }, [appUpdateApi]);

  const checkForAppUpdates = useCallback(async () => {
    if (appUpdateApi === undefined || appUpdateChecking || appUpdateDownloading) return;
    setAppUpdateChecking(true);
    setAppUpdateProgress(null);
    try {
      const result = await appUpdateApi.checkForUpdates();
      setAppUpdateResult(result);
      setAvailableAppUpdate(result.ok && result.status === 'available' ? result : null);
    } finally {
      setAppUpdateChecking(false);
    }
  }, [appUpdateApi, appUpdateChecking, appUpdateDownloading]);

  const downloadAppUpdate = useCallback(async () => {
    if (appUpdateApi === undefined || appUpdateDownloading) return;
    setAppUpdateDownloading(true);
    setAppUpdateProgress(null);
    // The About window can retain a previous failed check while an automatic
    // check has already made an update available. Do not let that stale result
    // describe an active download as a failed update check.
    if (availableAppUpdate !== null) setAppUpdateResult(availableAppUpdate);
    try {
      const result = await appUpdateApi.downloadUpdate();
      if (!result.ok) setAppUpdateResult(result);
    } finally {
      setAppUpdateDownloading(false);
    }
  }, [appUpdateApi, appUpdateDownloading, availableAppUpdate]);

  const cancelAppUpdateDownload = useCallback(() => {
    appUpdateApi?.cancelDownload();
  }, [appUpdateApi]);

  const completePreparedAppUpdate = useCallback(async () => {
    if (appUpdateApi === undefined || appUpdateRestarting) return;
    setAppUpdateRestarting(true);
    const result = await appUpdateApi.installPreparedUpdate();
    if (!result.ok) {
      setAppUpdateResult(result);
      setAppUpdateRestarting(false);
    }
  }, [appUpdateApi, appUpdateRestarting]);

  const openAbout = useCallback(() => {
    setAboutOpen(true);
    void checkForAppUpdates();
  }, [checkForAppUpdates]);

  async function refreshAppLog(automationCorrelationId = appLogAutomationCorrelationId): Promise<void> {
    const bridge = (window as RendererWindow).super?.shell;
    if (!bridge?.readAppLog) {
      setAppLogEntries([]);
      setAppLogErrorCode("read_failure");
      return;
    }
    setAppLogLoading(true);
    try {
      const correlationId = automationCorrelationId.trim();
      const result = await bridge.readAppLog(correlationId === "" ? undefined : correlationId);
      if (result.ok) {
        setAppLogEntries(result.entries);
        setAppLogErrorCode(null);
      } else {
        setAppLogEntries([]);
        setAppLogErrorCode(result.code);
      }
    } finally {
      setAppLogLoading(false);
    }
  }

  function openAppLog(automationCorrelationId = ""): void {
    setAppSettingsOpen(false);
    setMediaJobsOpen(false);
    setAppLogAutomationCorrelationId(automationCorrelationId);
    setAppLogOpen(true);
    void refreshAppLog(automationCorrelationId);
  }

  // AI analysis state
  const [aiApiFormat, setAiApiFormat] = useState<AiApiFormat>("dashscope_native");
  const [aiModel, setAiModel] = useState("qwen3-vl-plus");
  const [aiBaseUrl, setAiBaseUrl] = useState("");
  const [aiApiKey, setAiApiKey] = useState("");
  const [aiHasKey, setAiHasKey] = useState(false);
  const [aiDescriptionEnabled, setAiDescriptionEnabled] = useState(true);
  const [aiTagsEnabled, setAiTagsEnabled] = useState(true);
  const [aiRatingEnabled, setAiRatingEnabled] = useState(true);
  const [aiForceExistingTags, setAiForceExistingTags] = useState(false);
  const [aiAnalysisSettings, setAiAnalysisSettings] =
    useState<AiAnalysisSettingsWire>(() =>
      toWireAiAnalysisSettings(DEFAULT_AI_ANALYSIS_SETTINGS),
    );
  const [aiLanguages, setAiLanguages] = useState<
    Array<"zh-CN" | "en" | "ja" | "ko">
  >(["zh-CN"]);
  const [aiConcurrencyLimit, setAiConcurrencyLimit] = useState(16);
  const [aiMaxAnalysisImageEdgePx, setAiMaxAnalysisImageEdgePx] = useState(2048);
  const [aiAutoAnalyzeEnabled, setAiAutoAnalyzeEnabled] = useState(false);
  const [aiDisclaimerAccepted, setAiDisclaimerAccepted] = useState(false);
  const [aiConnectionState, setAiConnectionState] =
    useState<AiConnectionState>("idle");
  const [aiConnectionReason, setAiConnectionReason] = useState<
    string | undefined
  >(undefined);
  const [aiSaveVerifying, setAiSaveVerifying] = useState(false);
  const aiAutoConnectAttemptedRef = useRef(false);
  /** Fingerprint of credentials last proven by a successful probe. */
  const aiVerifiedFingerprintRef = useRef<string | null>(null);
  const aiHeartbeatFailureCountRef = useRef(0);
  const aiConfigPersistDraftRef = useRef({
    apiFormat: "dashscope_native" as AiApiFormat,
    model: "qwen3-vl-plus",
    baseUrl: "",
    apiKey: "",
    hasKey: false,
    descriptionEnabled: true,
    tagsEnabled: true,
    ratingEnabled: true,
    forceExistingTags: false,
    analysisSettings: toWireAiAnalysisSettings(DEFAULT_AI_ANALYSIS_SETTINGS),
    languages: ["zh-CN"] as Array<"zh-CN" | "en" | "ja" | "ko">,
    concurrencyLimit: 16,
    maxAnalysisImageEdgePx: 2048,
    autoAnalyzeEnabled: false,
    disclaimerAccepted: false,
  });

  useEffect(() => {
    aiConfigPersistDraftRef.current = {
      apiFormat: aiApiFormat,
      model: aiModel,
      baseUrl: aiBaseUrl,
      apiKey: aiApiKey,
      hasKey: aiHasKey,
      descriptionEnabled: aiDescriptionEnabled,
      tagsEnabled: aiTagsEnabled,
      ratingEnabled: aiRatingEnabled,
      forceExistingTags: aiForceExistingTags,
      analysisSettings: aiAnalysisSettings,
      languages: aiLanguages,
      concurrencyLimit: aiConcurrencyLimit,
      maxAnalysisImageEdgePx: aiMaxAnalysisImageEdgePx,
      autoAnalyzeEnabled: aiAutoAnalyzeEnabled,
      disclaimerAccepted: aiDisclaimerAccepted,
    };
  }, [
    aiAnalysisSettings,
    aiApiFormat,
    aiApiKey,
    aiAutoAnalyzeEnabled,
    aiBaseUrl,
    aiConcurrencyLimit,
    aiDescriptionEnabled,
    aiDisclaimerAccepted,
    aiForceExistingTags,
    aiHasKey,
    aiLanguages,
    aiMaxAnalysisImageEdgePx,
    aiModel,
    aiRatingEnabled,
    aiTagsEnabled,
  ]);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const aiAnalyzingRef = useRef(false);
  const [aiProgressBannerVisible, setAiProgressBannerVisible] = useState(true);
  const [aiContent, setAiContent] = useState<{
    assetId: string;
    description?: string;
    tags?: string[];
    rating?: number;
    modelVersion?: string;
    reanalysis?: {
      description: string | null;
      tags: string[];
      rating: number | null;
      modelVersion: string;
    };
  } | null>(null);
  const aiContentRef = useRef(aiContent);
  aiContentRef.current = aiContent;
  /** Description editor is showing AI-layer text (human description empty). */
  const [descriptionIsAi, setDescriptionIsAi] = useState(false);

  const {
    loadMetadata,
    metadataReadState: singleMetadataReadState,
    retryMetadata: retrySingleMetadata,
    loadAiContentForAsset,
    aiContentLoadedAssetId,
    saveMetadata,
  } = useInspectorAssetMetadata({
    api: api ?? null,
    library,
    selectedAssetId,
    selectedAssetIds,
    selectedAssetIdRef,
    selectedAssetIdsRef,
    metadataController,
    metadataSession,
    assetMetadata,
    setAssetMetadata,
    editDescription,
    editRating,
    editFavorite,
    editSourceUrl,
    editAuthor,
    setVersionConflict,
    setEditDescription,
    setEditRating,
    setEditFavorite,
    setEditSourceUrl,
    setEditAuthor,
    setDescriptionIsAi,
    aiContentRef,
    setAiContent,
    setAssets,
    setTrashedAssets,
    setNotice,
    setError,
  });

  const activateMetadataSession = useCallback((summary: RendererLibrarySummary | null) => {
    const owner = summary ? metadataController.activateSession(summary) : null;
    if (!summary) metadataController.disposeSession(metadataSessionRef.current);
    metadataSessionRef.current = owner;
    setMetadataSession(owner);
    setLibrary(summary);
    setAssetMetadata(null);
    setVersionConflict(false);
    setAiContent(null);
    setDescriptionIsAi(false);
  }, [metadataController]);
  const updateMetadataSessionSummary = useCallback((owner: MetadataSessionOwner, summary: RendererLibrarySummary) => {
    if (!metadataController.updateSessionSummary(owner, summary)) return;
    setLibrary((current) => metadataController.isCurrent(owner) && current?.libraryId === owner.libraryId
      ? { ...current, ...summary } : current);
  }, [metadataController]);
  const metadataLifetimeGenerationRef = useRef(0);
  useEffect(() => {
    const lifetime = metadataLifetimeGenerationRef;
    const session = metadataSessionRef;
    const generation = ++lifetime.current;
    return () => {
      // StrictMode cleanup/setup is one committed lifetime. Only a genuine
      // unmount disposes the session; raw in-flight promises retain their slots.
      queueMicrotask(() => {
        if (lifetime.current === generation) metadataController.disposeSession(session.current);
      });
    };
  }, [metadataController]);

  const analyzingAssetIdRef = useRef<string | null>(null);
  const analyzingBatchSizeRef = useRef(0);
  const aiBatchJobIdsRef = useRef<string[]>([]);
  const aiBatchSkippedCountRef = useRef(0);
  const aiBatchSkippedAssetsRef = useRef<AiBatchReviewItem[]>([]);
  const aiBatchReviewFolderNameRef = useRef<string | null>(null);
  const lastAiBatchJobIdsRef = useRef<string[]>([]);
  const lastAiBatchAssetIdRef = useRef<string | null>(null);
  const aiBatchStatusRequestRef = useRef(0);
  const refreshAiBatchStatusRef = useRef<() => void>(() => undefined);
  const [aiBatchProgress, setAiBatchProgress] =
    useState<AiBatchProgressSnapshot | null>(null);
  const [aiBatchReview, setAiBatchReview] = useState<AiBatchReview | null>(null);
  const [aiUiPrefs, setAiUiPrefs] = useState<AiUiPreferences>(() =>
    loadAiUiPreferences(),
  );
  const [importValidated, setImportValidated] =
    useState<ImportValidatedResult | null>(null);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [importLibraryChooserOpen, setImportLibraryChooserOpen] =
    useState(false);
  const [openLibraryChooserOpen, setOpenLibraryChooserOpen] = useState(false);

  // Thumbnail / Preview state
  const [previewAsset, setPreviewAsset] = useWorkspaceValue<AssetSummary | null>(workspaces, "previewAsset", null);
  const [workspacePreviewSessions] = useWorkspaceValue(workspaces, "previewSessions", () => new Map<string, WorkspacePreviewSession>());
  if (previewAsset && !workspacePreviewSessions.has(previewAsset.assetId)) {
    if (workspacePreviewSessions.size >= 10) workspacePreviewSessions.delete(workspacePreviewSessions.keys().next().value!);
    workspacePreviewSessions.set(previewAsset.assetId, {});
  }
  // Keep the browse surface visually hidden while the viewer close path
  // restores its scroll anchor. Revealing the grid before the two-frame
  // restoration causes a one-frame flash and can make Chromium paint at the
  // top of the canvas during a rapid open/close.
  const [previewRestoring, setPreviewRestoring] = useState(false);
  const previewModalRef = useRef<AssetPreviewModalHandle>(null);
  const viewerFullscreenHostRef = useRef<HTMLDivElement>(null);
  const viewerDeletePendingRef = useRef(false);
  // REQ-CANVAS-019: read synchronously inside the canvas ResizeObserver
  // callback (which is created once and does not close over fresh state)
  // to skip the reflow-anchor logic while the viewer hides the canvas.
  const previewAssetRef = useRef<AssetSummary | null>(null);
  const previewRestoringRef = useRef(false);
  useLayoutEffect(() => {
    previewAssetRef.current = previewAsset;
  }, [previewAsset]);
  // Super-njoy: owned here (not inside AssetPreviewModal, which remounts
  // per-asset via `key`) so switching assets never resets idle by itself.
  // While preview is open, any keyboard/pointer/wheel input wakes chrome;
  // `wakeViewerChrome` also runs when the viewer first opens.
  const {
    idle: viewerChromeIdle,
    onActivity: onViewerChromeActivity,
    wake: wakeViewerChrome,
  } = useViewerChromeIdle(undefined, Boolean(previewAsset));
  const [canvasPrefs, setCanvasPrefs] = useState<CanvasPreferences>(() =>
    loadCanvasPreferences(),
  );
  const [imageSequencePrefs, setImageSequencePrefs] = useState(() =>
    loadImageSequencePreferences(),
  );
  const windowStateApi = (window as RendererWindow).super?.windowState;
  const [rememberWindowState, setRememberWindowState] = useState(true);
  useEffect(() => {
    if (windowStateApi === undefined) return;
    let cancelled = false;
    void windowStateApi.getPreferences().then(
      (prefs) => {
        if (!cancelled) setRememberWindowState(prefs.rememberWindowState);
      },
      () => {
        // Keep the in-memory default if the Main preference is unavailable.
      },
    );
    return () => {
      cancelled = true;
    };
  }, [windowStateApi]);
  const toggleRememberWindowState = useCallback(() => {
    if (windowStateApi === undefined) return;
    const next = !rememberWindowState;
    setRememberWindowState(next);
    void windowStateApi.setRememberWindowState(next).then(
      (prefs) => setRememberWindowState(prefs.rememberWindowState),
      () => setRememberWindowState(!next),
    );
  }, [rememberWindowState, windowStateApi]);
  // Hover live previews (audio/video) carry the viewer volume preference over.
  const {
    volume: viewerVolume,
    muted: viewerVolumeMuted,
  } = useViewerVolume();
  const assetViewMode = canvasPrefs.viewMode;
  const assetCardSize = canvasPrefs.cardSize;
  const [canvasWidthPx, setCanvasWidthPx] = useState(0);
  const cardSizeStops = useMemo(
    () => enumerateDiscreteCardSizes(canvasWidthPx),
    [canvasWidthPx],
  );
  // Super-l67w: folder cards share the flush masonry column width so the
  // folder row lines up with waterfall columns (raw slider size can leave
  // leftover that `1fr` columns absorb).
  const folderCardWidthPx = useMemo(
    () =>
      masonryAlignedFolderWidthPx(
        Math.max(
          0,
          canvasWidthPx - FOLDER_CARD_ROW_INLINE_PADDING_PX * 2,
        ),
        assetCardSize,
      ),
    [assetCardSize, canvasWidthPx],
  );
  const workspaceCanvasRef = useRef<HTMLDivElement>(null);
  const reportedVisibleWindowKeyRef = useRef("");
  // Super-wgl2: the marquee box div is always mounted and moved directly
  // through this ref — never through React state (per-frame state re-renders
  // the whole non-memoized grid).
  const marqueeBoxRef = useRef<HTMLDivElement>(null);
  // REQ-CANVAS-019: rAF handle for the card-size-slider anchor restore.
  const cardSizeRestoreFrameRef = useRef<number | null>(null);
  // REQ-CANVAS-019: rAF handle for the container-width (sidebar/window
  // resize) anchor restore; separate from the card-size one above so the
  // two triggers never cancel each other's in-flight restoration.
  const reflowRestoreFrameRef = useRef<number | null>(null);
  const cardResizeAnchorRef = useRef<CanvasAnchor | null>(null);
  const cardResizeScrollSnapshotRef = useRef<ScrollOffsetSnapshot | null>(null);
  const reflowAnchorRef = useRef<CanvasAnchor | null>(null);
  const reflowScrollSnapshotRef = useRef<ScrollOffsetSnapshot | null>(null);
  const panelResizeLockRef = useRef(false);
  const panelReflowFrozenWidthRef = useRef<number | null>(null);
  const panelWidthSnapshotRef = useRef({ nav: navPanelWidth, inspector: inspectorPanelWidth });
  const panelResizingRef = useRef(panelResizing);
  useLayoutEffect(() => {
    panelResizingRef.current = panelResizing;
  }, [panelResizing]);

  const capturePanelResizeAnchor = useCallback((lock = true) => {
    const canvas = workspaceCanvasRef.current;
    if (!canvas) return;
    canvas.classList.remove("is-reflow-restoring");
    const cards: AnchorCard[] = Array.from(
      canvas.querySelectorAll<HTMLElement>("[data-asset-id]"),
    ).map((el) => ({
      assetId: el.dataset.assetId!,
      ...rectLikeFromDomRect(el.getBoundingClientRect()),
    }));
    reflowAnchorRef.current = captureReflowAnchorFromCards(
      cards,
      rectLikeFromDomRect(canvas.getBoundingClientRect()),
    );
    reflowScrollSnapshotRef.current = {
      left: canvas.scrollLeft,
      top: canvas.scrollTop,
    };
    panelReflowFrozenWidthRef.current = canvas.clientWidth;
    canvas.classList.add("is-reflow-frozen");
    canvas.style.setProperty(
      "--reflow-frozen-width",
      `${panelReflowFrozenWidthRef.current}px`,
    );
    panelResizeLockRef.current = lock;
  }, []);

  const restorePanelAfterResize = useCallback(() => {
    panelResizeLockRef.current = false;
    const canvas = workspaceCanvasRef.current;
    const anchor = reflowAnchorRef.current;
    if (!canvas || !anchor) {
      canvas?.classList.remove("is-reflow-restoring");
      return;
    }
    // Keep the child layout observers suspended until the outer anchor has
    // converged. Removing the frozen width is what allows the real reflow;
    // this second class prevents Masonry's legacy raw-scroll loop from
    // racing the anchor compensation during that reflow.
    canvas.classList.remove("is-reflow-frozen");
    canvas.classList.add("is-reflow-restoring");
    scheduleAnchorRestore(
      canvas,
      anchor,
      reflowRestoreFrameRef,
      12,
      () => {
        canvas.classList.remove("is-reflow-restoring");
        reflowAnchorRef.current = null;
        reflowScrollSnapshotRef.current = null;
      },
      reflowScrollSnapshotRef.current ?? undefined,
    );
  }, []);

  useEffect(() => {
    window.addEventListener("pointerup", restorePanelAfterResize);
    return () => window.removeEventListener("pointerup", restorePanelAfterResize);
  }, [restorePanelAfterResize]);

  useLayoutEffect(() => {
    panelResizeReleaseRef.current = restorePanelAfterResize;
    return () => {
      panelResizeReleaseRef.current = () => undefined;
    };
  }, [restorePanelAfterResize]);

  useLayoutEffect(() => {
    if (!panelResizing) {
      panelReflowFrozenWidthRef.current = null;
      const canvas = workspaceCanvasRef.current;
      canvas?.classList.remove("is-reflow-frozen");
      canvas?.style.removeProperty("--reflow-frozen-width");
    }
  }, [panelResizing]);

  useLayoutEffect(() => {
    const previous = panelWidthSnapshotRef.current;
    if (
      previous.nav === navPanelWidth &&
      previous.inspector === inspectorPanelWidth
    ) {
      return;
    }
    panelWidthSnapshotRef.current = {
      nav: navPanelWidth,
      inspector: inspectorPanelWidth,
    };
    if (!reflowAnchorRef.current) return;
    const canvas = workspaceCanvasRef.current;
    if (!canvas) return;
    const snapshot = reflowScrollSnapshotRef.current;
    if (snapshot) {
      canvas.scrollLeft = Math.min(
        Math.max(0, snapshot.left),
        Math.max(0, canvas.scrollWidth - canvas.clientWidth),
      );
      canvas.scrollTop = Math.min(
        Math.max(0, snapshot.top),
        Math.max(0, canvas.scrollHeight - canvas.clientHeight),
      );
    }
    // During a drag, keep the raw offset fixed. Applying anchor deltas on
    // every width tick makes the viewport visibly slide with the divider.
    if (panelResizeLockRef.current) return;
    scheduleAnchorRestore(
      canvas,
      reflowAnchorRef.current,
      reflowRestoreFrameRef,
      10,
      () => {
        if (!panelResizingRef.current) {
          reflowAnchorRef.current = null;
          reflowScrollSnapshotRef.current = null;
        }
      },
      snapshot ?? undefined,
    );
  }, [inspectorPanelWidth, navPanelWidth]);
  useEffect(
    () => () => {
      if (cardSizeRestoreFrameRef.current !== null) {
        window.cancelAnimationFrame(cardSizeRestoreFrameRef.current);
      }
      if (reflowRestoreFrameRef.current !== null) {
        window.cancelAnimationFrame(reflowRestoreFrameRef.current);
      }
      reflowAnchorRef.current = null;
      reflowScrollSnapshotRef.current = null;
    },
    [],
  );
  // 筛选与排序面板：外点 / Esc 自动关闭（现代浮层语义），summary 切换不变。
  const pendingRestoredFocusRef = useRef<string | null>(null);
  const pendingRevealRef = useRef<PendingAssetReveal | null>(null);
  const cancelPendingReveal = useCallback(() => {
    cancelPendingAssetReveal({ pendingRevealRef, pendingRestoredFocusRef });
  }, []);
  const chooseFolderRef = useRef<(scope: AssetScope) => Promise<void>>(
    async () => undefined,
  );
  const revealAfterImportRef = useRef<
    (completion: { assets: AssetSummary[] }) => Promise<void>
  >(async () => undefined);
  const previewFocusReturnRef = useRef<string | null>(null);
  // REQ-VIEW-008: snapshot of the browse scroll position + the previewed
  // card's on-screen anchor, captured when the viewer opens so the close
  // path can correct for any reflow that happened while viewing (e.g. the
  // inspector panel toggled and changed the grid's available width).
  const previewScrollSnapshotRef = useRef<BrowseViewSnapshot | null>(null);
  const closingPreviewRef = useRef<string | null>(null);
  // Incremented whenever a viewer open/close supersedes a pending close. This
  // prevents a stale rAF/API completion from clearing the restoring state or
  // focusing the previous card after a rapid reopen of the same asset.
  const previewCloseGenerationRef = useRef(0);
  const previewRestoreFrameRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (previewRestoreFrameRef.current !== null) {
        window.cancelAnimationFrame(previewRestoreFrameRef.current);
      }
    },
    [],
  );
  // REQ-DND-003: the custom drag ghost node mounted by showAssetDragPreview,
  // kept so onDragEnd can remove it from the document.
  const dragPreviewRef = useRef<HTMLElement | null>(null);
  // HTML5-only drag selection snapshot for internal targets. Native OS drags
  // are resolved from their returned File handles instead; retaining a native
  // drag's ids here would leak a completed session into a later external drop.
  const managedAssetDragIdsRef = useRef<readonly string[] | null>(null);
  const getManagedAssetDragIds = useCallback(
    () =>
      managedAssetDragIdsRef.current
        ? [...managedAssetDragIdsRef.current]
        : null,
    [],
  );
  // Escape cancels the renderer-side drag session immediately. Native OS
  // drags are cancelled by Electron/the operating system; this also clears
  // the custom ghost and internal selection fallback so a cancelled gesture
  // cannot leak into the next drop.
  useEffect(() => {
    const handleDragCancel = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (
        !managedAssetDragIdsRef.current &&
        !dragPreviewRef.current &&
        draggedMemberId === null
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setDraggedMemberId(null);
      managedAssetDragIdsRef.current = null;
      dismissAssetDragPreview(dragPreviewRef.current);
      dragPreviewRef.current = null;
    };
    window.addEventListener("keydown", handleDragCancel);
    return () => window.removeEventListener("keydown", handleDragCancel);
  }, [draggedMemberId]);
  const [thumbnailFailures, setThumbnailFailures] = useState<
    Map<string, string>
  >(new Map());
  const [mediaJobsOpen, setMediaJobsOpen] = useState(false);
  const taskStatusLibraryId = library?.libraryId;
  const taskStatusPollRef = useRef<ReturnType<typeof createSerialPoll> | null>(null);
  const [mediaJobs, setMediaJobs] = useState<MediaJobStatus | null>(null);
  const [aiJobs, setAiJobs] = useState<AiJobStatus | null>(null);
  const [pluginJobs, setPluginJobs] = useState<PluginJobStatus | null>(null);
  const [linkedFolderRemovalJobs, setLinkedFolderRemovalJobs] = useState<LinkedFolderRemovalJobStatus | null>(null);
  const [linkedFolderIndexJobs, setLinkedFolderIndexJobs] = useState<LinkedFolderIndexJobStatus | null>(null);
  const [hiddenPluginJobActivityId, setHiddenPluginJobActivityId] = useState<string | null>(null);
  const [mediaJobsLoading, setMediaJobsLoading] = useState(false);
  const pluginJobsActive = hasActivePluginJobs(pluginJobs);
  const pluginJobActivityCandidate = selectPluginJobActivity(pluginJobs);
  const pluginJobActivity =
    pluginJobActivityCandidate?.jobId === hiddenPluginJobActivityId
      ? null
      : pluginJobActivityCandidate;
  const backgroundJobsActive = useMemo(() => {
    if (aiAnalyzing) return true;
    const mediaActive =
      (mediaJobs?.queued ?? 0) + (mediaJobs?.running ?? 0) > 0;
    const aiActive = (aiJobs?.queued ?? 0) + (aiJobs?.running ?? 0) > 0;
    const linkedRemovalActive = linkedFolderRemovalJobs?.jobs.some(
      (job) => job.status === "queued" || job.status === "running",
    ) ?? false;
    const linkedIndexActive = linkedFolderIndexJobs?.jobs.some(
      (job) => job.status === "queued" || job.status === "running",
    ) ?? false;
    return mediaActive || aiActive || pluginJobsActive || linkedRemovalActive || linkedIndexActive;
  }, [aiAnalyzing, aiJobs, linkedFolderIndexJobs, linkedFolderRemovalJobs, mediaJobs, pluginJobsActive]);
  const openMediaJobs = useCallback(() => setMediaJobsOpen(true), []);
  const hidePluginJobActivity = useCallback((jobId: string) => {
    setHiddenPluginJobActivityId(jobId);
  }, []);
  const controlAiJobsRef = useRef<
    (action: "pause" | "resume" | "cancel" | "retry", jobIds?: string[]) => Promise<void>
  >(async () => undefined);
  const {
    gate: aiConnectionFailureGate,
    notifyBatchStarted: notifyAiConnectionBatchStarted,
    onRetry: onAiConnectionFailureRetry,
    onAbort: onAiConnectionFailureAbort,
  } = useAiConnectionFailure({
    api: api ?? null,
    libraryId: library?.libraryId,
    failedCount: aiJobs?.failed ?? 0,
    queuedCount: aiJobs?.queued ?? 0,
    runningCount: aiJobs?.running ?? 0,
    aiAnalyzing,
    controlAiJobs: useCallback(
      async (action, jobIds) => {
        await controlAiJobsRef.current(action, jobIds);
      },
      [],
    ),
  });
  const handleAiConnectionFailureRetry = useCallback(async () => {
    const retryJobIds = aiConnectionFailureGate.failedJobIds.filter((jobId) =>
      lastAiBatchJobIdsRef.current.includes(jobId),
    );
    // Wait for Worker retry to persist `queued` before re-arming. Otherwise a
    // status refresh can observe the old terminal `failed` state and finish
    // the retried batch immediately.
    await onAiConnectionFailureRetry();
    if (retryJobIds.length === 0) return;
    aiBatchStatusRequestRef.current++;
    aiBatchJobIdsRef.current = retryJobIds;
    aiBatchSkippedCountRef.current = 0;
    analyzingAssetIdRef.current = lastAiBatchAssetIdRef.current;
    analyzingBatchSizeRef.current = retryJobIds.length;
    setAiBatchProgress(computeAiBatchProgressForJobs(retryJobIds, []));
    flushSync(() => {
      aiAnalyzingRef.current = true;
      setAiAnalyzing(true);
      setAiProgressBannerVisible(true);
    });
    void refreshAiBatchStatusRef.current();
  }, [aiConnectionFailureGate.failedJobIds, onAiConnectionFailureRetry]);


  const selectedFolderId =
    assetScope === "all" || assetScope === "root" ? undefined : assetScope;
  const selectedSidebarFolderId =
    sidebarFolderScope === "all" || sidebarFolderScope === "root"
      ? undefined
      : sidebarFolderScope;
  const selectedFolder = folders.find(
    (folder) => folder.folderId === selectedFolderId,
  );
  const selectedLinkedFolder = linkedFolders.find(
    (folder) => folder.folderId === selectedFolderId,
  );
  // Linked directory children are virtual index entries. Their automatic AI
  // setting is intentionally owned by the linked root, so every child shows
  // and changes the same persisted opt-in state.
  const activeFolderAiTarget = selectedFolder
    ? {
        folderId: selectedFolder.folderId,
        name: selectedFolder.name,
        autoAiAnalysis: selectedFolder.autoAiAnalysis,
      }
    : selectedLinkedFolder
      ? {
          folderId: selectedLinkedFolder.linkedFolderId ?? selectedLinkedFolder.folderId,
          name: selectedLinkedFolder.displayName,
          autoAiAnalysis: selectedLinkedFolder.autoAiAnalysis,
        }
      : null;
  const selectedAssetFromList = showTrash
    ? trashedAssets.find((a) => a.assetId === selectedAssetId)
    : assets.find((asset) => asset.assetId === selectedAssetId);
  const selectedLayoutEntry = selectedAssetId
    ? browseLayout.find((entry) => entry.assetId === selectedAssetId)
    : undefined;
  const selectedAsset = selectedAssetFromList
    ?? (selectedLayoutEntry ? assetSummaryFromLayoutEntry(selectedLayoutEntry) : undefined);

  const {
    handleMetadataDescriptionInput,
    handleMetadataDescriptionSave,
    handleRatingClick,
    handleFavoriteToggle,
    handleSourceUrlInput,
    handleSourceUrlSave,
    handleAuthorInput,
    handleAuthorSave,
    handleOpenSourceUrl,
  } = useInspectorFieldHandlers({
    api: api ?? null,
    shellApi,
    library,
    metadataController,
    metadataSession,
    selectedAssetIdRef,
    selectedAsset,
    selectedAssetId,
    selectedAssetIds,
    assetMetadata,
    multiEdit,
    editDescription,
    editFavorite,
    editSourceUrl,
    editAuthor,
    descriptionIsAi,
    aiContent,
    setEditDescription,
    setEditRating,
    setEditFavorite,
    setEditSourceUrl,
    setEditAuthor,
    setDescriptionIsAi,
    setAiContent,
    saveMetadata,
    saveMetadataForSelection,
    batchSetRatingForSelection,
    loadMetadata,
    setNotice,
    setError,
  });

  const displayedPalette = assetMetadata?.effectivePalette ?? [];
  const automaticPaletteRatios = new Map(
    (assetMetadata?.automaticPalette ?? []).map((color) => [
      color.hex,
      color.ratio,
    ]),
  );

  const visibleAssets = useMemo(() => {
    const base = showTrash
      ? filterTrashedAssetsAtTombstone(
          trashedAssets,
          trashedFolders,
          trashBrowseTombstoneId,
        )
      : assets;
    return shuffleBrowseItems(base, shuffleSeed, !showTrash);
  }, [
    assets,
    showTrash,
    shuffleSeed,
    trashBrowseTombstoneId,
    trashedAssets,
    trashedFolders,
  ]);

  // Super-b963a9: masonry/justified canvases use the full-scope layout index
  // for geometry, so shuffling only the loaded summaries leaves the cards in
  // the original order whenever a filter is active. Keep the API rank index
  // unchanged for pagination, but use the same client shuffle for rendering.
  const visibleBrowseLayout = useMemo(() => {
    return shuffleBrowseItems(browseLayout, shuffleSeed, !showTrash);
  }, [browseLayout, showTrash, shuffleSeed]);

  // Report mounted cards and real layout slots. A fresh scrollbar destination
  // can queue its thumbnail work before the page summaries mount, while the
  // compact-layout scroll listener below fetches those summaries in parallel.
  useEffect(() => {
    if (!api || !library) return;
    const canvas = workspaceCanvasRef.current;
    if (!canvas) return;
    // A new browse layout can follow an asset mutation while the visible IDs
    // stay identical. Reset the renderer-side guard so it can re-arm the
    // Worker after the Worker invalidates its corresponding key.
    reportedVisibleWindowKeyRef.current = "";
    let frame: number | undefined;
    let debounceTimer: number | undefined;
    const report = () => {
      frame = undefined;
      const canvasRect = canvas.getBoundingClientRect();
      // Queue only the viewport plus a small decode runway. A full viewport
      // above and below used to enqueue up to 3x the work needed for the
      // interaction, allowing below-fold thumbnails to compete with cards the
      // user can already see.
      const runway = Math.round(canvas.clientHeight * 0.25);
      const ids: string[] = [];
      const seenIds = new Set<string>();
      for (const slot of canvas.querySelectorAll<HTMLElement>(
        ".asset-card[data-asset-id], [data-layout-asset-id]",
      )) {
        const rect = slot.getBoundingClientRect();
        if (rect.bottom < canvasRect.top - runway || rect.top > canvasRect.bottom + runway) {
          continue;
        }
        const assetId = slot.dataset.assetId ?? slot.dataset.layoutAssetId;
        if (assetId && !seenIds.has(assetId)) {
          seenIds.add(assetId);
          ids.push(assetId);
        }
      }
      if (ids.length === 0) return;
      const stableIds = normalizeVisibleWindowAssetIds(ids);
      const key = visibleWindowReportKey(library.libraryId, stableIds);
      if (key === reportedVisibleWindowKeyRef.current) return;
      reportedVisibleWindowKeyRef.current = key;
      void api.reportVisibleWindow({
        libraryId: library.libraryId,
        assetIds: stableIds,
      });
    };
    const schedule = () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => {
        debounceTimer = undefined;
        frame = window.requestAnimationFrame(report);
      }, 50);
    };
    canvas.addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => {
      canvas.removeEventListener("scroll", schedule);
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
    };
  }, [api, library, assetViewMode, browseLayout]);

  // Map the scrollbar to the compact real-asset index. One-frame coalescing
  // avoids request spam without spending 50ms of the 500ms loading budget.
  useEffect(() => {
    if (!api || !library) return;
    const canvas = workspaceCanvasRef.current;
    if (!canvas) return;
    const rankById = new Map(
      browseLayout.map((entry, index) => [entry.assetId, index] as const),
    );
    let frame: number | undefined;
    const schedule = () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        frame = undefined;
        const total = browseLayout.length;
        if (total === 0) return;
        const canvasRect = canvas.getBoundingClientRect();
        const visibleRanks: number[] = [];
        for (const grid of canvas.querySelectorAll<HTMLElement>(
          ".masonry-columns, .justified-rows",
        )) {
          const layout = readPublishedCanvasAssetLayout(grid);
          if (!layout) continue;
          const gridRect = grid.getBoundingClientRect();
          const gridContentTop = gridRect.top - canvasRect.top + canvas.scrollTop;
          const viewTop = canvas.scrollTop - gridContentTop;
          const viewBottom = viewTop + canvas.clientHeight;
          for (const item of layout) {
            if (item.y + item.height < viewTop || item.y > viewBottom) continue;
            const rank = rankById.get(item.id);
            if (rank !== undefined) visibleRanks.push(rank);
          }
        }
        if (visibleRanks.length > 0) {
          void ensureBrowseVisibleRange(
            Math.min(...visibleRanks),
            Math.max(...visibleRanks),
          );
          return;
        }
        const maxScroll = Math.max(0, canvas.scrollHeight - canvas.clientHeight);
        const ratio = maxScroll <= 0 ? 0 : canvas.scrollTop / maxScroll;
        const center = Math.round(ratio * Math.max(0, total - 1));
        // Neighbor pages are added by browsePageOffsetsForRange. Passing a
        // ±page-size span here would queue 3–4 windows behind a jump.
        void ensureBrowseVisibleRange(center, center);
      });
    };
    canvas.addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => {
      canvas.removeEventListener("scroll", schedule);
      if (frame !== undefined) window.cancelAnimationFrame(frame);
    };
  }, [
    api,
    browseLayout,
    ensureBrowseVisibleRange,
    library,
  ]);

  const pluginBrowseScope = useMemo<Partial<PluginContributionContext["browse"]>>(
    () => buildPluginBrowseScope({
      selectedFolderId,
      showTrash,
      collectionId: activeCollectionId ?? activeSmartCollectionId,
      tagId: activeTagId,
      searchValue,
      filter: {
        colorFilter,
        excludeColorFilter,
        formatFilter,
        excludeFormatFilter,
        tagFilter,
        excludeTagFilter,
        tagFilterMatch,
        ratingFilter,
        excludeRatingFilter,
        favoriteFilter,
        sourceUrlFilter,
        availabilityFilter,
        excludeAvailabilityFilter,
        widthRange,
        heightRange,
        aspectRatioRange,
        aspectRatioRanges,
        longEdgeRange,
        durationRange,
      },
    }),
    [
      activeCollectionId,
      activeSmartCollectionId,
      activeTagId,
      aspectRatioRange,
      aspectRatioRanges,
      availabilityFilter,
      colorFilter,
      durationRange,
      excludeAvailabilityFilter,
      excludeColorFilter,
      excludeFormatFilter,
      excludeRatingFilter,
      excludeTagFilter,
      favoriteFilter,
      formatFilter,
      heightRange,
      ratingFilter,
      searchValue,
      selectedFolderId,
      showTrash,
      sourceUrlFilter,
      tagFilter,
      tagFilterMatch,
      widthRange,
      longEdgeRange,
    ],
  );
  const pluginViewerState = useMemo<Partial<PluginContributionContext["viewer"]>>(
    () => buildPluginViewerState(previewAsset, Boolean(document.fullscreenElement)),
    [previewAsset],
  );
  const pluginSurfaceContext = useMemo(() => createPluginMenuContributionContext({
    descriptor: { type: "workspace", assetIds: [...selectedAssetIds] },
    assets: visibleAssets,
    libraryId: library?.libraryId,
    busy,
    locale,
    browse: pluginBrowseScope,
    viewer: pluginViewerState,
  }), [busy, library?.libraryId, locale, pluginBrowseScope, pluginViewerState, selectedAssetIds, visibleAssets]);

  // Super-6pcd: assets at the current trash hop only (no source-folder grouping).
  const assetRenderSections = useMemo(
    () => [{ key: "", label: null as string | null, assets: visibleAssets }],
    [visibleAssets],
  );
  // CU-U1: origin chip context for recursive folder / mixed-folder surfaces.
  const sourceBadgeContext = useMemo(() => {
    const mixedFolderBrowse =
      Boolean(searchValue.trim()) ||
      Boolean(activeTagId) ||
      Boolean(activeCollectionId) ||
      Boolean(activeSmartCollectionId);
    return {
      assetScope,
      mixedFolderBrowse,
    };
  }, [
    assetScope,
    searchValue,
    activeTagId,
    activeCollectionId,
    activeSmartCollectionId,
  ]);

  const organizationBrowseScope = activeSmartCollectionId
    ? ("smart-collection" as const)
    : activeCollectionId
      ? ("collection" as const)
      : ("folder" as const);
  const importMenuCopy = resolveImportMenuCopy(organizationBrowseScope);

  const browseEmptyState = useMemo(() => {
    const discoverySnapshot = {
      colorFilter,
      excludeColorFilter,
      formatFilter,
      excludeFormatFilter,
      tagFilter,
      excludeTagFilter,
      ratingFilter,
      excludeRatingFilter,
      favoriteFilter,
      sourceUrlFilter,
      availabilityFilter,
      excludeAvailabilityFilter,
      analysisStatusFilter,
      generationStatusFilter,
      widthRange,
      heightRange,
      aspectRatioRange,
      aspectRatioRanges,
      longEdgeRange,
      durationRange,
    };
    const hasActiveDiscovery =
      searchValue.trim() !== "" ||
      buildActiveFilterChips(discoverySnapshot).length > 0;
    return resolveBrowseEmptyState({
      showTrash,
      hasActiveDiscovery,
      hasSelectedFolder: Boolean(selectedFolder),
      organizationScope: organizationBrowseScope,
    });
  }, [
    showTrash,
    searchValue,
    selectedFolder,
    organizationBrowseScope,
    colorFilter,
    excludeColorFilter,
    formatFilter,
    excludeFormatFilter,
    tagFilter,
    excludeTagFilter,
    ratingFilter,
    excludeRatingFilter,
    favoriteFilter,
    sourceUrlFilter,
    availabilityFilter,
    excludeAvailabilityFilter,
    analysisStatusFilter,
    generationStatusFilter,
    widthRange,
    heightRange,
    aspectRatioRange,
    aspectRatioRanges,
    longEdgeRange,
    durationRange,
  ]);

  const resolvedFolderBrowseParentId = api && library && shouldShowFolderBrowseCards(assetScope, folderRecursive)
    ? resolveFolderBrowseParentId({assetScope,showTrash,activeTagId,activeCollectionId,activeSmartCollectionId,
      folders,linkedFolders,searchActive:Boolean(searchValue.trim())}) : undefined;
  // Navigation IDs come from a sidebar/creation result/session. A new folder
  // need not already exist in asynchronously hydrated global sidebar arrays.
  const folderBrowseParentId = resolvedFolderBrowseParentId !== undefined ? resolvedFolderBrowseParentId
    : assetScope !== "all" && assetScope !== "root" && !showTrash && !activeTagId && !activeCollectionId
      && !activeSmartCollectionId && !searchValue.trim() && !folderRecursive ? assetScope : undefined;
  const folderBrowseSearchActive = Boolean(searchValue.trim());
  const folderBrowseLibraryId = library?.libraryId;
  const folderBrowseRequest = useMemo<FolderBrowseRequest | null>(() => {
    if (!folderBrowseLibraryId) return null;
    if (activeCollectionId && !folderBrowseSearchActive) return {kind:"collection",libraryId:folderBrowseLibraryId,
      collectionId:activeCollectionId,recursive:collectionRecursive,parentFolderId:collectionSourceFolderId,showIgnored:showIgnoredItems};
    return folderBrowseParentId === undefined ? null : {kind:"folder",libraryId:folderBrowseLibraryId,
      parentFolderId:folderBrowseParentId,showIgnored:showIgnoredItems};
  }, [folderBrowseLibraryId,activeCollectionId,folderBrowseSearchActive,collectionRecursive,collectionSourceFolderId,folderBrowseParentId,showIgnoredItems]);
  const {entries:folderBrowseEntries,loading:folderBrowseLoading,error:folderBrowseError} = useFolderBrowseEntries({
    api:api ?? null,owner:metadataSession,request:folderBrowseRequest,
    firstPageReady:browsePagination.firstPageReady && browserSessionReady,firstPageToken:browsePagination.firstPageToken,scopeToken:browsePagination.firstPageScopeToken,
    contentLoading,refresh:folderBrowseRefreshToken,
  });

  // CANVAS-022: folders-only (recursive off, zero direct assets) must not
  // mount an empty asset grid — its min-height:100% left a large void.
  const canvasFolderBrowseEntries = useMemo(() => {
    if (!showTrash) return folderBrowseEntries;
    return trashedFoldersToBrowseEntries(
      filterTrashedFoldersAtTombstone(trashedFolders, trashBrowseTombstoneId),
    );
  }, [folderBrowseEntries, showTrash, trashBrowseTombstoneId, trashedFolders]);
  const trashBreadcrumbHops = useMemo(
    () =>
      showTrash
        ? buildTrashBreadcrumbHops(
            trashedFolders,
            trashBrowseTombstoneId,
            t("scope.trash"),
          )
        : [],
    [showTrash, t, trashBrowseTombstoneId, trashedFolders],
  );
  const browseCanvasBodyLayout = resolveBrowseCanvasBodyLayout(
    visibleAssets.length,
    canvasFolderBrowseEntries.length,
  );

  const visibleAssetById = useMemo(() => {
    const map = new Map<string, (typeof visibleAssets)[number]>();
    for (const asset of visibleAssets) {
      map.set(asset.assetId, asset);
    }
    return map;
  }, [visibleAssets]);

  const isHoverPreviewable = useCallback(
    (assetId: string) => {
      const asset = visibleAssetById.get(assetId);
      return asset ? isCardHoverPreviewable(asset) : false;
    },
    [visibleAssetById],
  );

  const {
    hoveredAssetId,
    setHoveredAssetId,
    clearHoveredAssetId,
    activePreviewAssetId,
    activeResolution,
    retryLiveVideoProxyFallback,
  } = useAssetCardHoverPreview({
    api,
    libraryId: library?.libraryId,
    primarySelectedAssetId: selectedAssetId,
    isPreviewable: isHoverPreviewable,
  });

  const selectionAssetIds = useMemo(() => {
    if (assetViewMode !== "masonry") return undefined;
    return computeMasonrySelectionAssetIds(
      visibleAssets,
      masonryGridWidth,
      assetCardSize,
      canvasPrefs.fields.name ||
        canvasPrefs.fields.size ||
        canvasPrefs.fields.date,
    );
  }, [
    assetCardSize,
    assetViewMode,
    canvasPrefs.fields.date,
    canvasPrefs.fields.name,
    canvasPrefs.fields.size,
    masonryGridWidth,
    visibleAssets,
  ]);

  useLayoutEffect(() => {
    if (assetViewMode !== "masonry") return;
    const element = assetGridRef.current;
    if (!element) return;
    const updateWidth = () => setMasonryGridWidth(element.clientWidth);
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);
    return () => observer.disconnect();
  }, [assetViewMode, visibleAssets.length, canvasFolderBrowseEntries.length]);

  // REQ-FOLDER-010 / Super-nu6o: selection order must match the canvas,
  // including trash tombstone cards (folderBrowseEntries is empty in trash).
  const visibleFolderIds = useMemo(
    () => canvasFolderBrowseEntries.map((entry) => entry.folderId),
    [canvasFolderBrowseEntries],
  );
  const marqueeLayoutKey = useMemo(
    () =>
      buildMarqueeLayoutKey({
        viewMode: assetViewMode,
        cardSize: assetCardSize,
        masonryGridWidth,
        fields: canvasPrefs.fields,
        assetIds:
          selectionAssetIds ?? visibleAssets.map((asset) => asset.assetId),
        folderIds: visibleFolderIds,
      }),
    [
      assetCardSize,
      assetViewMode,
      canvasPrefs.fields,
      masonryGridWidth,
      selectionAssetIds,
      visibleAssets,
      visibleFolderIds,
    ],
  );
  const {
    handleCanvasMouseDown,
    clearAssetSelection,
    selectionAnchorRef,
    setAssetSelectionAnchor,
    handleCardClick,
    handleFolderCardClick,
    cardMouseDownRef,
    selectedIdSet,
  } = useAssetSelection({
    assets: visibleAssets,
    selectedAssetIds,
    setSelectedAssetIds,
    setSelectedAssetId,
    previewAsset,
    draggedMemberId,
    draggedCollectionId,
    workspaceCanvasRef,
    marqueeBoxRef,
    folderIds: visibleFolderIds,
    selectionAssetIds,
    masonryShiftSelection: assetViewMode === "masonry",
    marqueeLayoutKey,
    selectedFolderIds,
    setSelectedFolderIds,
    onSelectionCleared: () => {
      setHoveredAssetId(null);
      // An import reveal intentionally re-applies selection once its first
      // content refresh settles. A deliberate blank-canvas click must cancel
      // that pending action, otherwise a just-imported sequence is impossible
      // to deselect for the next 280 ms.
      cancelPendingReveal();
    },
  });
  const selectedFolderIdSet = useMemo(
    () => new Set(selectedFolderIds),
    [selectedFolderIds],
  );

  const browseScopeAssetIds = useMemo(() => {
    const rows = showTrash ? trashedAssets : assets;
    return rows.map((asset) => asset.assetId);
  }, [showTrash, trashedAssets, assets]);
  const workspaceBrowseCount = useMemo(() => {
    if (showTagManagement) return tags.length;
    if (searchTotal !== null) return searchTotal;
    return showTrash ? trashedAssets.length : visibleAssets.length;
  }, [
    showTagManagement,
    tags.length,
    searchTotal,
    showTrash,
    trashedAssets.length,
    visibleAssets.length,
  ]);
  // Super-ws4k: select-all / invert cover the *whole* browse scope, not just
  // the loaded page, so they resolve the full id set on demand (idsOnly).
  // A stale id set (scope switched mid-fetch) and a null/empty resolve are
  // both no-ops — matching the pre-pagination synchronous guards, they never
  // clear an existing selection.
  const selectAllBrowseScope = useCallback(async () => {
    const ids = await fetchBrowseScopeAssetIds();
    if (!ids || ids.length === 0) return;
    setSelectedAssetIds([...ids]);
    setSelectedAssetId(ids.at(-1));
    setAssetSelectionAnchor(ids[0] ?? null);
  }, [
    fetchBrowseScopeAssetIds,
    setAssetSelectionAnchor,
    setSelectedAssetId,
    setSelectedAssetIds,
  ]);

  const invertBrowseScope = useCallback(async () => {
    const ids = await fetchBrowseScopeAssetIds();
    if (!ids || ids.length === 0) return;
    const next = invertSelection(ids, selectedAssetIds);
    setSelectedAssetIds(next);
    setSelectedAssetId(next.at(-1));
    setAssetSelectionAnchor(next[0] ?? null);
  }, [
    fetchBrowseScopeAssetIds,
    selectedAssetIds,
    setAssetSelectionAnchor,
    setSelectedAssetId,
    setSelectedAssetIds,
  ]);

  useSelectionKeyboard({
    enabled: Boolean(library),
    platform: SHORTCUT_PLATFORM,
    previewOpen: Boolean(previewAsset),
    browseScopeAssetIds,
    selectedAssetIds,
    clearAssetSelection,
    onSelectAll: () => void selectAllBrowseScope(),
    onInvert: () => void invertBrowseScope(),
  });

  useEffect(() => {
    if (!shellApi) return;
    return shellApi.onInvertSelection(() => {
      if (previewAsset) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      if (browseScopeAssetIds.length === 0) return;
      void invertBrowseScope();
    });
  }, [
    shellApi,
    previewAsset,
    browseScopeAssetIds,
    invertBrowseScope,
    setAssetSelectionAnchor,
  ]);

  useEffect(() => {
    if (!shellApi) return;
    return shellApi.onShellNotify((payload) => {
      if (payload.mode === 'dialog') {
        const title = payload.title?.trim()
          || (payload.severity === 'warning'
            ? t('dialog.blockingError.automationWarning')
            : payload.severity === 'info'
              ? t('dialog.blockingError.automationNotice')
              : t('dialog.blockingError.automationError'));
        showBlockingError(title, payload.message);
        return;
      }
      if (payload.severity === 'error') setError(payload.message);
      else if (payload.severity === 'warning') setWarning(payload.message);
      else setNotice(payload.message);
    });
  }, [shellApi, setError, setWarning, setNotice, showBlockingError, t]);

  useEffect(() => {
    if (!shellApi) return;
    return shellApi.onCommandCompleted((payload) => {
      // Super-fmbr: MCP operations show the same toasts as manual ones —
      // composed here from the structured result, never MCP-specific wording.
      const toast = automationCommandToast(payload, locale);
      if (toast !== undefined) setNotice(toast.message, toast.historyEntryId);
    });
  }, [shellApi, locale, setNotice]);


  // Super-d0nv: keep the cover-candidate asset set (from the last browse
  // entries response) visible to the thumbnail event subscriber so a ready
  // cover refreshes the folder-card row without a full reload.
  useEffect(() => {
    folderCoverCandidateAssetIdsRef.current = collectFolderCoverCandidateAssetIds(
      folderBrowseEntries,
    );
  }, [folderBrowseEntries]);

  const previewIndex = previewAsset
    ? visibleAssets.findIndex((asset) => asset.assetId === previewAsset.assetId)
    : -1;
  const selectedAssets = useMemo(
    () => visibleAssets.filter((asset) => selectedIdSet.has(asset.assetId)),
    [selectedIdSet, visibleAssets],
  );
  const diskDeleteKeyboardTargets = useMemo(() => {
    const report = buildMultiAssetMenuSkipReport(
      selectedAssetIds,
      visibleAssets,
      selectedFolderIds,
    );
    const trashIdSet = new Set(report.trash.processAssetIds);
    return {
      assetIds: visibleAssets
        .filter(
          (asset) =>
            trashIdSet.has(asset.assetId) && asset.locationKind === "managed",
        )
        .map((asset) => asset.assetId),
      folderIds: [...report.trash.processFolderIds],
    };
  }, [selectedAssetIds, visibleAssets, selectedFolderIds]);
  const resizeAssetCards = useCallback(
    (requestedSize: number, clientX?: number, clientY?: number) => {
      const root = workspaceCanvasRef.current;
      const width = root?.clientWidth ?? 0;
      const stops = enumerateDiscreteCardSizes(width);
      const nextSize = nearestDiscreteCardSize(
        Math.min(
          CARD_SIZE_MAX,
          Math.max(CARD_SIZE_MIN, Math.round(requestedSize)),
        ),
        stops,
      );
      if (!root || nextSize === assetCardSize) return;

      const rootRect = root.getBoundingClientRect();
      const anchorX = clientX ?? rootRect.left + rootRect.width / 2;
      const anchorY = clientY ?? rootRect.top + rootRect.height / 2;
      const cardEls = Array.from(
        root.querySelectorAll<HTMLElement>("[data-asset-id]"),
      );
      const cards: AnchorCard[] = cardEls.map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          assetId: el.dataset.assetId!,
          ...rectLikeFromDomRect(rect),
        };
      });
      const pointed = document
        .elementFromPoint(anchorX, anchorY)
        ?.closest<HTMLElement>("[data-asset-id]");
      const pointedInRoot = pointed && root.contains(pointed) ? pointed : null;
      const anchorCard = pointedInRoot
        ? cards.find((card) => card.assetId === pointedInRoot.dataset.assetId) ?? null
        : pickNearestCard(cards, rootRect, anchorX, anchorY);
      const anchorState = anchorCard
        ? captureAnchor(anchorCard, anchorX, anchorY)
        : null;
      if (!cardResizeAnchorRef.current) {
        cardResizeAnchorRef.current = anchorState;
        cardResizeScrollSnapshotRef.current = {
          left: root.scrollLeft,
          top: root.scrollTop,
        };
      }

      setCanvasPrefs((p) => ({ ...p, cardSize: nextSize }));
      if (cardResizeAnchorRef.current) root.dataset.cardSizeRestoring = "true";
      // Super-32p: always re-anchor after settle; width/size reflow may reset
      // scrollTop mid-wait, and bailing left the visible set wrong.
      scheduleAnchorRestore(
        root,
        cardResizeAnchorRef.current,
        cardSizeRestoreFrameRef,
        30,
        () => {
          delete root.dataset.cardSizeRestoring;
          cardResizeAnchorRef.current = null;
          cardResizeScrollSnapshotRef.current = null;
        },
        cardResizeScrollSnapshotRef.current ?? undefined,
      );
    },
    [assetCardSize],
  );

  // REQ-CANVAS-019: dragging the sidebar or resizing the window changes the
  // canvas's available width, which the grid/masonry/justified layouts react
  // to by reflowing (different column/row placement). Left unhandled, that
  // reflow leaves the raw scroll offset pointing at a different area of the
  // grid. Watch the canvas's own box size (not the preview toggle, which
  // moves the host to a full-size overlay while preserving the canvas
  // viewport) and re-anchor scroll the same way the card-size slider does.
  useEffect(() => {
    const canvas = workspaceCanvasRef.current;
    if (!canvas) return;
    let lastWidth: number | null = null;
    const host = canvas.parentElement;
    const observer = new ResizeObserver(() => {
      // The host is the flex item whose width changes when a divider moves.
      // Read the canvas's current width instead of trusting observer entry
      // ordering when both elements resize in the same notification.
      const width = canvas.clientWidth;
      // The viewer overlay preserves the canvas width. View-restore.ts owns
      // scroll restoration for the viewer close path, so a preview transition
      // must never be interpreted as a reflow.
      if (width <= 0) {
        lastWidth = null;
        return;
      }
      setCanvasWidthPx(Math.round(width));
      if (lastWidth === null) {
        lastWidth = width;
        return;
      }
      if (
        width === lastWidth ||
        previewAssetRef.current ||
        previewRestoringRef.current
      ) {
        lastWidth = width;
        return;
      }
      lastWidth = width;

      const rootRect = canvas.getBoundingClientRect();
      const cards: AnchorCard[] = Array.from(
        canvas.querySelectorAll<HTMLElement>("[data-asset-id]"),
      ).map((el) => ({
        assetId: el.dataset.assetId!,
        ...rectLikeFromDomRect(el.getBoundingClientRect()),
      }));
      // Prefer topmost visible card so the leading visible set (A/B/C) stays
      // after column-count changes — center-nearest jumped too easily.
      reflowAnchorRef.current = retainReflowAnchor(
        reflowAnchorRef.current,
        cards,
        rectLikeFromDomRect(rootRect),
      );
      if (!reflowScrollSnapshotRef.current) {
        reflowScrollSnapshotRef.current = {
          left: canvas.scrollLeft,
          top: canvas.scrollTop,
        };
      }
      if (panelResizeLockRef.current) {
        const snapshot = reflowScrollSnapshotRef.current;
        if (snapshot) {
          canvas.scrollLeft = snapshot.left;
          canvas.scrollTop = snapshot.top;
        }
        return;
      }
      scheduleAnchorRestore(
        canvas,
        reflowAnchorRef.current,
        reflowRestoreFrameRef,
        10,
        () => {
          if (!panelResizingRef.current) {
      canvas.classList.remove("is-reflow-restoring");
      reflowAnchorRef.current = null;
      reflowScrollSnapshotRef.current = null;
      cardResizeAnchorRef.current = null;
      cardResizeScrollSnapshotRef.current = null;
          }
        },
        reflowScrollSnapshotRef.current ?? undefined,
      );
    });
    observer.observe(canvas);
    if (host) observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!previewAsset && !previewRestoring) return;
    if (cardSizeRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(cardSizeRestoreFrameRef.current);
      cardSizeRestoreFrameRef.current = null;
    }
    if (reflowRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(reflowRestoreFrameRef.current);
      reflowRestoreFrameRef.current = null;
    }
    cardResizeAnchorRef.current = null;
    cardResizeScrollSnapshotRef.current = null;
    reflowAnchorRef.current = null;
    reflowScrollSnapshotRef.current = null;
  }, [previewAsset, previewRestoring]);

  useEffect(() => {
    saveCanvasPreferences(canvasPrefs);
  }, [canvasPrefs]);
  useEffect(() => {
    saveBrowseSortPreferences({
      version: 1,
      field: sortField,
      order: sortOrder,
    });
  }, [sortField, sortOrder]);
  useEffect(() => {
    saveAiUiPreferences(aiUiPrefs);
  }, [aiUiPrefs]);

  useEffect(() => {
    saveImageSequencePreferences(imageSequencePrefs);
  }, [imageSequencePrefs]);

  useEffect(() => {
    const canvas = workspaceCanvasRef.current;
    if (!canvas) return;
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey || previewAsset) return;
      event.preventDefault();
      const wheelSample = {
        deltaX: event.deltaX,
        deltaY: event.deltaY,
        deltaMode: event.deltaMode,
      };
      // Mouse notches: sign-only (one stop). Trackpad pinch: normalize LINE/PAGE
      // into pixels for the continuous high-gain path (Super-fvpi / Super-7ny).
      const delta =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? event.deltaY * 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? event.deltaY * canvas.clientHeight
            : event.deltaY;
      const stops = enumerateDiscreteCardSizes(canvas.clientWidth);
      const nextSize = nextDiscreteCardSizeFromWheelDelta(
        assetCardSize,
        delta,
        stops,
        wheelSample,
      );
      const rect = canvas.getBoundingClientRect();
      resizeAssetCards(
        nextSize,
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
    };
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [assetCardSize, previewAsset, resizeAssetCards]);

  // Browse canvas Cmd/Ctrl+=|-|0 — discrete card stops; 0 = default size
  // (Super-46i9 / Super-7ny). Viewer owns the chord while preview is open.
  useEffect(() => {
    if (previewAsset) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreGlobalZoomShortcut(event.target)) return;
      const action = matchGlobalZoomShortcut(event, SHORTCUT_PLATFORM);
      if (!action) return;
      event.preventDefault();
      const canvas = workspaceCanvasRef.current;
      const rect = canvas?.getBoundingClientRect();
      const centerX = rect
        ? rect.left + rect.width / 2
        : undefined;
      const centerY = rect
        ? rect.top + rect.height / 2
        : undefined;
      if (action === "reset") {
        resizeAssetCards(defaultKeyboardCardSize(), centerX, centerY);
        return;
      }
      const stops = enumerateDiscreteCardSizes(canvas?.clientWidth ?? 0);
      resizeAssetCards(
        stepDiscreteCardSize(
          assetCardSize,
          action === "in" ? 1 : -1,
          stops,
        ),
        centerX,
        centerY,
      );
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [assetCardSize, previewAsset, resizeAssetCards]);

  const openAssetPreview = useCallback((asset: AssetSummary) => {
    if (asset.availability !== "available" || asset.deletedAt) return;
    // Super-ayf: entering the viewer always shows chrome, regardless of
    // whatever idle state accumulated while browsing; only opening (not
    // navigateAssetPreview) wakes it.
    wakeViewerChrome();
    if (previewRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(previewRestoreFrameRef.current);
      previewRestoreFrameRef.current = null;
    }
    previewCloseGenerationRef.current += 1;
    closingPreviewRef.current = null;
    previewRestoringRef.current = false;
    setPreviewRestoring(false);
    // A card-size or panel reflow may still have an anchor-restoration frame
    // queued when the user opens the viewer immediately after resizing. That
    // stale callback must not overwrite the viewer-close snapshot later.
    if (cardSizeRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(cardSizeRestoreFrameRef.current);
      cardSizeRestoreFrameRef.current = null;
    }
    if (reflowRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(reflowRestoreFrameRef.current);
      reflowRestoreFrameRef.current = null;
    }
    cardResizeAnchorRef.current = null;
    cardResizeScrollSnapshotRef.current = null;
    reflowAnchorRef.current = null;
    reflowScrollSnapshotRef.current = null;
    previewFocusReturnRef.current = asset.assetId;
    const canvas = workspaceCanvasRef.current;
    if (canvas) {
      const card = Array.from(
        canvas.querySelectorAll<HTMLElement>("[data-asset-id]"),
      ).find((el) => el.dataset.assetId === asset.assetId);
      previewScrollSnapshotRef.current = captureBrowseViewSnapshot(
        asset.assetId,
        card?.getBoundingClientRect() ?? null,
        canvas.scrollLeft,
        canvas.scrollTop,
      );
    } else {
      previewScrollSnapshotRef.current = null;
    }
    setSelectedAssetIds([asset.assetId]);
    setSelectedAssetId(asset.assetId);
    selectionAnchorRef.current = asset.assetId;
    setPreviewAsset(asset);
  }, [selectionAnchorRef, wakeViewerChrome, setSelectedAssetIds, setSelectedAssetId, setPreviewAsset]);

  const persistAssetColorSpace = useCallback(async (assetId: string, colorSpace: string | null) => {
    if (!api || !library) return;
    const result = await api.setAssetColorSpaceOverride({
      libraryId: library.libraryId,
      assetId,
      colorSpace,
    });
    if (!result.ok) {
      setError(t("toast.colorSpaceSaveFailed"));
      return;
    }
    setNotice(t("toast.colorSpaceSaved"));
  }, [api, library, setError, setNotice, t]);

  const navigateAssetPreview = useCallback((asset: AssetSummary) => {
    setSelectedAssetIds([asset.assetId]);
    setSelectedAssetId(asset.assetId);
    selectionAnchorRef.current = asset.assetId;
    previewFocusReturnRef.current = asset.assetId;
    setPreviewAsset(asset);
  }, [selectionAnchorRef, setSelectedAssetIds, setSelectedAssetId, setPreviewAsset]);

  const closeAssetPreview = useCallback(async (restoreBrowsePosition = true) => {
    // A scope transition can arrive after React has already cleared
    // `previewAsset` but before the two-frame browse restoration runs. Cancel
    // that stale restoration even when there is no longer an asset to close,
    // otherwise the previous scope can scroll/focus the newly selected scope.
    if (!restoreBrowsePosition && previewRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(previewRestoreFrameRef.current);
      previewRestoreFrameRef.current = null;
    }
    if (!restoreBrowsePosition) {
      previewCloseGenerationRef.current += 1;
      closingPreviewRef.current = null;
      previewRestoringRef.current = false;
      setPreviewRestoring(false);
    }
    const closingAsset = previewAsset;
    if (!closingAsset) return;
    if (closingPreviewRef.current === closingAsset.assetId) return;
    const closeGeneration = ++previewCloseGenerationRef.current;
    closingPreviewRef.current = closingAsset.assetId;
    previewRestoringRef.current = restoreBrowsePosition;
    setPreviewRestoring(restoreBrowsePosition);
    setPreviewAsset(null);
    const assetId = previewFocusReturnRef.current;
    const scrollSnapshot = previewScrollSnapshotRef.current;
    previewFocusReturnRef.current = null;
    previewScrollSnapshotRef.current = null;
    if (previewRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(previewRestoreFrameRef.current);
      previewRestoreFrameRef.current = null;
    }
    if (restoreBrowsePosition) previewRestoreFrameRef.current = window.requestAnimationFrame(() => {
      if (closeGeneration !== previewCloseGenerationRef.current) return;
      // React must first commit the collapsed viewer host. A second frame
      // restores scroll against the visible canvas; restoring in the first
      // frame can be discarded by layout and jump back to the top.
      previewRestoreFrameRef.current = window.requestAnimationFrame(() => {
        if (closeGeneration !== previewCloseGenerationRef.current) return;
        const canvas = workspaceCanvasRef.current;
        if (canvas && scrollSnapshot) {
          // REQ-VIEW-008: the grid may have reflowed while the viewer was
          // open (e.g. inspector panel width changed). Land on the raw
          // captured position first, measure where the previewed card
          // actually ended up, then correct the delta so it returns to the
          // exact spot it occupied before entering the viewer.
          canvas.scrollTo({ left: scrollSnapshot.scrollLeft, top: scrollSnapshot.scrollTop });
          const restoredCard = scrollSnapshot.anchor
            ? Array.from(
                canvas.querySelectorAll<HTMLElement>("[data-asset-id]"),
              ).find((el) => el.dataset.assetId === scrollSnapshot.anchor!.assetId)
            : null;
          const target = resolveBrowseRestoreScroll(
            scrollSnapshot,
            restoredCard?.getBoundingClientRect() ?? null,
            {
              scrollWidth: canvas.scrollWidth,
              scrollHeight: canvas.scrollHeight,
              clientWidth: canvas.clientWidth,
              clientHeight: canvas.clientHeight,
            },
          );
          canvas.scrollTo({ left: target.left, top: target.top });
        }
        if (closeGeneration === previewCloseGenerationRef.current) {
          previewRestoringRef.current = false;
          setPreviewRestoring(false);
          // The restoring class intentionally hides and disables the canvas.
          // Wait several frames for layout/reflow restoration to settle before
          // returning focus; focusing while the ancestor is hidden is ignored
          // by the browser and leaves keyboard users on <body>. Re-checking
          // each frame also prevents a pending card-size/masonry reflow from
          // moving the focused card out of view immediately after close.
          const settleRestoredFocus = (remaining: number): void => {
            if (closeGeneration !== previewCloseGenerationRef.current) return;
            const currentCanvas = workspaceCanvasRef.current;
            const restoredFocusTarget = currentCanvas?.querySelector<HTMLElement>(
              `[data-asset-id="${assetId ?? ""}"]`,
            );
            if (currentCanvas && restoredFocusTarget) {
              const canvasRect = currentCanvas.getBoundingClientRect();
              const cardRect = restoredFocusTarget.getBoundingClientRect();
              const cardIsVisible =
                cardRect.bottom > canvasRect.top &&
                cardRect.top < canvasRect.bottom &&
                cardRect.right > canvasRect.left &&
                cardRect.left < canvasRect.right;
              if (!cardIsVisible) {
                const cardTop =
                  currentCanvas.scrollTop + cardRect.top - canvasRect.top;
                const cardBottom = cardTop + cardRect.height;
                const nextTop =
                  cardTop < currentCanvas.scrollTop
                    ? cardTop
                    : cardBottom > currentCanvas.scrollTop + currentCanvas.clientHeight
                      ? cardBottom - currentCanvas.clientHeight
                      : currentCanvas.scrollTop;
                currentCanvas.scrollTo({
                  left: Math.max(
                    0,
                    currentCanvas.scrollLeft + cardRect.left - canvasRect.left,
                  ),
                  top: Math.max(0, nextTop),
                });
              }
              if (remaining <= 0) {
                restoredFocusTarget.focus({ preventScroll: true });
                previewRestoreFrameRef.current = null;
                return;
              }
            } else if (!currentCanvas || remaining <= 0) {
              previewRestoreFrameRef.current = null;
              return;
            }
            previewRestoreFrameRef.current = window.requestAnimationFrame(() =>
              settleRestoredFocus(remaining - 1),
            );
          };
          previewRestoreFrameRef.current = window.requestAnimationFrame(() =>
            settleRestoredFocus(12),
          );
        } else {
          previewRestoreFrameRef.current = null;
        }
      });
    });
    if (!restoreBrowsePosition) setPreviewRestoring(false);
    try {
      if (api && library) {
        await api.closePreview({
          libraryId: library.libraryId,
          assetId: closingAsset.assetId,
        });
      }
    } catch {
      // Closing the local viewer must still work while Main is shutting down.
    } finally {
      if (
        closingPreviewRef.current === closingAsset.assetId &&
        closeGeneration === previewCloseGenerationRef.current
      ) {
        closingPreviewRef.current = null;
      }
    }
  }, [api, library, previewAsset, setPreviewAsset]);

  // Collection tree helper
  const collectionTree = useMemo(() => {
    const byParent = new Map<string | null, CollectionSummary[]>();
    for (const c of collections) {
      const key = c.parentId;
      if (!byParent.has(key)) byParent.set(key, []);
      byParent.get(key)!.push(c);
    }
    for (const children of byParent.values())
      children.sort((a, b) => a.position - b.position);
    return byParent;
  }, [collections]);

  const loadContent = useCallback(
    async (
      activeLibrary: RendererLibrarySummary,
      scope: AssetScope,
      opts?: {
        trashMode?: boolean;
        discovery?: SearchDefinition;
        searchScope?: SearchScope;
        showIgnored?: boolean;
        /** Navigation keeps sidebar data; mutations/library open opt in to refresh. */
        refreshSidebar?: boolean;
        /** Background leases include non-critical hydration; foreground stays fast. */
        awaitHydration?: boolean;
      },
    ) => {
      if (!api) return;
      const owner = metadataSessionRef.current;
      if (!metadataController.isCurrent(owner) || owner.libraryId !== activeLibrary.libraryId) return;
      const trashMode = opts?.trashMode ?? false;
      const includeIgnored = opts?.showIgnored ?? showIgnoredItems;
      const refreshSidebar = opts?.refreshSidebar ?? true;
      const browseScope: SearchScope | undefined =
        opts?.searchScope ??
        (trashMode
          ? { kind: "trash" }
          : folderBrowseScope(scope, folderRecursiveRef.current));
      const libId = { libraryId: activeLibrary.libraryId };
      const generation = ++contentLoadGenerationRef.current;
      const isCurrent = () => metadataController.isCurrent(owner)
        && generation === contentLoadGenerationRef.current;
      const includeLibraryCounts =
        refreshSidebar || trashMode || scope === "all" || scope === "root";
      const sidebarGeneration = refreshSidebar
        ? ++sidebarLoadGenerationRef.current : sidebarLoadGenerationRef.current;
      const countGeneration = includeLibraryCounts
        ? ++libraryCountLoadGenerationRef.current : libraryCountLoadGenerationRef.current;
      const isCurrentSidebar = () => metadataController.isCurrent(owner)
        && sidebarGeneration === sidebarLoadGenerationRef.current;
      const isCurrentCounts = () => metadataController.isCurrent(owner)
        && countGeneration === libraryCountLoadGenerationRef.current;
      let hydration: Promise<void> | undefined;
      let scopeTotalAvailable = false;
      let primaryCompleted = false;
      setContentLoading(true);
      setContentReadFailed(false);
      try {
      // The Worker is a single synchronous SQLite owner. Keep its only
      // foreground request to the page the user can see; sidebar/count work
      // is deliberately posted after that page has painted below.
      const primaryAssetPromise = api.searchAssets({
        ...libId,
        query: opts?.discovery?.search ?? null,
        filters: opts?.discovery?.filters,
        scope: browseScope,
        sort: opts?.discovery?.sort,
        // Super-87pd: first window only; scrollbar jumps fetch other offsets.
        limit: BROWSE_PAGE_SIZE,
        offset: 0,
        // Folder pages should become interactive from their first card batch;
        // exact totals are supplied by the already-scheduled layout request.
        deferTotal: !trashMode && browseScope?.kind === "folder",
        showIgnored: includeIgnored,
      });
      const assetResult = await primaryAssetPromise.catch((caught: unknown) => {
        if (!isCurrent()) return null;
        throw caught;
      });
      primaryCompleted = assetResult?.ok === true;
      if (assetResult === null || !isCurrent()) {
        return;
      }
      if (!assetResult.ok) throw new LibraryOperationError(assetResult.error);
      // Super-sa65: beginPage owns the first summaries and starts the compact
      // real-asset layout fetch that gives the virtual canvas full geometry.
      // Super-2oga: drop stale failure badges when the list already has ready thumbs.
      setThumbnailFailures((current) => {
        if (!isCurrent() || current.size === 0) return current;
        const next = new Map(current);
        for (const asset of assetResult.value.items) {
          if (
            asset.thumbnailStatus === "ready" ||
            !assetSupportsThumbnail(asset)
          ) {
            next.delete(asset.assetId);
          }
        }
        return next.size === current.size ? current : next;
      });
      // The current scope's total comes with the foreground page and can be
      // painted now. Global/root/trash counters are non-critical hydration.
      scopeTotalAvailable = !opts?.discovery?.search && !opts?.discovery?.filters?.length
        && assetResult.value.totalIsExact !== false
        && (scope === "all" ? browseScope === undefined
          : scope === "root" && browseScope?.kind === "folder"
            && browseScope.folderId === null && browseScope.recursive === false);
      if (!trashMode && scope === "all" && scopeTotalAvailable) {
        setAllAssetCount((current) => isCurrentCounts() ? assetResult.value.total : current);
      }
      if (!trashMode && scope === "root" && scopeTotalAvailable) {
        setRootAssetCount((current) => isCurrentCounts() ? assetResult.value.total : current);
      }
      setSearchTotal((current) => isCurrent() ? assetResult.value.total : current);
      setSearchOffset((current) => isCurrent() ? assetResult.value.offset : current);
      setSearchSnippets((current) => isCurrent() ? new Map() : current);
      // Super-ws4k: register the paginated query so the scroll sentinel can
      // append the next page with the exact same scope/sort/filters.
      registerBrowseSearchPage(beginBrowsePage, {
        libraryId: activeLibrary.libraryId,
        query: opts?.discovery?.search ?? null,
        filters: opts?.discovery?.filters,
        scope: browseScope,
        sort: opts?.discovery?.sort,
        showIgnored: includeIgnored,
        target: trashMode ? "trash" : "assets",
        items: assetResult.value.items,
        total: assetResult.value.total,
        offset: assetResult.value.offset,
      });
      return assetResult.value.items;
      } catch (caught) {
        if (isCurrent()) setContentReadFailed((current) => isCurrent() ? true : current);
        throw caught;
      } finally {
        // Foreground ownership still controls the canvas/loading surface.
        if (isCurrent()) {
          setContentLoading((current) => isCurrent() ? false : current);
          setUiState((current) => isCurrent() && current === "loading" ? "ready" : current);
        }
        // Even when a restored sort supersedes the first page, the initial
        // library sidebar must finish loading. New category refreshes and library
        // sessions still invalidate it; canvas-only navigation does not.
        if (primaryCompleted && metadataController.isCurrent(owner) && (isCurrentSidebar() || isCurrentCounts())) {
          hydration = hydrateContent({
            api, libraryId: activeLibrary.libraryId, scope,
            includeLibraryCounts: includeLibraryCounts && isCurrentCounts(),
            refreshSidebar: refreshSidebar && isCurrentSidebar(),
            trashMode, showIgnored: includeIgnored, scopeTotalAvailable,
            isCurrent: () => metadataController.isCurrent(owner),
            publish: (update) => {
              if (!metadataController.isCurrent(owner)) return;
              if (isCurrentCounts()) {
                if (update.allAssetCount !== undefined) setAllAssetCount((current) => isCurrentCounts() ? update.allAssetCount! : current);
                if (update.rootAssetCount !== undefined) setRootAssetCount((current) => isCurrentCounts() ? update.rootAssetCount! : current);
                if (update.trashedAssetCount !== undefined) setTrashedAssetCount((current) => isCurrentCounts() ? update.trashedAssetCount! : current);
              }
              if (isCurrentSidebar()) {
                if (update.folders !== undefined) setFolders((current) => isCurrentSidebar() ? update.folders! : current);
                if (update.linkedFolders !== undefined) setLinkedFolders((current) => isCurrentSidebar() ? update.linkedFolders! : current);
                if (update.tags !== undefined) setTags((current) => isCurrentSidebar() ? update.tags! : current);
                if (update.collections !== undefined) setCollections((current) => isCurrentSidebar() ? update.collections! : current);
                if (update.smartCollections !== undefined) setSmartCollections((current) => isCurrentSidebar() ? update.smartCollections! : current);
                if (update.trashedFolders !== undefined) setTrashedFolders((current) => isCurrentSidebar() ? update.trashedFolders! : current);
              }
            },
          }).catch(() => {
            // Non-critical hydration must not blank an already usable asset page.
          });
        }
        // Close the foreground loading surface first. Only the background
        // owner waits on this SAME helper lease, including failed raw siblings.
        if (opts?.awaitHydration && hydration) await hydration;
      }
    },
    [api, beginBrowsePage, metadataController, showIgnoredItems],
  );

  useBrowserSessionRestore({
    api: api ?? null,
    loadContent,
    collectionRecursiveRef,
    folderRecursiveRef,
    setFolderRecursive,
    activateLibrary: activateMetadataSession,
    setShowTrash,
    setTrashedAssets,
    setAssetScope,
    setActiveTagId,
    setTagFilter,
    setActiveCollectionId,
    setActiveSmartCollectionId,
    setAssets,
    setSearchTotal,
    beginBrowsePage,
    setSelectedAssetId,
    setSelectedAssetIds,
    setAssetSelectionAnchor,
    setBrowserSessionReady,
    pendingRestoredFocusRef,
    navHistoryRef,
    setNavHistoryUi,
    setUiState,
    setError,
  });
  useExtensionActiveContext({
    api: api ?? null,
    libraryId: library?.libraryId ?? null,
    showTrash,
    activeTagId,
    activeCollectionId,
    activeSmartCollectionId,
    assetScope,
  });
  useBrowserSessionPersist({
    library,
    browserSessionReady,
    selectedAsset,
    showTrash,
    activeTagId,
    tags,
    activeCollectionId,
    activeSmartCollectionId,
    assetScope,
  });
  usePendingRestoredAssetFocus({
    pendingRestoredFocusRef,
    workspaceCanvasRef,
    assets,
    trashedAssets,
    selectedAssetId,
  });
  usePendingAssetReveal({
    pendingRevealRef,
    assets,
    setSelectedAssetIds,
    setSelectedAssetId,
    setAssetSelectionAnchor,
    pendingRestoredFocusRef,
  });
  useExtensionSaveReveal({
    api: api ?? null,
    libraryId: library?.libraryId,
    chooseFolderRef,
    pendingRevealRef,
  });
  // Super-y0au: keep recent libraries warm on the no-library start surface.
  useEffect(() => {
    if (!api || library) return;
    void refreshRecentLibraries(null);
    // refreshRecentLibraries closes over library; null path is intentional.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refresh when api/library identity changes
  }, [api, library]);
  // 2.5.1 阶段 4：无活动资源库时不再自动弹出创建对话框，默认显示品牌空页；
  // 资源库索引用明确入口打开（阶段 5 接入上侧边栏两个入口）。
  useEffect(() => {
    if (library) return;
    hadLibraryRef.current = false;
  }, [library]);
  // Yield the required create surface while another full-window modal is up.
  useEffect(() => {
    if (library) return;
    if (!importLibraryChooserOpen && !openLibraryChooserOpen && !appSettingsOpen) return;
    if (dialog === "library") {
      queueMicrotask(() => setDialog(null));
    }
  }, [library, importLibraryChooserOpen, openLibraryChooserOpen, appSettingsOpen, dialog]);
  // Dismiss the auto-opened no-library surface once a library becomes available.
  // Do not close a menu-opened create dialog while a library is already open.
  useEffect(() => {
    if (!library) {
      hadLibraryRef.current = false;
      return;
    }
    if (!hadLibraryRef.current && dialog === "library") {
      setDialog(null);
      setCreateLibraryPhase("start");
    }
    hadLibraryRef.current = true;
  }, [library, dialog]);
  // MCP can switch the library behind an already-open renderer. Ordinary
  // renderer requests still update state from their response, so only tagged
  // MCP events (plus the legacy script-preview bootstrap path) are applied.
  useEffect(() => {
    if (!api) return;
    return api.onLifecycle((event) => {
      if (shouldDetachLibraryOnOpening(event)) {
        // Clear the active library synchronously when the replacement starts.
        // The old viewer is closed asynchronously below, but the browse shell
        // must stop presenting the previous library while Eagle/Billfish is
        // being converted.
        applyClosedLibraryUi();
        const transferKind = libraryTransferKindFromOperation(
          event.type === "library.opening" ? event.operation : undefined,
        );
        setLibraryTransferKind(transferKind);
        if (event.type === "library.opening" && event.operation === "open-eagle") {
          setNotice(t("progress.validatingEagleLibrary"));
        } else if (event.type === "library.opening" && event.operation === "open-billfish") {
          setNotice(t("progress.validatingBillfishLibrary"));
        }
        setImportProgress({
          type: "import.progress",
          importId: "",
          phase: "validate",
          cancelable: true,
          filesProcessed: 0,
          totalFiles: 0,
          bytesProcessed: 0,
          totalBytes: 0,
        });
        void closeAssetPreview(false);
        return;
      }
      if (event.type === "library.open-failed") {
        setImportProgress(null);
        setLibraryTransferKind("import");
        setLibraryTransferName("");
        return;
      }
      if (event.type !== "library.opened") return;
      if (shouldUpdateLibrarySummaryEvent({ event, currentLibraryId: library?.libraryId })) {
        const owner = metadataSessionRef.current;
        if (owner) updateMetadataSessionSummary(owner, event.library);
        return;
      }
      if (!shouldApplyLibraryLifecycleEvent({
        event,
        currentLibraryId: library?.libraryId,
        scriptSandboxPreviewOpen,
      })) return;
      void (async () => {
        try {
          await closeAssetPreview(false);
          // P1 (2026-08-15): switching libraries must not keep the previous
          // library's asset cards on the canvas even for a frame — their
          // super://preview URLs would be rebuilt with the NEW libraryId and
          // every card would flash "file missing". Clear the lists before the
          // new library id lands.
          setAssets([]);
          setTrashedAssets([]);
          setFolders([]);
          setLinkedFolders([]);
          setTrashedFolders([]);
          setTags([]);
          setCollections([]);
          setSmartCollections([]);
          setSelectedFolderIds([]);
          setSelectedAssetId(undefined);
          setSelectedAssetIds([]);
          setAssetMetadata(null);
          setAiContent(null);
          setSearchTotal(null);
          setAllAssetCount(0);
          resetBrowsePagination();
          activateMetadataSession(event.library);
          setPluginJobs(null);
          setHiddenPluginJobActivityId(null);
          setSidebarFolderScope("all");
          setAssetScope("all");
          setActiveTagId(null);
          setActiveCollectionId(null);
          setActiveSmartCollectionId(null);
          resetNavHistory({ kind: "all" });
          api.setActiveContext(event.library.libraryId);
          await loadContent(event.library, "all");
          await refreshRecentLibraries(event.library.displayPath);
          setImportProgress(null);
          setLibraryTransferKind("import");
          setLibraryTransferName("");
        } catch (caught) {
          setError(toMessage(caught, t("toast.readAssetsFailed"), locale));
        }
      })();
    });
    // loadContent is intentionally read from the current render; adding its
    // per-render function identity would resubscribe the lifecycle bridge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    api,
    activateMetadataSession,
    closeAssetPreview,
    library?.libraryId,
    locale,
    refreshRecentLibraries,
    resetNavHistory,
    scriptSandboxPreviewOpen,
    setError,
    setNotice,
    t,
    updateMetadataSessionSummary,
  ]);
  useEffect(() => {
    if (!api) return;
    const pending = new Map<string, AssetThumbnailPatch>();
    const pendingLayoutArtifactIds = new Map<string, string | null>();
    let frame = 0;
    const flush = () => {
      frame = 0;
      if (pending.size === 0 && pendingLayoutArtifactIds.size === 0) return;
      const batch = new Map(pending);
      pending.clear();
      if (batch.size > 0) {
        setAssets((current) => applyAssetThumbnailPatches(current, batch));
      }
      if (pendingLayoutArtifactIds.size > 0) {
        const layoutBatch = new Map(pendingLayoutArtifactIds);
        pendingLayoutArtifactIds.clear();
        const libraryId = library?.libraryId ?? "";
        setLayoutThumbnailArtifacts((current) => {
          const ids = current.libraryId === libraryId
            ? new Map(current.ids)
            : new Map<string, string>();
          for (const [assetId, artifactId] of layoutBatch) {
            if (artifactId) ids.set(assetId, artifactId);
            else ids.delete(assetId);
          }
          while (ids.size > 512) {
            const oldest = ids.keys().next().value as string | undefined;
            if (oldest === undefined) break;
            ids.delete(oldest);
          }
          return { libraryId, ids };
        });
      }
    };
    const queuePatch = (assetId: string, patch: AssetThumbnailPatch) => {
      pending.set(assetId, mergeAssetThumbnailPatch(pending.get(assetId), patch));
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(flush);
    };
    const queueLayoutArtifactPatch = (
      assetId: string,
      artifactId: string | null,
    ) => {
      pendingLayoutArtifactIds.set(assetId, artifactId);
      if (frame !== 0) return;
      frame = window.requestAnimationFrame(flush);
    };
    // A long thumbnail wave can span many animation frames. Use a short
    // trailing debounce instead of one refresh per frame; linked folders with
    // many child cards would otherwise repeatedly rebuild their full index.
    let folderBrowseRefreshTimer: number | undefined;
    const scheduleFolderBrowseRefresh = () => {
      if (folderBrowseRefreshTimer !== undefined) {
        window.clearTimeout(folderBrowseRefreshTimer);
      }
      folderBrowseRefreshTimer = window.setTimeout(() => {
        folderBrowseRefreshTimer = undefined;
        setFolderBrowseRefreshToken((token) => token + 1);
      }, 240);
    };
    const unsubscribe = api.onThumbnailEvent((event) => {
      if (event.libraryId !== library?.libraryId || !metadataController.isCurrent(metadataSession)) return;
      if (event.type === "asset.dimensions.ready") {
        queuePatch(event.assetId, {
          width: event.width,
          height: event.height,
        });
        return;
      }
      if (event.type === "asset.derived.ready") {
        // Expire metadata for this ID (including a non-primary multi-selection
        // member). Only interested consumers re-read it; never reload the grid
        // or prefetch unrelated assets for a derived artifact completion.
        if (
          (event.kind === "extract_metadata" || event.kind === "extract_palette") &&
          metadataSession
        ) {
          metadataController.invalidate(metadataSession, [event.assetId]);
        }
        return;
      }
      if (event.type === "asset.thumbnail.failed") {
        queueLayoutArtifactPatch(event.assetId, null);
        const suppressFailure = isBenignThumbnailErrorCode(event.errorCode);
        setThumbnailFailures((failures) => {
          const next = new Map(failures);
          if (suppressFailure) {
            next.delete(event.assetId);
          } else {
            next.set(
              event.assetId,
              event.reason ?? t("toast.thumbnailFailed"),
            );
          }
          return next;
        });
        if (!suppressFailure) {
          queuePatch(event.assetId, {
            thumbnailStatus: "failed",
            thumbnailArtifactId: null,
            ...(event.width === undefined ? {} : { width: event.width }),
            ...(event.height === undefined ? {} : { height: event.height }),
          });
        }
        return;
      }
      if (event.type === "asset.thumbnail.ready") {
        if (event.artifactId) {
          queueLayoutArtifactPatch(event.assetId, event.artifactId);
        }
        setThumbnailFailures((failures) => {
          if (!failures.has(event.assetId)) return failures;
          const next = new Map(failures);
          next.delete(event.assetId);
          return next;
        });
        if (event.artifactId) {
          queuePatch(event.assetId, {
            thumbnailStatus: "ready",
            thumbnailArtifactId: event.artifactId,
            ...(event.width === undefined ? {} : { width: event.width }),
            ...(event.height === undefined ? {} : { height: event.height }),
            ...(event.durationMs === undefined
              ? {}
              : { durationMs: event.durationMs }),
            sequenceFrameArtifactId: event.artifactId,
          });
          // Super-d0nv: when a cover candidate of the current folder-card
          // row finishes generating, re-fetch the browse entries so the card
          // shows its cover immediately instead of staying on the empty
          // folder icon until navigation.
          if (folderCoverCandidateAssetIdsRef.current.has(event.assetId)) {
            scheduleFolderBrowseRefresh();
          }
        }
      }
    });
    return () => {
      unsubscribe();
      if (frame !== 0) window.cancelAnimationFrame(frame);
      if (folderBrowseRefreshTimer !== undefined) {
        window.clearTimeout(folderBrowseRefreshTimer);
      }
    };
  }, [api, metadataController, metadataSession, library, library?.libraryId, t]);
  useEffect(() => {
    if (!api || !library) return;
    const unsubscribeProgress = api.onAiProgress((event) => {
      if (event.libraryId !== library.libraryId || !metadataController.isCurrent(metadataSession)) return;
      // Super-u0tn: do not arm analyzing UI for background/import auto jobs
      // when no user-initiated batch size was set (JOBS-007 rollback residue).
      setAiJobs((current) =>
        current
          ? {
              ...current,
              queued: event.queued,
              running: event.running,
              succeeded: event.succeeded,
              failed: event.failed,
            }
          : {
              queued: event.queued,
              running: event.running,
              succeeded: event.succeeded,
              failed: event.failed,
              paused: 0,
              cancelled: 0,
              jobs: [],
            },
      );
      if (aiAnalyzingRef.current) refreshAiBatchStatusRef.current();
    });
    const unsubscribeCompleted = api.onAiCompleted((event) => {
      if (event.libraryId !== library.libraryId || !metadataController.isCurrent(metadataSession)) return;
      metadataController.invalidate(metadataSession, [event.assetId]);
      // Refresh only — completion toast is owned by queue-drain (Super-4i18).
      const background = backgroundContentRefreshRef.current;
      if (background?.owner === metadataSession) background.request([event.assetId]);
      if (selectedAssetIdRef.current === event.assetId || selectedAssetIdsRef.current.includes(event.assetId)) {
        // Super-c9r3: refreshAfterAi refreshes the primary's metadata and
        // (for multi-selections) every selected asset's metadata, then
        // rebuilds the batch-edit Inspector model — without the rebuild the
        // multiEdit chips stay stale after a batch AI analysis completes.
        void refreshAfterAiRef.current(event.assetId);
      }
    });
    const unsubscribeCleared = api.onAiCleared((event) => {
      if (event.libraryId !== library.libraryId || !metadataController.isCurrent(metadataSession)) return;
      metadataController.invalidate(metadataSession, event.affectedAssetIds);
      if (selectedAssetIdRef.current && event.affectedAssetIds.includes(selectedAssetIdRef.current)) setAiContent(null);
      setNotice(t("toast.aiContentCleared", { count: event.affectedAssetCount }));
      // Super-c9r3: clearing AI must NOT disturb the browsing view, selection
      // or scroll position — so we deliberately do NOT call reloadCurrentContent
      // here (a full grid refetch resets the canvas). Grid cards carry no AI
      // badges, so skipping the grid reload leaves no visible AI residue. The
      // only surface that shows AI provenance is the Inspector, so refresh just
      // that: when the current selection (primary, or any member of a
      // multi-selection) was among the cleared assets, reload its metadata +
      // tags + AI content so the Inspector drops the stale AI description /
      // badge / tags / rating immediately instead of waiting for a reselect.
      const affected = new Set(event.affectedAssetIds);
      const selectedIds = selectedAssetIdsRef.current;
      const primary = selectedAssetIdRef.current;
      const selectedAffected =
        (primary != null && affected.has(primary)) ||
        selectedIds.some((id) => affected.has(id));
      if (selectedAffected && primary) {
        void refreshAfterAiRef.current(primary).then(() => {
          if (!metadataController.isCurrent(metadataSession)) return;
          if (selectedAssetIdsRef.current.length >= 2) {
            rebuildAndApplyMultiEditRef.current([...selectedAssetIdsRef.current]);
          }
        });
      }
    });
    return () => {
      unsubscribeProgress();
      unsubscribeCompleted();
      unsubscribeCleared();
    };
  }, [api, library, metadataController, metadataSession, locale, setError, setFatal, setNotice, t]);

  function syncNavHistoryUi() {
    setNavHistoryUi({
      canBack: navHistoryRef.current.canBack,
      canForward: navHistoryRef.current.canForward,
    });
  }

  function resetNavHistory(initial: WorkspaceNavLocation = { kind: "all" }) {
    navHistoryRef.current.clear(initial);
    syncNavHistoryUi();
  }

  function recordNavigation(location: WorkspaceNavLocation) {
    if (suppressNavHistoryRef.current) return;
    navHistoryRef.current.push(location);
    syncNavHistoryUi();
  }

  async function applyWorkspaceLocation(location: WorkspaceNavLocation) {
    switch (location.kind) {
      case "all":
        await chooseFolder("all");
        return;
      case "root":
        await chooseFolder("root");
        return;
      case "folder":
        await chooseFolder(location.folderId);
        return;
      case "tag":
        await chooseTag(location.tagId);
        return;
      case "collection":
        await chooseCollection(location.collectionId, location.recursive);
        return;
      case "smart-collection":
        await chooseSmartCollection(location.collectionId);
        return;
      case "trash":
        await enterTrashAt(location.tombstoneId);
        return;
    }
  }

  async function goWorkspaceBack() {
    if (previewAsset) {
      await closeAssetPreview();
      return;
    }
    const location = navHistoryRef.current.back();
    if (!location) return;
    syncNavHistoryUi();
    suppressNavHistoryRef.current = true;
    try {
      await applyWorkspaceLocation(location);
    } finally {
      suppressNavHistoryRef.current = false;
    }
  }

  async function goWorkspaceForward() {
    if (previewAsset) {
      await closeAssetPreview();
      return;
    }
    const location = navHistoryRef.current.forward();
    if (!location) return;
    syncNavHistoryUi();
    suppressNavHistoryRef.current = true;
    try {
      await applyWorkspaceLocation(location);
    } finally {
      suppressNavHistoryRef.current = false;
    }
  }

  async function refreshRecentLibraries(currentLibraryPath?: string | null) {
    if (!api) return;
    try {
      const result = await api.listRecent();
      if (!result.ok) return;
      setRecentLibraries(
        buildRecentLibraryMenuEntries(
          result.value,
          currentLibraryPath === undefined
            ? (library?.displayPath ?? null)
            : currentLibraryPath,
        ),
      );
    } catch {
      // 最近资源库列表读取失败不影响菜单主功能，保持现有列表。
    } finally {
      setRecentLibrariesReady(true);
    }
  }

  // 2.5.1 阶段 4：资源库索引的完整最近库列表（含当前库），与窗口内快切菜单
  // 的「其他资源库」过滤结果分开维护。
  async function refreshIndexLibraries() {
    if (!api) return;
    try {
      const result = await api.listRecent();
      if (result.ok) setIndexLibraries(result.value);
    } catch {
      // 索引保留上一次成功读取的列表；错误由打开/移除操作单独提示。
    }
  }

  // WebDAV 状态点来自真实探测：进入索引时一次，不做常驻轮询。
  const remoteSyncProbeTokenRef = useRef(0);
  async function probeRemoteSync() {
    const token = ++remoteSyncProbeTokenRef.current;
    if (!api) {
      setRemoteSyncStatus({ state: "idle" });
      return;
    }
    setRemoteSyncStatus({ state: "checking" });
    try {
      const listed = await api.syncListServers();
      if (token !== remoteSyncProbeTokenRef.current) return;
      if (!listed.ok) {
        setRemoteSyncStatus({
          state: "offline",
          message: messageForPublicError(
            listed.error,
            locale,
            t("libraryIndex.syncOffline"),
          ),
        });
        return;
      }
      if (listed.value.length === 0) {
        setRemoteSyncStatus({ state: "unconfigured" });
        return;
      }
      let server = listed.value[0]!;
      if (library) {
        const binding = await api.syncGetBinding({ libraryId: library.libraryId });
        if (token !== remoteSyncProbeTokenRef.current) return;
        if (binding.ok && binding.value !== null) {
          const bound = listed.value.find(
            (candidate) => candidate.id === binding.value!.serverId,
          );
          if (bound) server = bound;
        }
      }
      const probe = await api.syncProbe({ serverId: server.id });
      if (token !== remoteSyncProbeTokenRef.current) return;
      if (!probe.ok) {
        setRemoteSyncStatus({
          state: "offline",
          serverLabel: server.baseUrl,
          message: messageForPublicError(
            probe.error,
            locale,
            t("libraryIndex.syncOffline"),
          ),
        });
        return;
      }
      if (!probe.value.supportsContentTransfer) {
        setRemoteSyncStatus({
          state: "offline",
          serverLabel: server.baseUrl,
          message: t("settings.sync.contentTransferUnsupported"),
        });
        return;
      }
      setRemoteSyncStatus({ state: "online", serverLabel: server.baseUrl });
    } catch (caught) {
      if (token !== remoteSyncProbeTokenRef.current) return;
      setRemoteSyncStatus({
        state: "offline",
        message: toMessage(caught, t("libraryIndex.syncOffline"), locale),
      });
    }
  }

  const closeLibraryIndex = useCallback(() => {
    // 让仍在飞行的探测结果失效，避免索引关闭后回写状态。
    remoteSyncProbeTokenRef.current += 1;
    libraryIndexSessionRef.current += 1;
    setRemoteSyncStatus({ state: "idle" });
    setLibraryIndexOpen(false);
    setIndexActiveLibraryPath(null);
    setIndexActiveLibraryName(null);
  }, []);

  // 2.5.3：打开资源库索引会自动退出当前库，索引背景即默认无库背景。
  function openLibraryIndex(): void {
    // 每次打开都是一次新会话；异步打开资源库只有在同一会话内才允许关闭索引。
    libraryIndexSessionRef.current += 1;
    const showIndex = () => {
      setLibraryIndexOpen(true);
      // 进入索引时读取最近库并做一次真实 WebDAV 探测（不做常驻轮询）。
      void refreshIndexLibraries();
      void probeRemoteSync();
    };
    if (library) {
      setIndexActiveLibraryPath(library.displayPath);
      setIndexActiveLibraryName(library.displayName);
      void closeLibrary().finally(showIndex);
      return;
    }
    showIndex();
  }

  // 2.5.3：Esc 统一映射——先退出全屏，再关闭浮窗（资源库索引）；对话框/
  // 右键菜单/查看器已有自己的 Esc 处理，它们 preventDefault 或弹层存在时不抢按键。
  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.fullscreenElement) {
        event.preventDefault();
        void document.exitFullscreen();
        return;
      }
      if (!libraryIndexOpen) return;
      if (document.querySelector(".dialog-backdrop") !== null) return;
      event.preventDefault();
      closeLibraryIndex();
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [closeLibraryIndex, libraryIndexOpen]);

  // 2.5.3：索引左列单击展开目录。Worker 只读挂载库并返回扁平目录，
  // 这里转换成索引组件接受的 {id,name,depth} 列表。
  const loadIndexLibraryTree = useCallback(
    async (libraryPath: string): Promise<LibraryTreeSnapshot> => {
      if (!api) throw new Error(t("libraryIndex.treeUnavailable"));
      const result = await api.previewTree({ path: libraryPath });
      if (!result.ok) throw new LibraryOperationError(result.error);
      const managed = result.value.folders.map((folder) => ({
        id: folder.folderId,
        name: folder.name,
        depth: Math.max(0, folder.relativePath.split("/").length - 1),
      }));
      const linked = result.value.linkedFolders.map((folder) => ({
        id: `linked:${folder.folderId}`,
        name: folder.displayName,
        depth: 0,
      }));
      return {
        name: result.value.displayName,
        path: result.value.libraryPath,
        folders: [...managed, ...linked],
      };
    },
    [api, t],
  );

  // 2.5.3：索引右键「从硬盘删除资源库」。Main 会走原生危险操作确认窗口。
  const deleteIndexLibraryFromDisk = useCallback(
    (libraryPath: string) => {
      if (!api) return;
      void (async () => {
        if (library?.displayPath === libraryPath) {
          await closeLibrary();
        }
        const result = await api.deleteByPath({ path: libraryPath });
        if (!result.ok) {
          setError(toMessage(new LibraryOperationError(result.error), t("toast.deleteFailed"), locale));
          return;
        }
        await refreshIndexLibraries();
        await refreshRecentLibraries(null);
      })();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [api, library, locale, t],
  );

  const beginCreateLibrary = useCallback(() => {
    setDialogValue(t("shell.myLibrary"));
    setCreateLibraryPhase("form");
    setDialog("library");
  }, [t]);


  async function forgetIndexLibrary(libraryPath: string) {
    await forgetRecentLibrary(libraryPath);
    libraryIndexPrefs.forgetLibrary(libraryPath);
    void refreshIndexLibraries();
  }

  async function revealIndexLibrary(libraryPath: string) {
    const viewerShell = shellApi;
    if (!viewerShell?.revealLibraryPath) {
      setError(t("libraryIndex.revealFailed"));
      return;
    }
    const result = await viewerShell.revealLibraryPath(libraryPath);
    if (!result.ok) setError(t("libraryIndex.revealFailed"));
  }

  async function copyIndexLibraryId(libraryId: string) {
    try {
      await navigator.clipboard.writeText(libraryId);
      setNotice(t("libraryIndex.copyIdDone"));
    } catch {
      setError(t("libraryIndex.copyIdFailed"));
    }
  }

  async function runLibraryOperation(kind: "create" | "open"): Promise<boolean> {
    if (!api) return false;
    return await runLibraryOpenPipeline(
      kind === "create" ? "creating" : "opening",
      () =>
        kind === "create"
          ? api.create({ displayName: dialogValue.trim() })
          : api.open(),
      t("toast.libraryOpFailed"),
    );
  }

  async function openEagleLibrary() {
    if (!api) return;
    // A real transfer has a Worker importId. The synthetic opening spinner uses
    // an empty id; if it was left behind after a failed destination, allow retry
    // instead of trapping the user on "validating…".
    if (importProgress?.importId) return;
    setImportProgress(null);
    setDialog(null);
    const inspect = await api.inspectEagle();
    if (!inspect.ok) {
      setImportProgress(null);
      if (inspect.error.code === "CANCELLED") return;
      showBlockingError(
        t("dialog.blockingError.libraryOpenFailed"),
        toMessage(
          new LibraryOperationError(inspect.error),
          t("toast.openRecentFailed"),
          locale,
        ),
      );
      return;
    }
    setDialogValue(inspect.value.displayName);
    setCreateLibraryPhase("eagle");
    setDialog("library");
  }

  function cancelEagleInspectFlow() {
    void api?.cancelInspectEagle();
    setCreateLibraryPhase("start");
  }

  async function submitEagleLibraryName() {
    if (!api) return;
    const displayName = dialogValue.trim();
    if (!displayName) return;
    setDialog(null);
    setLibraryTransferKind("open-eagle");
    setLibraryTransferName(displayName);
    try {
      await runLibraryOpenPipeline(
        "opening",
        () => api.openEagle({ displayName }),
        t("toast.openRecentFailed"),
      );
    } finally {
      setCreateLibraryPhase("start");
    }
  }

  async function openBillfishLibrary() {
    if (!api) return;
    if (importProgress?.importId) return;
    setImportProgress(null);
    setDialog(null);
    const inspect = await api.inspectBillfish();
    if (!inspect.ok) {
      setImportProgress(null);
      if (inspect.error.code === "CANCELLED") return;
      showBlockingError(
        t("dialog.blockingError.libraryOpenFailed"),
        toMessage(
          new LibraryOperationError(inspect.error),
          t("toast.openRecentFailed"),
          locale,
        ),
      );
      return;
    }
    // The Main process detached the previous library while it inspected the
    // selected pack. The name form is now user input, not an active load.
    setImportProgress(null);
    setDialogValue(inspect.value.displayName);
    setCreateLibraryPhase("billfish");
    setDialog("library");
  }

  function cancelBillfishInspectFlow() {
    void api?.cancelInspectBillfish();
    setImportProgress(null);
    setCreateLibraryPhase("start");
  }

  async function submitBillfishLibraryName() {
    if (!api) return;
    const displayName = dialogValue.trim();
    if (!displayName) return;
    setDialog(null);
    setLibraryTransferKind("open-billfish");
    setLibraryTransferName(displayName);
    try {
      await runLibraryOpenPipeline(
        "opening",
        () => api.openBillfish({ displayName }),
        t("toast.openRecentFailed"),
      );
    } finally {
      setCreateLibraryPhase("start");
    }
  }

  async function revealRecoveryReport() {
    if (!api || !library) return;
    setError(null);
    const result = await api.revealRecoveryReport({ libraryId: library.libraryId });
    if (!result.ok) {
      setError(toMessage(new LibraryOperationError(result.error), t("library.recoveryOpenReportFailed"), locale));
    }
  }

  async function openRecentLibrary(libraryPath: string): Promise<boolean> {
    if (!api) return false;
    return await runLibraryOpenPipeline(
      "opening",
      () => api.openRecent({ path: libraryPath }),
      t("toast.openRecentFailed"),
    );
  }

  async function runLibraryOpenPipeline(
    busyState: "creating" | "opening",
    action: () => Promise<LibraryApiResult<RendererLibrarySummary>>,
    failureMessage: string,
  ): Promise<boolean> {
    if (!api) return false;
    setError(null);
    setUiState(busyState);
    const previousLibraryId = library?.libraryId;
    const libraryApi = api;
    let opened = false;
    try {
      const result = await action();
      if (!result.ok) {
        if (result.error.code === "CANCELLED") {
          setImportProgress(null);
          return false;
        }
        throw new LibraryOperationError(result.error);
      }
      // Opening an external library first gives us a validated replacement;
      // close the old handle immediately before switching the renderer over.
      // A successful open of the replacement must never be rolled back because
      // the previous library would not close — that imprisoned users in a
      // read-only library (Super-e0dw). Keep the new library even if close
      // of the previous handle fails.
      if (previousLibraryId && previousLibraryId !== result.value.libraryId) {
        try {
          await libraryApi.close({ libraryId: previousLibraryId });
        } catch {
          // Switching away must succeed even if the previous handle cannot close.
        }
      }
      // Opening/creating can replace the entire browse scope while a
      // two-frame viewer restoration is still pending. Cancel only after the
      // picker succeeds so cancelling the picker leaves the current viewer
      // untouched.
      await closeAssetPreview(false);
      opened = true;
      remoteSyncProbeTokenRef.current += 1;
      activateMetadataSession(result.value);
      setPluginJobs(null);
      setHiddenPluginJobActivityId(null);
      setSidebarFolderScope("all");
      setAssetScope("all");
      setActiveTagId(null);
      setActiveCollectionId(null);
      setActiveSmartCollectionId(null);
      resetNavHistory({ kind: "all" });
      api?.setActiveContext(result.value.libraryId);
      await loadContent(result.value, "all");
      await refreshRecentLibraries(result.value.displayPath);
      // 打开/创建成功后刷新索引数据，保证用户随后打开索引时列表已包含本次操作。
      void refreshIndexLibraries();
      setImportProgress(null);
      setLibraryTransferKind("import");
      setLibraryTransferName("");
    } catch (caught) {
      setImportProgress(null);
      setLibraryTransferKind("import");
      setLibraryTransferName("");
      showBlockingError(
        busyState === "creating"
          ? t("dialog.blockingError.libraryCreateFailed")
          : t("dialog.blockingError.libraryOpenFailed"),
        toMessage(caught, failureMessage, locale),
      );
      // Super-s0oq: opening an invalid library removes it from the recent
      // store in Main — refresh so the switcher menu and the no-library
      // create dialog both drop it immediately.
      void refreshRecentLibraries();
    } finally {
      setUiState(opened ? "ready" : "idle");
      if (!opened) {
        setImportProgress(null);
        setLibraryTransferKind("import");
        setLibraryTransferName("");
      }
    }
    return opened;
  }

  function clearDiscoveryControls() {
    setSearchValue("");
    setFormatFilter("");
    setExcludeFormatFilter(false);
    setColorFilter("");
    setExcludeColorFilter(false);
    setTagFilter("");
    setExcludeTagFilter(false);
    setRatingFilter("");
    setExcludeRatingFilter(false);
    setFavoriteFilter("any");
    setSourceUrlFilter("any");
    setAvailabilityFilter("any");
    setExcludeAvailabilityFilter(false);
    setAnalysisStatusFilter("any");
    // Preserve semantic no-ops: fresh empty objects otherwise re-run the
    // non-default-sort debounce and duplicate the navigation's first page.
    setWidthRange(current => !current.min && !current.max && !current.exclude ? current : { min: "", max: "", exclude: false });
    setHeightRange(current => !current.min && !current.max && !current.exclude ? current : { min: "", max: "", exclude: false });
    setAspectRatioRange(current => !current.min && !current.max && !current.exclude ? current : { min: "", max: "", exclude: false });
    setAspectRatioRanges(current => current.length === 0 ? current : []);
    setDurationRange(current => !current.min && !current.max && !current.exclude ? current : { min: "", max: "", exclude: false });
    setLongEdgeRange(current => !current.min && !current.max && !current.exclude ? current : { min: "", max: "", exclude: false });
    hadDiscoveryInput.current = false;
  }

  function clearDiscoveryFiltersOnly() {
    setGenerationStatusFilter("any");
    setFormatFilter("");
    setExcludeFormatFilter(false);
    setColorFilter("");
    setExcludeColorFilter(false);
    setTagFilter("");
    setExcludeTagFilter(false);
    setRatingFilter("");
    setExcludeRatingFilter(false);
    setFavoriteFilter("any");
    setSourceUrlFilter("any");
    setAvailabilityFilter("any");
    setExcludeAvailabilityFilter(false);
    setAnalysisStatusFilter("any");
    setWidthRange({ min: "", max: "", exclude: false });
    setHeightRange({ min: "", max: "", exclude: false });
    setAspectRatioRange({ min: "", max: "", exclude: false });
    setAspectRatioRanges([]);
    setDurationRange({ min: "", max: "", exclude: false });
    setLongEdgeRange({ min: "", max: "", exclude: false });
  }

  function clearDiscoveryFilter(id: ClearableFilterId) {
    switch (id) {
      case "all":
        clearDiscoveryFiltersOnly();
        return;
      case "color":
        setColorFilter("");
        setExcludeColorFilter(false);
        return;
      case "format":
        setFormatFilter("");
        setExcludeFormatFilter(false);
        return;
      case "tag":
        setTagFilter("");
        setExcludeTagFilter(false);
        setActiveTagId(null);
        return;
      case "rating":
        setRatingFilter("");
        setExcludeRatingFilter(false);
        return;
      case "favorite":
        setFavoriteFilter("any");
        return;
      case "source_url":
        setSourceUrlFilter("any");
        return;
      case "availability":
        setAvailabilityFilter("any");
        setExcludeAvailabilityFilter(false);
        return;
      case "analysis_status":
        setAnalysisStatusFilter("any");
        return;
      case "generation_status":
        setGenerationStatusFilter("any");
        return;
      case "aspect_ratio":
        setAspectRatioRange({ min: "", max: "", exclude: false });
        setAspectRatioRanges([]);
        return;
      case "long_edge":
        setLongEdgeRange({ min: "", max: "", exclude: false });
        return;
      case "width":
        setWidthRange({ min: "", max: "", exclude: false });
        return;
      case "height":
        setHeightRange({ min: "", max: "", exclude: false });
        return;
      case "duration":
        setDurationRange({ min: "", max: "", exclude: false });
        return;
    }
  }

  async function chooseFolder(
    scope: AssetScope,
    options?: { refreshSidebar?: boolean },
  ) {
    if (!library) return;
    const owner = metadataSessionRef.current;
    if (!metadataController.isCurrent(owner) || owner.libraryId !== library.libraryId) return;
    // Reserve the navigation intent before awaiting preview teardown. A
    // creation response must not navigate over a newer user action.
    const generation = ++contentLoadGenerationRef.current;
    // REQ-VIEW-004: leave the browse affiliate viewer when the browse scope changes.
    await closeAssetPreview(false);
    if (!metadataController.isCurrent(owner) || generation !== contentLoadGenerationRef.current) return;
    closeContextMenu();
    workspaceCanvasRef.current?.scrollTo({ top: 0, left: 0 });
    setShowTrash(false);
    setShowTagManagement(false);
    setActivePluginSidebarViewId(null);
    setSidebarFolderScope(scope);
    setAssetScope(scope);
    if (scope !== "all" && scope !== "root") {
      const configured = folderRecursivePreference(
        folderRecursivePrefs,
        library.libraryId,
        scope,
      );
      // A linked root is a real hierarchy.  Its first view must show direct
      // category folders, not flatten every descendant asset into the canvas.
      // This also deliberately clears the earlier automatic recursive choice
      // persisted by versions that made categorized sources look like one
      // undifferentiated folder.
      const isLinkedRoot = linkedFolders.some(
        (folder) => folder.folderId === scope && folder.relativePath === "",
      );
      const recursionPreferenceKey = `${library.libraryId}\u0000${scope}`;
      const enabled = isLinkedRoot
        ? (explicitLinkedRootRecursionRef.current.has(recursionPreferenceKey) ? (configured ?? false) : false)
        : (configured ?? false);
      if (isLinkedRoot && !explicitLinkedRootRecursionRef.current.has(recursionPreferenceKey) && configured !== false) {
        const nextPrefs = withFolderRecursiveEnabled(
          folderRecursivePrefs,
          library.libraryId,
          scope,
          false,
        );
        setFolderRecursivePrefs(nextPrefs);
        saveFolderRecursivePreferences(nextPrefs);
      }
      folderRecursiveRef.current = enabled;
      setFolderRecursive(enabled);
    } else {
      folderRecursiveRef.current = false;
      setFolderRecursive(false);
    }
    clearAssetSelection();
    setActiveTagId(null);
    setActiveCollectionId(null);
    setActiveSmartCollectionId(null);
    clearDiscoveryControls();
    setSearchTotal(null);
    setSearchSnippets(new Map());
    resetBrowsePagination();
    setAssets([]);
    const folderId = scope === "all" || scope === "root" ? undefined : scope;
    // 不做 folders 列表校验：新建文件夹后自动进入时，新文件夹尚未出现在
    // folders state（异步刷新），校验会误伤并把导入目标降级为根目录。
    // folderId 来源可信（创建结果/导航），loadContent 会处理无效值。
    managedImportTargetFolderIdRef.current = folderId ?? undefined;
    api?.setActiveContext(library.libraryId, folderId);
    setUiState("loading");
    let readGeneration = generation;
    const isCurrentNavigation = () => metadataController.isCurrent(owner)
      && readGeneration === contentLoadGenerationRef.current;
    try {
      const read = loadContent(library, scope, {
        discovery: {
          sort: { field: sortField, order: sortOrder },
          filters: generationStatusFilter === "any" ? undefined
            : [{field:"generation_status",values:[generationStatusFilter],exclude:false}],
        },
        // Ordinary navigation keeps sidebar queries out of the hot path for
        // large libraries. A destructive mutation that removed the current
        // folder opts in once so the deleted row cannot remain visible.
        // Re-entering the library-wide/root scopes is also the explicit
        // refresh boundary for organization changes made through another
        // window, an extension, or the test bridge. Folder-to-folder
        // navigation remains cheap for giant libraries, while returning to a
        // top-level scope cannot leave a newly-created collection hidden.
        refreshSidebar:
          options?.refreshSidebar ?? (scope === "all" || scope === "root"),
      });
      readGeneration = contentLoadGenerationRef.current;
      await read;
      if (!isCurrentNavigation()) return;
      recordNavigation(
        scope === "all"
          ? { kind: "all" }
          : scope === "root"
            ? { kind: "root" }
            : { kind: "folder", folderId: scope },
      );
    } catch (caught) {
      if (isCurrentNavigation()) setError(toMessage(caught, t("toast.readAssetsFailed"), locale));
    } finally {
      if (isCurrentNavigation()) setUiState((current) => isCurrentNavigation() ? "ready" : current);
    }
  }
  chooseFolderRef.current = chooseFolder;

  async function enterTrash() {
    await enterTrashAt(null);
  }

  async function enterTrashAt(tombstoneId: string | null) {
    if (!library) return;
    await closeAssetPreview(false);
    workspaceCanvasRef.current?.scrollTo({ top: 0, left: 0 });
    if (showTrash) {
      setTrashBrowseTombstoneId(tombstoneId);
      clearAssetSelection();
      if (!suppressNavHistoryRef.current) {
        recordNavigation({ kind: "trash", tombstoneId });
      }
      return;
    }
    setShowTrash(true);
    setTrashBrowseTombstoneId(tombstoneId);
    setShowTagManagement(false);
    setActivePluginSidebarViewId(null);
    setActiveTagId(null);
    setActiveCollectionId(null);
    setActiveSmartCollectionId(null);
    setSearchTotal(null);
    setSearchSnippets(new Map());
    resetBrowsePagination();
    setTrashedAssets([]);
    clearAssetSelection();
    setSidebarFolderScope("all");
    setAssetScope("all");
    clearDiscoveryControls();
    api?.setActiveContext(library.libraryId);
    setUiState("loading");
    try {
      await loadContent(library, "all", {
        trashMode: true,
        // Trash browse renders folder tombstone cards from the sidebar query;
        // unlike ordinary folder navigation, this transition must refresh
        // that list after a destructive mutation.
        refreshSidebar: true,
      });
      recordNavigation({ kind: "trash", tombstoneId });
    } catch (caught) {
      setError(toMessage(caught, t("toast.readTrashFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function enterTagManagement() {
    if (!library) return;
    await closeAssetPreview(false);
    closeContextMenu();
    workspaceCanvasRef.current?.scrollTo({ top: 0, left: 0 });
    setShowTagManagement(true);
    setActivePluginSidebarViewId(null);
    setShowTrash(false);
    setActiveTagId(null);
    setActiveCollectionId(null);
    setActiveSmartCollectionId(null);
    setSidebarFolderScope("all");
    setAssetScope("all");
    clearAssetSelection();
    clearDiscoveryControls();
    setSearchTotal(null);
    setSearchSnippets(new Map());
    api?.setActiveContext(library.libraryId);
    setUiState("loading");
    try {
      if (!api) return;
      const tagResult = await api.listTags({ libraryId: library.libraryId });
      if (!tagResult.ok) throw new LibraryOperationError(tagResult.error);
      setTags(tagResult.value);
    } catch (caught) {
      setError(toMessage(caught, t("toast.readTagAssetsFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function enterPluginSidebarView(viewId: string) {
    if (!library) return;
    await closeAssetPreview(false);
    closeContextMenu();
    workspaceCanvasRef.current?.scrollTo({ top: 0, left: 0 });
    setShowTrash(false);
    setShowTagManagement(false);
    setActivePluginSidebarViewId(viewId);
    setSidebarFolderScope("all");
    setAssetScope("all");
    clearAssetSelection();
    setActiveTagId(null);
    setActiveCollectionId(null);
    setActiveSmartCollectionId(null);
    clearDiscoveryControls();
    setSearchTotal(null);
    setSearchSnippets(new Map());
    api?.setActiveContext(library.libraryId);
  }

  async function handleCreateTagInManagement(name: string): Promise<boolean> {
    if (!api || !library) return false;
    const owner = metadataSession;
    if (!metadataController.isCurrent(owner)) return false;
    try {
      const result = await api.createTag({
        libraryId: library.libraryId,
        name,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (!metadataController.isCurrent(owner)) return false;
      const tagResult = await api.listTags({ libraryId: library.libraryId });
      if (!tagResult.ok) throw new LibraryOperationError(tagResult.error);
      if (!metadataController.isCurrent(owner)) return false;
      setTags(tagResult.value);
      setNotice(t("toast.tagCreated", { name }), result.value.historyEntryId);
      return true;
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return false;
      setError(toMessage(caught, t("toast.createTagFailed"), locale));
      return false;
    }
  }

  async function handleRenameTagInManagement(
    tagId: string,
    name: string,
  ): Promise<boolean> {
    if (!api || !library) return false;
    const owner = metadataSession;
    if (!metadataController.isCurrent(owner)) return false;
    try {
      const result = await api.renameTag({
        libraryId: library.libraryId,
        tagId,
        name,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (!metadataController.isCurrent(owner)) return false;
      metadataController.invalidate(owner);
      const tagResult = await api.listTags({ libraryId: library.libraryId });
      if (!tagResult.ok) throw new LibraryOperationError(tagResult.error);
      if (!metadataController.isCurrent(owner)) return false;
      setTags(tagResult.value);
      setNotice(t("toast.tagRenamed", { name }), result.value.historyEntryId);
      return true;
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return false;
      setError(toMessage(caught, t("toast.renameTagFailed"), locale));
      return false;
    }
  }

  async function handleDeleteTagsInManagement(
    tagIds: string[],
  ): Promise<boolean> {
    if (!api || !library || tagIds.length === 0) return false;
    const owner = metadataSession;
    if (!metadataController.isCurrent(owner)) return false;
    try {
      const result =
        tagIds.length === 1
          ? await api.deleteTag({
              libraryId: library.libraryId,
              tagId: tagIds[0]!,
            })
          : await api.deleteTags({ libraryId: library.libraryId, tagIds });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (!metadataController.isCurrent(owner)) return false;
      metadataController.invalidate(owner);
      const tagResult = await api.listTags({ libraryId: library.libraryId });
      if (!tagResult.ok) throw new LibraryOperationError(tagResult.error);
      if (!metadataController.isCurrent(owner)) return false;
      setTags(tagResult.value);
      setNotice(
        tagIds.length === 1
          ? t("toast.tagDeleted")
          : t("toast.tagsDeleted", { count: tagIds.length }),
        result.value.historyEntryId,
      );
      return true;
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return false;
      setError(toMessage(caught, t("toast.deleteTagFailed"), locale));
      return false;
    }
  }

  async function handleMergeTagsInManagement(
    tagIds: string[],
    name: string,
  ): Promise<boolean> {
    if (!api || !library || tagIds.length < 2 || !name.trim()) return false;
    const owner = metadataSession;
    if (!metadataController.isCurrent(owner)) return false;
    try {
      const result = await api.mergeTags({
        libraryId: library.libraryId,
        sourceTagIds: tagIds,
        name: name.trim(),
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (!metadataController.isCurrent(owner)) return false;
      metadataController.invalidate(owner);
      const tagResult = await api.listTags({ libraryId: library.libraryId });
      if (!tagResult.ok) throw new LibraryOperationError(tagResult.error);
      if (!metadataController.isCurrent(owner)) return false;
      setTags(tagResult.value);
      setNotice(t("toast.tagMerged", { name: name.trim() }), result.value.historyEntryId);
      return true;
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return false;
      setError(toMessage(caught, t("toast.mergeTagsFailed"), locale));
      return false;
    }
  }

  // Super-eaxs: tag-management AND/OR jump — leave management, scope to all
  // assets and apply the selected tag names as one OR clause (any) or one
  // clause per tag (all).
  async function handleSearchTagsFromManagement(
    tagNames: string[],
    match: "all" | "any",
  ) {
    if (!api || !library || tagNames.length === 0) return;
    const owner = metadataSessionRef.current;
    if (!metadataController.isCurrent(owner) || owner.libraryId !== library.libraryId) return;
    const generation = ++contentLoadGenerationRef.current;
    const isCurrent = () => metadataController.isCurrent(owner)
      && generation === contentLoadGenerationRef.current;
    setContentLoading((current) => isCurrent() ? true : current);
    setContentReadFailed((current) => isCurrent() ? false : current);
    await closeAssetPreview(false);
    if (!isCurrent()) return;
    closeContextMenu();
    const joined = tagNames.join(", ");
    workspaceCanvasRef.current?.scrollTo({ top: 0, left: 0 });
    setShowTrash(false);
    setShowTagManagement(false);
    setActivePluginSidebarViewId(null);
    setActiveTagId(null);
    setActiveCollectionId(null);
    setActiveSmartCollectionId(null);
    setSidebarFolderScope("all");
    setAssetScope("all");
    clearAssetSelection();
    setTagFilter(joined);
    setTagFilterMatch(match);
    setSearchOffset(0);
    api.setActiveContext(library.libraryId);
    resetBrowsePagination();
    setAssets([]);
    setUiState("loading");
    try {
      const definition = currentQueryDefinition({
        tagFilter: joined,
        tagFilterMatch: match,
      });
      const result = await api.searchAssets({
        libraryId: library.libraryId,
        query: definition.search ?? null,
        filters: definition.filters,
        sort: definition.sort,
        // Super-87pd: first window only; scrollbar jumps fetch other offsets.
        limit: BROWSE_PAGE_SIZE,
        offset: 0,
        showIgnored: showIgnoredItems,
      });
      if (!isCurrent()) return;
      if (!result.ok) throw new LibraryOperationError(result.error);
      applySearchResult(result.value, isCurrent);
      registerBrowseSearchPage(beginBrowsePage, {
        libraryId: library.libraryId,
        query: definition.search ?? null,
        filters: definition.filters,
        sort: definition.sort,
        scope: null,
        showIgnored: showIgnoredItems,
        target: "assets",
        items: result.value.items,
        total: result.value.total,
        offset: result.value.offset,
      });
    } catch (caught) {
      if (!isCurrent()) return;
      setContentReadFailed((current) => isCurrent() ? true : current);
      setError(toMessage(caught, t("toast.readTagAssetsFailed"), locale));
    } finally {
      if (isCurrent()) {
        setContentLoading((current) => isCurrent() ? false : current);
        setUiState((current) => isCurrent() ? "ready" : current);
      }
    }
  }

  async function chooseTag(tagId: string) {
    if (!api || !library) return;
    const owner = metadataSessionRef.current;
    if (!metadataController.isCurrent(owner) || owner.libraryId !== library.libraryId) return;
    const tag = tags.find((candidate) => candidate.tagId === tagId);
    if (!tag) return;
    const generation = ++contentLoadGenerationRef.current;
    const isCurrent = () => metadataController.isCurrent(owner)
      && generation === contentLoadGenerationRef.current;
    setContentLoading((current) => isCurrent() ? true : current);
    setContentReadFailed((current) => isCurrent() ? false : current);
    // Closing an absent preview is synchronous. Do not yield to a queued
    // background hydration before committing this explicit navigation.
    const closing = closeAssetPreview(false);
    if (previewAsset) await closing;
    if (!isCurrent()) return;
    closeContextMenu();
    workspaceCanvasRef.current?.scrollTo({ top: 0, left: 0 });
    setShowTrash(false);
    setShowTagManagement(false);
    setActivePluginSidebarViewId(null);
    setActiveTagId(tagId);
    setActiveCollectionId(null);
    setActiveSmartCollectionId(null);
    setSidebarFolderScope("all");
    setAssetScope("all");
    clearAssetSelection();
    setTagFilter(tag.name);
    setTagFilterMatch("any");
    setSearchOffset(0);
    api.setActiveContext(library.libraryId);
    resetBrowsePagination();
    setAssets([]);
    setUiState("loading");
    try {
      const definition = currentQueryDefinition({ tagFilter: tag.name });
      const result = await api.searchAssets({
        libraryId: library.libraryId,
        query: definition.search ?? null,
        filters: definition.filters,
        sort: definition.sort,
        // Super-87pd: first window only; scrollbar jumps fetch other offsets.
        limit: BROWSE_PAGE_SIZE,
        offset: 0,
        showIgnored: showIgnoredItems,
      });
      if (!isCurrent()) return;
      if (!result.ok) throw new LibraryOperationError(result.error);
      applySearchResult(result.value, isCurrent);
      registerBrowseSearchPage(beginBrowsePage, {
        libraryId: library.libraryId,
        query: definition.search ?? null,
        filters: definition.filters,
        sort: definition.sort,
        scope: null,
        showIgnored: showIgnoredItems,
        target: "assets",
        items: result.value.items,
        total: result.value.total,
        offset: result.value.offset,
      });
      recordNavigation({ kind: "tag", tagId });
    } catch (caught) {
      if (!isCurrent()) return;
      setContentReadFailed((current) => isCurrent() ? true : current);
      setError(toMessage(caught, t("toast.readTagAssetsFailed"), locale));
    } finally {
      if (isCurrent()) {
        setContentLoading((current) => isCurrent() ? false : current);
        setUiState((current) => isCurrent() ? "ready" : current);
      }
    }
  }

  async function assignAssetToTag(assetId: string, tagId: string) {
    if (!api || !library) return;
    const owner = metadataSession;
    if (!metadataController.isCurrent(owner)) return;
    try {
      const result = await api.assignTags({
        libraryId: library.libraryId,
        assetIds: [assetId],
        tagIds: [tagId],
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (!metadataController.isCurrent(owner)) return;
      await refreshTagAndMetadataState(assetId, owner);
      if (!metadataController.isCurrent(owner)) return;
      setNotice(t("toast.tagAdded"), result.value.historyEntryId);
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return;
      setError(toMessage(caught, t("toast.addTagFailed"), locale));
    }
  }

  async function handleRemoveTagFromAsset(tagId: string) {
    if (!api || !library || !selectedAssetId) return;
    const targetAssetId = selectedAssetId;
    const owner = metadataSession;
    if (!metadataController.isCurrent(owner)) return;
    try {
      const result = await api.removeTags({
        libraryId: library.libraryId,
        assetIds: [targetAssetId],
        tagIds: [tagId],
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (!metadataController.isCurrent(owner)) return;
      await refreshTagAndMetadataState(targetAssetId, owner);
      if (!metadataController.isCurrent(owner)) return;
      setNotice(t("toast.tagRemoved"), result.value.historyEntryId);
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return;
      setError(toMessage(caught, t("toast.removeTagFailed"), locale));
    }
  }

  async function handleCreateAndAssignTag(tagName: string) {
    if (!api || !library || !selectedAssetId || !tagName.trim()) return;
    const targetAssetId = selectedAssetId;
    const owner = metadataSession;
    if (!metadataController.isCurrent(owner)) return;
    try {
      const createResult = await api.createTag({
        libraryId: library.libraryId,
        name: tagName.trim(),
      });
      if (!createResult.ok) throw new LibraryOperationError(createResult.error);
      if (!metadataController.isCurrent(owner)) return;
      const assignResult = await api.assignTags({
        libraryId: library.libraryId,
        assetIds: [targetAssetId],
        tagIds: [createResult.value.tagId],
      });
      if (!assignResult.ok) throw new LibraryOperationError(assignResult.error);
      if (!metadataController.isCurrent(owner)) return;
      await refreshTagAndMetadataState(targetAssetId, owner);
      if (!metadataController.isCurrent(owner)) return;
      setNotice(
        t("toast.tagCreatedAssigned", { name: tagName.trim() }),
        assignResult.value.historyEntryId,
      );
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return;
      setError(toMessage(caught, t("toast.createTagFailed"), locale));
    }
  }

  // REQ-MENU-007: multi-selection path — create the tag once, then assign it
  // to the whole selection via the shared batch helper (which reports its own
  // "已为 N 项资产添加标签。" notice or a batch error).
  async function handleCreateAndAssignTagToSelection(
    tagName: string,
    assetIds: string[],
  ) {
    if (!api || !library || assetIds.length === 0 || !tagName.trim()) return;
    const owner = metadataSession;
    if (!metadataController.isCurrent(owner)) return;
    try {
      const createResult = await api.createTag({
        libraryId: library.libraryId,
        name: tagName.trim(),
      });
      if (!createResult.ok) throw new LibraryOperationError(createResult.error);
      if (!metadataController.isCurrent(owner)) return;
      await batchAssignTagToSelection(createResult.value.tagId, assetIds);
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return;
      setError(toMessage(caught, t("toast.createTagFailed"), locale));
    }
  }

  async function refreshTagAndMetadataState(assetId: string, owner = metadataSession) {
    if (!api || !owner || !metadataController.isCurrent(owner)) return;
    metadataController.invalidate(owner, [assetId]);
    const [tagResult, metadataResult] = await Promise.all([
      api.listTags({ libraryId: owner.libraryId }),
      metadataController.request(owner, assetId, "primary"),
    ]);
    if (!metadataController.isCurrent(owner)) return;
    if (!tagResult.ok) throw new LibraryOperationError(tagResult.error);
    if (!metadataResult.ok && metadataResult.error.code !== "CANCELLED") throw new LibraryOperationError(metadataResult.error);
    setTags(tagResult.value);
    // Observer callbacks publish the current epoch through the same controller.
  }

  async function refreshInspectorTagStateAfterBatch(owner = metadataSession) {
    if (!owner || !metadataController.isCurrent(owner)) return;
    const ids = selectedAssetIds.length >= 2 ? [...new Set(selectedAssetIds)]
      : selectedAssetId ? [selectedAssetId] : [];
    try {
      const results = await Promise.all(ids.map((id) => metadataController.request(owner, id, "bulk")));
      if (!metadataController.isCurrent(owner)) return;
      const failed = results.find((result) => !result.ok && result.error.code !== "CANCELLED");
      if (failed && !failed.ok) throw new LibraryOperationError(failed.error);
      if (ids.length >= 2) rebuildAndApplyMultiEdit(ids);
    } catch (caught) {
      if (metadataController.isCurrent(owner)) setError(toMessage(caught, t("toast.tagUpdatedRefreshFailed"), locale));
    }
  }

  async function handleInspectorAssignTag(tagId: string) {
    const target = resolveInspectorTagTarget(selectedAssetIds, selectedAssetId);
    if (!target) return;
    if (target.kind === "single") {
      await assignAssetToTag(target.assetId, tagId);
      return;
    }
    await batchAssignTagToSelection(tagId, target.assetIds);
    await refreshInspectorTagStateAfterBatch();
  }

  async function handleInspectorRemoveTag(tagId: string) {
    const target = resolveInspectorTagTarget(selectedAssetIds, selectedAssetId);
    if (!target) return;
    if (target.kind === "single") {
      await handleRemoveTagFromAsset(tagId);
      return;
    }
    await batchRemoveTagFromSelection(tagId, target.assetIds);
    await refreshInspectorTagStateAfterBatch();
  }

  async function handleInspectorCreateAndAssignTag(tagName: string) {
    const target = resolveInspectorTagTarget(selectedAssetIds, selectedAssetId);
    if (!target) return;
    if (target.kind === "single") {
      await handleCreateAndAssignTag(tagName);
      return;
    }
    await handleCreateAndAssignTagToSelection(tagName, target.assetIds);
    await refreshInspectorTagStateAfterBatch();
  }

  // --- Collection CRUD ---

  async function createCollection() {
    if (!api || !library) return;
    const owner = metadataSessionRef.current;
    if (!metadataController.isCurrent(owner) || owner.libraryId !== library.libraryId) return;
    const generation = contentLoadGenerationRef.current;
    const isCurrent = () => metadataController.isCurrent(owner)
      && generation === contentLoadGenerationRef.current;
    const name = collectionInputValue.trim();
    if (!name) {
      setShowCollectionInput(false);
      setCollectionInputValue("");
      setNewCollectionParentId(null);
      return;
    }
    setUiState("loading");
    try {
      const result = await api.createCollection({
        libraryId: library.libraryId,
        parentId: newCollectionParentId ?? undefined,
        name,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (!metadataController.isCurrent(owner)) return;
      if (isCurrent()) {
        setShowCollectionInput(false);
        setCollectionInputValue("");
        setNewCollectionParentId(null);
      }
      const collectionResult = await api.listCollections({
        libraryId: library.libraryId,
      });
      if (!collectionResult.ok) {
        throw new LibraryOperationError(collectionResult.error);
      }
      if (!metadataController.isCurrent(owner)) return;
      setCollections(collectionResult.value);
      // Creation should land in the new collection immediately, matching
      // folder and smart-collection creation instead of leaving the user in
      // the previous browse scope.
      if (isCurrent()) await chooseCollection(result.value.collectionId);
    } catch (caught) {
      if (isCurrent()) setError(toOrganizationMessage(caught, "collection", "create", locale));
    } finally {
      // Background hydration can supersede the navigation generation without
      // owning this loading flag. Always release it for the same library.
      if (metadataController.isCurrent(owner)) setUiState("ready");
    }
  }

  async function deleteCollection(collectionId: string) {
    if (!api || !library) return;
    const deletedCollectionIds = new Set([collectionId]);
    let foundDescendant = true;
    while (foundDescendant) {
      foundDescendant = false;
      for (const collection of collections) {
        if (
          collection.parentId &&
          deletedCollectionIds.has(collection.parentId) &&
          !deletedCollectionIds.has(collection.collectionId)
        ) {
          deletedCollectionIds.add(collection.collectionId);
          foundDescendant = true;
        }
      }
    }
    setUiState("loading");
    try {
      const result = await api.deleteCollection({
        libraryId: library.libraryId,
        collectionId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (activeCollectionId && deletedCollectionIds.has(activeCollectionId)) {
        await closeAssetPreview(false);
        setActiveCollectionId(null);
        await loadContent(library, assetScope);
      } else {
        const colResult = await api.listCollections({
          libraryId: library.libraryId,
        });
        if (!colResult.ok) throw new LibraryOperationError(colResult.error);
        setCollections(colResult.value);
      }
      setError(null);
      setNotice(t("toast.collectionDeleted"), result.value.historyEntryId);
    } catch (caught) {
      setError(toOrganizationMessage(caught, "collection", "delete", locale));
    } finally {
      setUiState("ready");
    }
  }

  async function renameCollection() {
    if (
      !api ||
      !library ||
      !renameTarget ||
      renameTarget.kind !== "collection" ||
      !renameTarget.name.trim()
    )
      return;
    setUiState("loading");
    try {
      const result = await api.updateCollection({
        libraryId: library.libraryId,
        collectionId: renameTarget.id,
        name: renameTarget.name.trim(),
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setCollections((current) =>
        current.map((collection) =>
          collection.collectionId === result.value.collectionId
            ? result.value
            : collection,
        ),
      );
      setRenameTarget(null);
      setError(null);
      setNotice(t("toast.collectionRenamed"), result.value.historyEntryId);
    } catch (caught) {
      setError(toOrganizationMessage(caught, "collection", "rename", locale));
    } finally {
      setUiState("ready");
    }
  }

  async function saveCollectionDetails() {
    if (!api || !library || !collectionEditor) return;
    const existing = collections.find(
      (collection) => collection.collectionId === collectionEditor.collectionId,
    );
    if (!existing) return;
    setUiState("loading");
    try {
      const result = await api.updateCollection({
        libraryId: library.libraryId,
        collectionId: collectionEditor.collectionId,
        ...(collectionEditor.description.trim() !== (existing.description ?? "")
          ? { description: collectionEditor.description.trim() || null }
          : {}),
        ...(collectionEditor.coverAssetId !== (existing.coverAssetId ?? "")
          ? { coverAssetId: collectionEditor.coverAssetId || null }
          : {}),
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setCollections((current) =>
        current.map((collection) =>
          collection.collectionId === result.value.collectionId
            ? result.value
            : collection,
        ),
      );
      setCollectionEditor(null);
      setNotice(t("toast.collectionDetailsUpdated"), result.value.historyEntryId);
    } catch (caught) {
      setError(toOrganizationMessage(caught, "collection", "rename", locale));
    } finally {
      setUiState("ready");
    }
  }

  async function reorderCollectionSibling(sourceId: string, targetId: string | null) {
    if (!api || !library || sourceId === targetId) return;
    const source = collections.find(
      (collection) => collection.collectionId === sourceId,
    );
    const target = collections.find(
      (collection) => collection.collectionId === targetId,
    );
    setDraggedCollectionId(null);
    const resolution = resolveCollectionDrop(collections, sourceId, targetId);
    if (resolution.kind === "reject") {
      return;
    }
    if (resolution.kind === "move") {
      setUiState("loading");
      try {
        const position = (collectionTree.get(resolution.parentId) ?? []).reduce((max, item) => Math.max(max, item.position), -1) + 1;
        const updated = await api.updateCollection({ libraryId: library.libraryId, collectionId: sourceId, parentId: resolution.parentId, position });
        if (!updated.ok) throw new LibraryOperationError(updated.error);
        const result = await api.listCollections({ libraryId: library.libraryId });
        if (!result.ok) throw new LibraryOperationError(result.error);
        setCollections(result.value);
        setNotice(t("toast.collectionOrderUpdated"), updated.value.historyEntryId);
      } catch (caught) {
        setError(toMessage(caught, t("toast.collectionReorderFailed"), locale));
      } finally { setUiState("ready"); }
      return;
    }
    if (!source || !target) return;
    const siblings = [...(collectionTree.get(source.parentId) ?? [])];
    const sourceIndex = siblings.findIndex(
      (collection) => collection.collectionId === sourceId,
    );
    const targetIndex = siblings.findIndex(
      (collection) => collection.collectionId === targetId,
    );
    const [moved] = siblings.splice(sourceIndex, 1);
    if (!moved) return;
    siblings.splice(targetIndex, 0, moved);
    setUiState("loading");
    try {
      const reordered = await api.reorderCollections({
        libraryId: library.libraryId,
        orderedCollectionIds: siblings.map(
          (collection) => collection.collectionId,
        ),
      });
      if (!reordered.ok) throw new LibraryOperationError(reordered.error);
      const result = await api.listCollections({
        libraryId: library.libraryId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setCollections(result.value);
      setNotice(t("toast.collectionOrderUpdated"), reordered.value.historyEntryId);
    } catch (caught) {
      setError(toMessage(caught, t("toast.collectionReorderFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function reorderCollectionMember(sourceId: string, targetId: string) {
    if (!api || !library || !activeCollectionId || sourceId === targetId)
      return;
    setDraggedMemberId(null);
    setUiState("loading");
    try {
      const members = await api.listCollectionAssets({
        libraryId: library.libraryId,
        collectionId: activeCollectionId,
        recursive: false,
      });
      if (!members.ok) throw new LibraryOperationError(members.error);
      const orderedIds = members.value.map((asset) => asset.assetId);
      const sourceIndex = orderedIds.indexOf(sourceId);
      const targetIndex = orderedIds.indexOf(targetId);
      if (sourceIndex < 0 || targetIndex < 0)
        throw new Error(t("toast.collectionMemberDirectOnly"));
      const [moved] = orderedIds.splice(sourceIndex, 1);
      if (!moved) return;
      orderedIds.splice(targetIndex, 0, moved);
      const result = await api.reorderCollectionAssets({
        libraryId: library.libraryId,
        collectionId: activeCollectionId,
        orderedAssetIds: orderedIds,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setAssets((current) => {
        const next = [...current];
        const currentSourceIndex = next.findIndex(
          (asset) => asset.assetId === sourceId,
        );
        const currentTargetIndex = next.findIndex(
          (asset) => asset.assetId === targetId,
        );
        if (currentSourceIndex < 0 || currentTargetIndex < 0) return current;
        const [currentMoved] = next.splice(currentSourceIndex, 1);
        if (!currentMoved) return current;
        next.splice(currentTargetIndex, 0, currentMoved);
        return next;
      });
      setNotice(t("toast.collectionMemberOrderUpdated"), result.value.historyEntryId);
    } catch (caught) {
      setError(toMessage(caught, t("toast.collectionMemberReorderFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function chooseCollection(
    collectionId: string,
    recursive = collectionRecursive,
    sourceFolderId: string | null = null,
  ) {
    if (!api || !library) return;
    const owner = metadataSessionRef.current;
    if (!metadataController.isCurrent(owner) || owner.libraryId !== library.libraryId) return;
    const generation = ++contentLoadGenerationRef.current;
    const isCurrent = () => metadataController.isCurrent(owner)
      && generation === contentLoadGenerationRef.current;
    setContentLoading((current) => isCurrent() ? true : current);
    setContentReadFailed((current) => isCurrent() ? false : current);
    await closeAssetPreview(false);
    if (!isCurrent()) return;
    closeContextMenu();
    workspaceCanvasRef.current?.scrollTo({ top: 0, left: 0 });
    setShowTrash(false);
    setShowTagManagement(false);
    setActivePluginSidebarViewId(null);
    setActiveCollectionId(collectionId);
    setCollectionSourceFolderId(sourceFolderId);
    // Collections have no physical destination directory. Prevent a later
    // external drop from inheriting the last managed-folder browsing scope.
    managedImportTargetFolderIdRef.current = undefined;
    setActiveTagId(null);
    setActiveSmartCollectionId(null);
    setSidebarFolderScope("all");
    setAssetScope("all");
    clearAssetSelection();
    clearDiscoveryControls();
    api?.setActiveContext(library.libraryId);
    resetBrowsePagination();
    setAssets([]);
    setUiState("loading");
    try {
      const result = await api.searchAssets({
        libraryId: library.libraryId,
        query: null,
        scope: {
          kind: "collection",
          collectionId,
          recursive,
          ...(sourceFolderId ? { sourceFolderId } : {}),
        },
        // Super-87pd: first window only; scrollbar jumps fetch other offsets.
        limit: BROWSE_PAGE_SIZE,
        offset: 0,
        showIgnored: showIgnoredItems,
      });
      if (!isCurrent()) return;
      if (!result.ok) throw new LibraryOperationError(result.error);
      applySearchResult(result.value, isCurrent);
      registerBrowseSearchPage(beginBrowsePage, {
        libraryId: library.libraryId,
        query: null,
        scope: {
          kind: "collection",
          collectionId,
          recursive,
          ...(sourceFolderId ? { sourceFolderId } : {}),
        },
        sort: null,
        filters: null,
        showIgnored: showIgnoredItems,
        target: "assets",
        items: result.value.items,
        total: result.value.total,
        offset: result.value.offset,
      });
      recordNavigation({
        kind: "collection",
        collectionId,
        recursive,
      });
    } catch (caught) {
      if (!isCurrent()) return;
      setContentReadFailed((current) => isCurrent() ? true : current);
      setError(toMessage(caught, t("toast.readCollectionFailed"), locale));
    } finally {
      if (isCurrent()) {
        setContentLoading((current) => isCurrent() ? false : current);
        setUiState((current) => isCurrent() ? "ready" : current);
      }
    }
  }

  async function addAssetToCollection(assetId: string, collectionId: string) {
    if (!api || !library) return;
    try {
      const result = await api.addCollectionAssets({
        libraryId: library.libraryId,
        collectionId,
        assetIds: [assetId],
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      const collectionResult = await api.listCollections({
        libraryId: library.libraryId,
      });
      if (collectionResult.ok) setCollections(collectionResult.value);
      setNotice(t("toast.addedToCollection"), result.value.historyEntryId);
    } catch (caught) {
      setError(toMessage(caught, t("toast.addToCollectionFailed"), locale));
    }
  }

  const loadCollectionMemberships = useCallback(
    async (assetIds: string[]) => {
      if (!api || !library || assetIds.length === 0) return [];
      const result = await api.listAssetCollectionMemberships({
        libraryId: library.libraryId,
        assetIds,
      });
      if (!result.ok) return [];
      return result.value;
    },
    [api, library],
  );

  async function removeAssetFromCollection(
    assetId: string,
    collectionId: string,
  ) {
    if (!api || !library) return;
    setUiState("loading");
    try {
      const directMembers = await api.listCollectionAssets({
        libraryId: library.libraryId,
        collectionId,
        recursive: false,
      });
      if (!directMembers.ok)
        throw new LibraryOperationError(directMembers.error);
      if (!directMembers.value.some((asset) => asset.assetId === assetId)) {
        setError(t("toast.removeFromChildCollection"));
        return;
      }
      const result = await api.removeCollectionAssets({
        libraryId: library.libraryId,
        collectionId,
        assetIds: [assetId],
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      const collectionResult = await api.listCollections({
        libraryId: library.libraryId,
      });
      if (!collectionResult.ok)
        throw new LibraryOperationError(collectionResult.error);
      setCollections(collectionResult.value);
      // CU-B1: refresh the *current* browse scope — do not force a collection search
      // when the user is still on All assets / a folder (that emptied the grid).
      if (activeCollectionId === collectionId) {
        await chooseCollection(collectionId);
      } else {
        await reloadCurrentContent();
      }
      clearAssetSelection();
      setError(null);
      setNotice(t("toast.removedFromCollection"), result.value.historyEntryId);
    } catch (caught) {
      setError(toOrganizationMessage(caught, "collection", "removeAsset", locale));
    } finally {
      setUiState("ready");
    }
  }

  function currentQueryDefinition(
    overrides: {
      tagFilter?: string;
      tagFilterMatch?: "any" | "all";
      searchValue?: string | null;
      colorFilter?: string | null;
      excludeColorFilter?: boolean;
      sortField?: SortDefinition["field"];
      sortOrder?: SortDefinition["order"];
      filtersSnapshot?: QueryFilterSnapshot;
    } = {},
  ): SearchDefinition {
    const filtersState = overrides.filtersSnapshot ?? {
      formatFilter,
      excludeFormatFilter,
      tagFilter,
      excludeTagFilter,
      tagFilterMatch,
      ratingFilter,
      excludeRatingFilter,
      favoriteFilter,
      sourceUrlFilter,
      availabilityFilter,
      excludeAvailabilityFilter,
      analysisStatusFilter,
      generationStatusFilter,
      widthRange,
      heightRange,
      aspectRatioRange,
      longEdgeRange,
      durationRange,
    };
    const filters: FilterClause[] = [];
    // Keep compact tokens (notably `text`) across the Renderer → Main → Worker
    // boundary. The Worker expands them only while assembling the SQL query.
    const formats = normalizeFormatFilterTokens(
      filtersState.formatFilter
        .split(",")
        .map((value) => value.trim().replace(/^\./, ""))
        .filter(Boolean),
    );
    const selectedTags = (overrides.tagFilter ?? filtersState.tagFilter)
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const ratings = filtersState.ratingFilter
      .split(",")
      .map((value) => value.trim())
      .filter((value) => /^[0-5]$/.test(value));
    const effectiveColorFilter = overrides.colorFilter === undefined
      ? colorFilter
      : overrides.colorFilter ?? "";
    const colors = effectiveColorFilter
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (colors.length > 0)
      filters.push({
        field: "color",
        values: colors,
        exclude: overrides.excludeColorFilter ?? excludeColorFilter,
      });
    if (formats.length > 0)
      filters.push({
        field: "format",
        values: formats,
        exclude: filtersState.excludeFormatFilter,
      });
    if (selectedTags.length > 0) {
      const matchAll =
        (overrides.tagFilterMatch ?? filtersState.tagFilterMatch) === "all" &&
        selectedTags.length > 1;
      // AND semantics ("包含 N 个标签"): one clause per tag — separate
      // clauses are ANDed, values within a clause are ORed.
      if (matchAll) {
        for (const tag of selectedTags) {
          filters.push({
            field: "tag",
            values: [tag],
            exclude: filtersState.excludeTagFilter,
          });
        }
      } else {
        filters.push({
          field: "tag",
          values: selectedTags,
          exclude: filtersState.excludeTagFilter,
        });
      }
    }
    if (ratings.length > 0)
      filters.push({
        field: "rating",
        values: ratings,
        exclude: filtersState.excludeRatingFilter,
      });
    if (filtersState.favoriteFilter !== "any")
      filters.push({
        field: "favorite",
        values: [],
        exclude: filtersState.favoriteFilter === "no",
      });
    if (filtersState.sourceUrlFilter !== "any")
      filters.push({
        field: "source_url",
        values: [],
        exclude: filtersState.sourceUrlFilter === "no",
      });
    if (filtersState.availabilityFilter !== "any")
      filters.push({
        field: "availability",
        values: [filtersState.availabilityFilter],
        exclude: filtersState.excludeAvailabilityFilter,
      });
    if (filtersState.analysisStatusFilter !== "any")
      filters.push({
        field: "analysis_status",
        values: [filtersState.analysisStatusFilter],
        exclude: false,
      });
    if (filtersState.generationStatusFilter && filtersState.generationStatusFilter !== "any") filters.push({field:"generation_status", values:[filtersState.generationStatusFilter], exclude:false});
    const technicalRanges: Array<{
      field: "width" | "height" | "aspect_ratio" | "duration_ms" | "long_edge";
      input: { min: string; max: string; exclude: boolean };
      scale?: number;
      integer?: boolean;
    }> = [
      { field: "width", input: filtersState.widthRange },
      { field: "height", input: filtersState.heightRange },
      { field: "long_edge", input: filtersState.longEdgeRange },
      { field: "duration_ms", input: filtersState.durationRange, scale: 1_000 },
    ];
    const aspectInputs =
      overrides.filtersSnapshot
        ? (
          filtersState.aspectRatioRange.min || filtersState.aspectRatioRange.max
            ? [{
              min: filtersState.aspectRatioRange.min,
              max: filtersState.aspectRatioRange.max,
            }]
            : []
        )
        : aspectRatioRanges.length > 0
          ? aspectRatioRanges
          : aspectRatioRange.min || aspectRatioRange.max
            ? [{ min: aspectRatioRange.min, max: aspectRatioRange.max }]
            : [];
    const aspectExclude = overrides.filtersSnapshot
      ? filtersState.aspectRatioRange.exclude
      : aspectRatioRange.exclude;
    const aspectParsed = aspectInputs
      .map((input) => parseNumericRange(input.min, input.max, 1, false))
      .filter((range): range is NonNullable<typeof range> => range !== null);
    if (aspectParsed.length > 0) {
      filters.push({
        field: "aspect_ratio",
        ranges: aspectParsed,
        exclude: aspectExclude,
      });
    }
    for (const { field, input, scale = 1, integer = true } of technicalRanges) {
      const range = parseNumericRange(input.min, input.max, scale, integer);
      if (range)
        filters.push({ field, ranges: [range], exclude: input.exclude });
    }
    return {
      ...((overrides.searchValue === undefined
        ? searchValue
        : overrides.searchValue ?? "").trim()
        ? {
            search: parseSearchExpression(
              overrides.searchValue === undefined
                ? searchValue
                : overrides.searchValue ?? "",
            ),
          }
        : {}),
      ...(filters.length > 0 ? { filters } : {}),
      sort: {
        field: overrides.sortField ?? sortField,
        order: overrides.sortOrder ?? sortOrder,
      },
    };
  }

  function applySearchResult(
    result: {
      items: AssetSummary[];
      total: number;
      offset: number;
      snippets?: Array<{ assetId: string; text: string }>;
    },
    isCurrent: () => boolean = () => true,
  ) {
    // Super-87pd: canvas slots come from beginPage. Replacing the list with
    // the first window here would collapse the scrollbar to 100 items.
    setSearchTotal((current) => isCurrent() ? result.total : current);
    setSearchOffset((current) => isCurrent() ? result.offset + result.items.length : current);
    setSearchSnippets((current) => isCurrent()
      ? new Map(
        (result.snippets ?? []).map(
          (snippet) => [snippet.assetId, snippet.text] as const,
        ),
      ) : current,
    );
  }

  function currentSearchScope(): SearchScope | undefined {
    if (activeCollectionId)
      return {
        kind: "collection",
        collectionId: activeCollectionId,
        recursive: collectionRecursive,
        ...(collectionSourceFolderId ? { sourceFolderId: collectionSourceFolderId } : {}),
      };
    if (assetScope === "root")
      return { kind: "folder", folderId: null, recursive: false };
    if (assetScope !== "all")
      // REQ-FOLDER-009 / REQ-FILTER-012: folder search follows the same switch.
      return {
        kind: "folder",
        folderId: assetScope,
        recursive: folderRecursive,
      };
    return undefined;
  }

  async function reloadCurrentContent(options?: { awaitHydration?: boolean }) {
    if (!library) return;
    if (activeSmartCollectionId) {
      const collection = smartCollections.find(
        (item) => item.collectionId === activeSmartCollectionId,
      );
      if (!collection) return;
      if (hasConfiguredSmartCollectionQuery(collection.queryDefinition)) {
        // Background events refresh results, not navigation. Re-entering the
        // collection closes the viewer and clears selection/discovery state.
        await refreshSmartCollectionResults(activeSmartCollectionId);
        return;
      }
      // A draft uses the current discovery controls until its rule is saved.
      // An empty draft must remain empty instead of displaying every asset.
      if (!hasMeaningfulSmartCollectionCondition(currentQueryDefinition())) return;
    }
    if (showTrash) {
      await loadContent(library, "all", {
        trashMode: true,
        searchScope: { kind: "trash" },
        awaitHydration: options?.awaitHydration,
      });
      return;
    }
    const activeTagName = activeTagId
      ? tags.find((tag) => tag.tagId === activeTagId)?.name
      : undefined;
    const discovery = activeTagName
      ? currentQueryDefinition({ tagFilter: activeTagName })
      : currentQueryDefinition();
    await loadContent(library, assetScope, {
      discovery,
      searchScope: currentSearchScope(),
      awaitHydration: options?.awaitHydration,
    });
  }

  // Super-关联刷新: asset/folder deletions must clear cards immediately
  // instead of waiting for a full searchAssets round trip (~10s on large
  // libraries). Remove ids locally, adjust scope counts, and quietly
  // re-reconcile once in the background (derived sidebar/folder data stays
  // fresh without blocking the user).
  const deferredReconcileTimerRef = useRef<number | undefined>(undefined);
  const applyLocalAssetRemoval = useCallback(
    (assetIds: string[], options?: { removedCount?: number }) => {
      const owner = metadataSessionRef.current;
      const removed = new Set(assetIds);
      const removedCount = options?.removedCount ?? assetIds.length;
      setAssets((current) => removeAssetIdsLocally(current, removed));
      setTrashedAssets((current) => removeAssetIdsLocally(current, removed));
      setSearchTotal((current) => decrementScopeCount(current, removedCount));
      setAllAssetCount((current) => Math.max(0, current - removedCount));
      // Super-关联刷新: fold the deletion into the pagination bookkeeping so
      // an in-flight append cannot resurrect the removed rows.
      removeLocallyFromBrowse(assetIds, removedCount);
      if (deferredReconcileTimerRef.current !== undefined) {
        window.clearTimeout(deferredReconcileTimerRef.current);
      }
      deferredReconcileTimerRef.current = window.setTimeout(() => {
        deferredReconcileTimerRef.current = undefined;
        if (!metadataController.isCurrent(owner)) return;
        const background = backgroundContentRefreshRef.current;
        if (background?.owner !== owner) return;
        // Keep the user's scroll position across the silent reconcile — a
        // replaced first page must not yank the canvas to the bottom.
        const canvas = workspaceCanvasRef.current;
        const scrollTopBefore = canvas?.scrollTop ?? 0;
        const read = background.request(undefined, { reportError: false });
        if (!read) return;
        void read
          .catch(() => undefined)
          .finally(() => {
            const nextCanvas = workspaceCanvasRef.current;
            if (metadataController.isCurrent(owner) && nextCanvas && nextCanvas === canvas
              && nextCanvas.scrollTop !== scrollTopBefore) {
              nextCanvas.scrollTo({ top: scrollTopBefore });
            }
          });
      }, 1500);
    },
    [metadataController, removeLocallyFromBrowse],
  );

  function openInlineCollectionRename(collectionId: string, currentName: string) {
    setShowCollectionInput(false);
    setCollectionInputValue("");
    setNewCollectionParentId(null);
    setRenameTarget(null);
    setInlineCollectionRename({ collectionId, value: currentName });
  }

  function cancelInlineCollectionRename() {
    setInlineCollectionRename(null);
  }

  async function commitInlineCollectionRename() {
    const session = inlineCollectionRename;
    if (!session) return;
    const name = session.value.trim();
    if (!name) {
      setInlineCollectionRename(null);
      return;
    }
    if (!api || !library) return;
    try {
      const result = await api.updateCollection({
        libraryId: library.libraryId,
        collectionId: session.collectionId,
        name,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setCollections((current) =>
        current.map((collection) =>
          collection.collectionId === result.value.collectionId
            ? result.value
            : collection,
        ),
      );
      setInlineCollectionRename(null);
      setError(null);
      setNotice(t("toast.collectionRenamed"), result.value.historyEntryId);
    } catch (caught) {
      // Blur and pointer-down both commit the inline row. Closing a failed
      // session here prevents the same stale request from reporting forever.
      setInlineCollectionRename(null);
      setError(toOrganizationMessage(caught, "collection", "rename", locale));
    }
  }

  function requestDeleteCollection(collectionId: string, name: string) {
    const collection = collections.find(
      (candidate) => candidate.collectionId === collectionId,
    );
    const hasContents =
      (collection?.assetCount ?? 0) > 0 ||
      (collection?.childCollectionCount ?? 0) > 0;
    if (
      hasContents &&
      !window.confirm(
        t("command.collection.deleteConfirm", { name }),
      )
    ) {
      return;
    }
    void deleteCollection(collectionId);
  }

  function requestTrashManagedFolder(folderId: string, name: string) {
    void trashManagedFolder(folderId, name);
  }

  async function refreshCollectionSummaries() {
    if (!api || !library) return;
    const result = await api.listCollections({ libraryId: library.libraryId });
    if (result.ok) setCollections(result.value);
  }

  async function createSelectedImageSequence() {
    if (!api || !library || !imageSequenceDialog) return;
    setImageSequenceDialog((current) =>
      current ? { ...current, submitting: true, error: null } : current,
    );
    const result = await api.createImageSequence({
      libraryId: library.libraryId,
      assetIds: imageSequenceDialog.assetIds,
      fps: imageSequenceDialog.fps,
    });
    if (!result.ok) {
      setImageSequenceDialog((current) =>
        current
          ? { ...current, submitting: false, error: result.error.message }
          : current,
      );
      return;
    }
    setImageSequenceDialog(null);
    clearAssetSelection();
    await reloadCurrentContent();
    setSelectedAssetIds([result.value.assetId]);
  }

  async function updateImageSequenceFps() {
    if (
      !api ||
      !library ||
      !imageSequenceDialog ||
      imageSequenceDialog.mode !== "update" ||
      !imageSequenceDialog.sequenceId
    ) {
      return;
    }
    setImageSequenceDialog((current) =>
      current ? { ...current, submitting: true, error: null } : current,
    );
    const result = await api.setImageSequenceFps({
      libraryId: library.libraryId,
      sequenceId: imageSequenceDialog.sequenceId,
      fps: imageSequenceDialog.fps,
    });
    if (!result.ok) {
      setImageSequenceDialog((current) =>
        current
          ? { ...current, submitting: false, error: result.error.message }
          : current,
      );
      return;
    }
    setImageSequenceDialog(null);
    await reloadCurrentContent();
  }

  async function dissolveSelectedImageSequence(sequenceId: string) {
    if (!api || !library) return;
    const result = await api.dissolveImageSequence({
      libraryId: library.libraryId,
      sequenceId,
    });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    clearAssetSelection();
    await reloadCurrentContent();
  }

  async function dissolveSelectedImageSequences(sequenceIds: string[]) {
    if (!api || !library || sequenceIds.length === 0) return;
    const result = await api.dissolveImageSequences({
      libraryId: library.libraryId,
      sequenceIds,
    });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    clearAssetSelection();
    await reloadCurrentContent();
  }
  useLayoutEffect(() => {
    reloadCurrentContentRef.current = reloadCurrentContent;
  });
  const appliedLinkedVisibilityRef = useRef(hideMissingLinked);
  useEffect(() => {
    if (appliedLinkedVisibilityRef.current === hideMissingLinked) return;
    appliedLinkedVisibilityRef.current = hideMissingLinked;
    if (!library) return;
    // This is a reversible display change, not a library mutation. Re-query
    // the current scope and its sidebar so turning it off restores old rows.
    void reloadCurrentContentRef.current().catch(caught => {
      setError(toMessage(caught, t('toast.diskChangedRefreshFailed'), locale));
    });
  }, [hideMissingLinked, library, locale, setError, t]);

  async function refreshAfterAutomationScript() {
    const owner = metadataSession;
    if (!metadataController.isCurrent(owner)) return;
    metadataController.invalidate(owner);
    try {
      // A script may issue hundreds of write commands. Refresh once after the
      // execution settles so cards retain the current browse scope/selection
      // and Inspector reflects committed metadata without a reload per batch.
      await reloadCurrentContent();
      if (!metadataController.isCurrent(owner)) return;
      const selected = selectedAssetIdRef.current;
      if (selected) await refreshTagAndMetadataState(selected, owner);
    } catch (caught) {
      if (metadataController.isCurrent(owner)) setError(toMessage(caught, t("toast.diskChangedRefreshFailed"), locale));
    }
  }

  /** Release source-backed preview streams before filesystem deletion. */
  const releaseAssetPreviewsBeforeDiskDelete = useCallback(async () => {
    await closeAssetPreview(false);
    clearAssetSelection();
    await new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => resolve());
      });
    });
  }, [closeAssetPreview, clearAssetSelection]);

  const {
    batchAssignTagToSelection,
    batchRemoveTagFromSelection,
    batchAddSelectionToCollection,
    batchRemoveSelectionFromCollection,
    trashManagedAssets,
    trashLinkedAssets,
    deleteManagedAssetsFromDisk,
    copyManagedSelectionToLinked,
  } = useBatchActions({
    api: api ?? null,
    library,
    metadataController,
    metadataSession,
    setUiState,
    setTags,
    setCollections,
    setNotice,
    setError,
    reloadCurrentContent,
    applyLocalAssetRemoval,
    chooseTag,
    chooseCollection,
    clearAssetSelection,
    activeTagId,
    activeCollectionId,
  });

  const removeDeletedManagedFoldersFromSidebar = useCallback(
    (deletedFolderIds: readonly string[]) => {
      setFolders((current) => {
        const removed = new Set(deletedFolderIds);
        let changed = true;
        while (changed) {
          changed = false;
          for (const folder of current) {
            if (
              folder.parentFolderId !== null &&
              removed.has(folder.parentFolderId) &&
              !removed.has(folder.folderId)
            ) {
              removed.add(folder.folderId);
              changed = true;
            }
          }
        }
        return current.filter((folder) => !removed.has(folder.folderId));
      });
    },
    [],
  );

  const {
    trashManagedFolder,
    openDiskDelete,
    removeLinkedFolder,
    trashLinkedFolderSubtree,
  } = useFolderDeleteActions({
    api: api ?? null,
    libraryId: library?.libraryId ?? null,
    locale,
    assetScope,
    folders,
    setNotice,
    setError,
    setUiState,
    closePreview: releaseAssetPreviewsBeforeDiskDelete,
    reloadCurrentContent,
    onManagedFoldersTrashed: removeDeletedManagedFoldersFromSidebar,
    onDeletedCurrentScope: () => {
      void chooseFolder("root", { refreshSidebar: true });
      void refreshCollectionSummaries();
    },
  });

  const {
    handleOpenExternal,
    handleRevealInFolder,
    handleCopyFilePath,
    handleCopyAssetFiles,
    handleOpenFolderInFileManager,
    handleCopyFolderPath,
    handleCopyFolder,
  } = useShellFileActions({
    api: api ?? null,
    library,
    setError,
    setNotice,
  });

  const browsePasteDestination = resolveBrowsePasteDestination({
    libraryOpen: Boolean(library),
    showTrash,
    showTagManagement,
    showPluginSidebarView,
    assetScope,
    selectedFolderId,
  });

  const { pasteIntoFolder, cloneFolder } =
    useFolderOrganizeActions({
      api: api ?? null,
      libraryId: library?.libraryId ?? null,
      locale,
      setNotice,
      setError,
      setUiState,
      reloadCurrentContent,
      onPasteConflict: (plan) => {
        presentImportConflicts(plan);
      },
      onPasteSequenceOffer: (offer) => {
        setImageSequenceImportOffer(offer);
      },
      onPasteCompleted: (completion) => revealAfterImportRef.current(completion),
    });

  const osClipboardPasteAtRef = useRef(0);
  const pasteOsClipboardFiles = useCallback(
    (folderId: string | null) => {
      const now = Date.now();
      if (now - osClipboardPasteAtRef.current < 400) return;
      osClipboardPasteAtRef.current = now;
      void pasteIntoFolder(folderId);
    },
    [pasteIntoFolder],
  );

  const {
    handleAssetsDroppedOnFolder,
    handleAssetsDroppedOnCollection,
    handleAssetsDroppedOnTrash,
  } = useAssetDragDropHandlers({
    api: api ?? null,
    library,
    assets,
    assetScope,
    setNotice,
    setError,
    setUiState,
    clearAssetSelection,
    trashManagedAssets,
    reloadCurrentContentRef,
    setCollections,
  });

  const resolveManagedAssetDrop = useCallback(
    async (files: File[]): Promise<string[]> => {
      if (!api || !library) return [];
      const result = await api.resolveManagedAssetDrop({
        libraryId: library.libraryId,
        files,
      });
      return result.ok ? result.value.assetIds : [];
    },
    [api, library],
  );

  const {
    handleFoldersDroppedOnFolder,
    handleFoldersDroppedOnTrash,
  } = useFolderDragDropHandlers({
    api: api ?? null,
    libraryId: library?.libraryId ?? null,
    assetScope,
    folders,
    setNotice,
    setError,
    setUiState,
    reloadCurrentContent,
    onManagedFoldersTrashed: removeDeletedManagedFoldersFromSidebar,
    onDeletedCurrentScope: async () => {
      await chooseFolder("root", { refreshSidebar: true });
    },
  });

  const {
    externalDropActive,
    pasteClipboardImage,
    importDroppedFiles,
    handleExternalDragEnter,
    handleExternalDragLeave,
    handleExternalDragOver,
    handleExternalDrop,
    handleTargetExternalDragOver,
    handleTargetExternalDrop,
    createFolderCardDropHandlers,
  } = useExternalImportHandlers({
    api: api ?? null,
    library,
    busy,
    activeCollectionId,
    autoDetectImageSequences: imageSequencePrefs.autoDetectOnImport,
    previewBlocksDrop: Boolean(previewAsset),
    managedImportTargetFolderIdRef,
    reloadCurrentContent,
    reloadCurrentContentRef,
    onImportCompleted: (completion) => revealAfterImportRef.current(completion),
    setUiState,
    setError,
    setNotice,
    setConflicts: (plan) => {
      if (plan === null) clearImportConflictsUi();
      else presentImportConflicts(plan);
    },
    setImageSequenceImportOffer,
    onFoldersDroppedOnFolder: handleFoldersDroppedOnFolder,
    getManagedAssetDragIds,
    onResolveManagedAssetDrop: resolveManagedAssetDrop,
    onAssetsDroppedOnFolder: (folderId, assetIds, mode) =>
      handleAssetsDroppedOnFolder(folderId, assetIds, mode),
  });

  const {
    assetRenameDialog,
    openAssetRename,
    changeAssetRenameValue,
    cancelAssetRename,
    submitAssetRename,
  } = useAssetRename({
    api: api ?? null,
    library,
    visibleAssets,
    reloadCurrentContent,
    setNotice,
    setSelectedAssetId,
    setSelectedAssetIds,
  });

  const {
    inlineFolderEdit,
    openInlineFolderCreate,
    openInlineFolderRename,
    changeInlineFolderEdit,
    cancelInlineFolderEdit,
    commitInlineFolderEdit,
  } = useInlineFolderEdit({
    api: api ?? null,
    library,
    setNotice,
    reloadCurrentContent,
    isLinkedFolderId: (folderId) =>
      parseLinkedVirtualFolderId(folderId) !== null ||
      linkedFolders.some((folder) => folder.folderId === folderId),
    onRenameSuccess: async (newFolderId, previousFolderId) => {
      if (assetScope !== previousFolderId) return false;
      // Renaming the folder currently being browsed navigates to the same
      // scope with the same id.  Folder navigation normally skips the sidebar
      // query for performance, but here that would immediately put the old
      // name back after the success notice.  Refresh the folder tree as part
      // of this mutation so the sidebar settles in the same render cycle.
      await chooseFolder(newFolderId, { refreshSidebar: true });
      return true;
    },
  });

  const reloadSmartCollections = useCallback(async () => {
    if (!api || !library) return;
    const listResult = await api.listSmartCollections({
      libraryId: library.libraryId,
    });
    if (listResult.ok) setSmartCollections(listResult.value);
  }, [api, library]);

  async function createAiTemporarySmartCollection(naturalQuery: string) {
    if (!api || !library) return;
    if (!aiHasKey) {
      setError(t("command.reason.aiNotConfigured"));
      return;
    }
    setAiSmartSearchPlanning(true);
    try {
      const planned = await api.planAiSearch({ naturalQuery });
      if (!planned.ok) {
        setError(
          toMessage(
            planned.error,
            "AI 素材查找失败：模型没有返回完整的检索条件。请重试，或在 AI 设置中选择支持 JSON 输出的模型。",
            locale,
          ),
        );
        return;
      }
      const queryDefinition = aiSearchPlanToDefinition(planned.value.plan, {
        analyzedOnly: true,
      });
      const collection = await api.createSmartCollection({
        libraryId: library.libraryId,
        name: `AI 搜索 · ${naturalQuery.trim().slice(0, 48)}`,
        queryDefinitionJson: JSON.stringify(queryDefinition),
      });
      if (!collection.ok) {
        setError(toMessage(collection.error, t("toast.smartCollectionSaveFailed"), locale));
        return;
      }
      setAiSmartSearchPlan(planned.value.plan);
      setAiSmartTemporaryCollection(collection.value);
      setSmartCollections((current) => [
        ...current.filter((item) => item.collectionId !== collection.value.collectionId),
        collection.value,
      ]);
    } catch (caught) {
      setError(
        toMessage(
          caught,
          "AI 素材查找失败：请检查模型连接和 JSON 输出支持后重试。",
          locale,
        ),
      );
    } finally {
      setAiSmartSearchPlanning(false);
    }
  }

  async function discardAiTemporarySmartCollection() {
    if (!api || !library || !aiSmartTemporaryCollection) return;
    const collectionId = aiSmartTemporaryCollection.collectionId;
    const result = await api.deleteSmartCollection({
      libraryId: library.libraryId,
      collectionId,
    });
    if (!result.ok) {
      setError(toMessage(result.error, t("toast.smartCollectionDeleteFailed"), locale));
      return;
    }
    setSmartCollections((current) => current.filter((item) => item.collectionId !== collectionId));
    setAiSmartTemporaryCollection(null);
    setAiSmartSearchPlan(null);
    setNotice("已丢弃临时智能合集。");
  }

  function keepAiTemporarySmartCollection() {
    if (!aiSmartTemporaryCollection) return;
    const collectionId = aiSmartTemporaryCollection.collectionId;
    setAiSmartTemporaryCollection(null);
    setAiSmartSearchPlan(null);
    setAiSmartSearchOpen(false);
    setNotice("已保留 AI 创建的智能合集。");
    void chooseSmartCollection(collectionId);
  }

  const {
    inlineSmartCollectionEdit,
    openInlineSmartCollectionCreate,
    changeInlineSmartCollectionEdit,
    cancelInlineSmartCollectionEdit,
    commitInlineSmartCollectionEdit,
  } = useInlineSmartCollectionEdit({
    api: api ?? null,
    library,
    getQueryDefinition: () => currentQueryDefinition(),
    setNotice,
    reloadSmartCollections,
    onCreated: () => {
      // Keep the current surface interactive: it is where the user chooses
      // the rule for a newly-created draft.  A modal and a draft navigation
      // previously hid those filters and then cleared them.
      setNotice(t("toast.smartCollectionCreatedConfigure"));
    },
  });

  const resolveManagedFolderName = useCallback(
    (folderId: string) => {
      const managed = folders.find((folder) => folder.folderId === folderId)?.name;
      if (managed !== undefined) return managed;
      const linkedRoot = linkedFolders.find(
        (folder) => folder.folderId === folderId,
      )?.displayName;
      if (linkedRoot !== undefined) return linkedRoot;
      const virtual = parseLinkedVirtualFolderId(folderId);
      if (virtual) return linkedDirectoryName(virtual.relativePath) || undefined;
      return undefined;
    },
    [folders, linkedFolders],
  );

  function requestTrashFolder(folderId: string, name: string) {
    const virtual = parseLinkedVirtualFolderId(folderId);
    if (virtual) {
      void trashLinkedFolderSubtree(
        virtual.linkedFolderId,
        virtual.relativePath,
        name,
      );
      return;
    }
    if (linkedFolders.some((folder) => folder.folderId === folderId)) {
      void trashLinkedFolderSubtree(folderId, "", name);
      return;
    }
    requestTrashManagedFolder(folderId, name);
  }

  // Super-vf8x: folder create/rename/trash chords (mac ⌘ / Windows Ctrl).
  useFolderCommandShortcuts({
    enabled: Boolean(library) && !showTrash,
    platform: SHORTCUT_PLATFORM,
    previewOpen: Boolean(previewAsset),
    browseManagedFolderId: selectedFolderId ?? null,
    selectedFolderCardIds: selectedFolderIds,
    selectedAssetCount: selectedAssetIds.length,
    resolveManagedFolderName,
    canRenameFolder: (folderId) =>
      folders.some((folder) => folder.folderId === folderId) ||
      linkedFolders.some(
        (folder) => folder.folderId === folderId && folder.status === "available",
      ),
    createSubfolder: (parentFolderId) => {
      cancelInlineSmartCollectionEdit();
      openInlineFolderCreate(parentFolderId);
    },
    renameFolder: (folderId, currentName) => {
      cancelInlineSmartCollectionEdit();
      openInlineFolderRename(folderId, currentName);
    },
    trashManagedFolder: (folderId, name) => {
      requestTrashFolder(folderId, name);
    },
    deleteFolderFromDisk: (folderId, name) => {
      const virtual = parseLinkedVirtualFolderId(folderId);
      if (virtual) {
        openDiskDelete({
          kind: "linked-child",
          folderId,
          linkedFolderId: virtual.linkedFolderId,
          relativePath: virtual.relativePath,
          name,
        });
        return;
      }
      if (linkedFolders.some((folder) => folder.folderId === folderId)) {
        openDiskDelete({
          kind: "linked-child",
          folderId,
          linkedFolderId: folderId,
          relativePath: "",
          name,
        });
        return;
      }
      openDiskDelete({ kind: "managed", folderId, name });
    },
  });

  useCollectionCommandShortcuts({
    enabled: Boolean(library) && !showTrash,
    platform: SHORTCUT_PLATFORM,
    previewOpen: Boolean(previewAsset),
    renameCollection: (collectionId, currentName) => {
      cancelInlineSmartCollectionEdit();
      openInlineCollectionRename(collectionId, currentName);
    },
    deleteCollection: requestDeleteCollection,
  });

  async function executeSearchDefinition(definition: SearchDefinition) {
    if (!api || !library) return;
    const owner = metadataSessionRef.current;
    if (!metadataController.isCurrent(owner) || owner.libraryId !== library.libraryId) return;
    // Direct queries supersede canvas results, not independent library sidebar
    // hydration. The captured session still isolates both from a library reopen.
    const generation = ++contentLoadGenerationRef.current;
    const isCurrent = () => metadataController.isCurrent(owner)
      && generation === contentLoadGenerationRef.current;
    setContentLoading((current) => isCurrent() ? true : current);
    setContentReadFailed((current) => isCurrent() ? false : current);
    try {
    // A draft smart collection is a rule-editing surface: its first query is
    // composed with the normal discovery controls, then saved by the sidebar
    // action.  Keep that draft selected while its controls are being edited;
    // otherwise the debounced search makes it look as though a click on the
    // smart collection immediately navigated back to All assets.
    const keepDraftSmartCollectionSelected = Boolean(
      activeSmartCollectionId &&
        !hasConfiguredSmartCollectionQuery(
          smartCollections.find(
            (collection) => collection.collectionId === activeSmartCollectionId,
          )?.queryDefinition ?? "{}",
        ),
    );
    const requestGeneration = ++searchRequestGenerationRef.current;
    const result = await api.searchAssets({
      libraryId: library.libraryId,
      query: definition.search ?? null,
      filters: definition.filters,
      scope: currentSearchScope(),
      sort: definition.sort,
      // Super-87pd: first window only; scrollbar jumps fetch other offsets.
      limit: BROWSE_PAGE_SIZE,
      offset: 0,
      showIgnored: showIgnoredItems,
    }).catch((caught: unknown) => {
      if (!isCurrent()) return null;
      throw caught;
    });
    if (result === null || !isCurrent()) return;
    if (!result.ok) throw new LibraryOperationError(result.error);
    if (requestGeneration !== searchRequestGenerationRef.current) return;
    setShowTrash((current) => isCurrent() ? false : current);
    setShowTagManagement((current) => isCurrent() ? false : current);
    setActivePluginSidebarViewId((current) => isCurrent() ? null : current);
    if (!tagFilter.trim()) setActiveTagId((current) => isCurrent() ? null : current);
    if (!keepDraftSmartCollectionSelected) {
      setActiveSmartCollectionId((current) => isCurrent() ? null : current);
    }
    if (!pendingRevealRef.current) {
      clearAssetSelection({ preserveFolders: true });
    }
    applySearchResult(result.value, isCurrent);
    // Super-ws4k: subsequent pages must reuse the same query/scope/sort.
    registerBrowseSearchPage(beginBrowsePage, {
      libraryId: library.libraryId,
      query: definition.search ?? null,
      filters: definition.filters,
      scope: currentSearchScope(),
      sort: definition.sort,
      showIgnored: showIgnoredItems,
      target: "assets",
      items: result.value.items,
      total: result.value.total,
      offset: result.value.offset,
    });
    return result.value;
    } catch (caught) {
      if (isCurrent()) setContentReadFailed((current) => isCurrent() ? true : current);
      throw caught;
    } finally {
      if (isCurrent()) {
        setContentLoading((current) => isCurrent() ? false : current);
        setUiState((current) => isCurrent() && current === "loading" ? "ready" : current);
      }
    }
  }

  async function runSearch(
    event?: FormEvent,
    opts?: { silent?: boolean },
  ) {
    event?.preventDefault();
    if (!api || !library) return;
    const owner = metadataSessionRef.current;
    if (!metadataController.isCurrent(owner) || owner.libraryId !== library.libraryId) return;
    await closeAssetPreview(false);
    if (!metadataController.isCurrent(owner)) return;
    let generation: number | undefined;
    try {
      const definition = currentQueryDefinition();
      const read = executeSearchDefinition(definition);
      generation = contentLoadGenerationRef.current;
      const result = await read;
      if (!metadataController.isCurrent(owner) || generation !== contentLoadGenerationRef.current) return;
      // Super-huvw: discovery debounce / reload must not toast "搜索完成"
      // and wipe AI completion / error toasts.
      if (result && !opts?.silent) {
        setNotice(t("toast.searchDone", { total: result.total }));
      }
    } catch (caught) {
      if (!metadataController.isCurrent(owner) || (generation !== undefined && generation !== contentLoadGenerationRef.current)) return;
      setError(toMessage(caught, t("toast.searchFailed"), locale));
    }
  }

  const isConfiguredSmartCollectionActive = Boolean(
    activeSmartCollectionId &&
      hasConfiguredSmartCollectionQuery(
        smartCollections.find(
          (collection) => collection.collectionId === activeSmartCollectionId,
        )?.queryDefinition ?? "{}",
      ),
  );

  useEffect(() => {
    const hasDiscoveryInput = Boolean(
      searchValue.trim() ||
      colorFilter.trim() ||
      formatFilter.trim() ||
      tagFilter.trim() ||
      ratingFilter.trim() ||
      favoriteFilter !== "any" ||
      sourceUrlFilter !== "any" ||
      availabilityFilter !== "any" ||
      analysisStatusFilter !== "any" || generationStatusFilter !== "any" ||
      widthRange.min ||
      widthRange.max ||
      heightRange.min ||
      heightRange.max ||
      aspectRatioRange.min ||
      aspectRatioRange.max ||
      aspectRatioRanges.length > 0 ||
      durationRange.min ||
      durationRange.max ||
      longEdgeRange.min ||
      longEdgeRange.max ||
      sortField !== "name" ||
      sortOrder !== "asc",
    );
    const shouldClearPreviousResults =
      hadDiscoveryInput.current && !hasDiscoveryInput;
    hadDiscoveryInput.current = hasDiscoveryInput;
    if (
      !library ||
      showTrash ||
      // Super-eaxs: entering tag management clears discovery controls; the
      // debounced "clear filters → show all" reload must not fire behind the
      // management page — its response handler closes the page and dumps the
      // user back on 所有资产. Explicit submit (runSearch) still exits.
      showTagManagement ||
      showPluginSidebarView ||
      // A saved smart collection owns its own persisted query. Clearing the
      // visible discovery controls while entering it must not start a second
      // all-assets search that races the smart-collection result.
      isConfiguredSmartCollectionActive ||
      (!hasDiscoveryInput && !shouldClearPreviousResults)
    )
      return;
    const debounceOwner = metadataSessionRef.current;
    const debounceGeneration = contentLoadGenerationRef.current;
    const timer = window.setTimeout(() => {
      // A timer captures this render's scope. Never let an old sort/filter
      // timer start a new all-assets query after the user navigated elsewhere.
      if (!metadataController.isCurrent(debounceOwner)
        || debounceGeneration !== contentLoadGenerationRef.current) return;
      void runSearch(undefined, { silent: true });
    }, 200);
    return () => window.clearTimeout(timer);
    // Search execution reads the current scope and API from the same render;
    // only discovery controls should restart the debounce timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    library?.libraryId,
    showTrash,
    showTagManagement,
    showPluginSidebarView,
    activeSmartCollectionId,
    // Sidebar hydration replaces the summaries after every background reload.
    // Only the query ownership matters here, not array identity or counts.
    isConfiguredSmartCollectionActive,
    searchValue,
    colorFilter,
    excludeColorFilter,
    formatFilter,
    excludeFormatFilter,
    tagFilter,
    excludeTagFilter,
    ratingFilter,
    excludeRatingFilter,
    favoriteFilter,
    sourceUrlFilter,
    availabilityFilter,
    excludeAvailabilityFilter,
    analysisStatusFilter,
    generationStatusFilter,
    widthRange,
    heightRange,
    aspectRatioRange,
    aspectRatioRanges,
    durationRange,
    longEdgeRange,
    sortField,
    sortOrder,
  ]);

  async function chooseSmartCollection(collectionId: string) {
    if (!api || !library) return;
    const collection = smartCollections.find(
      (item) => item.collectionId === collectionId,
    );
    if (!collection) {
      closeContextMenu();
      return;
    }
    // Navigation also invalidates a pending ordinary browse. An empty draft
    // does not start another query, so relying on loadContent to bump this
    // generation lets an older refresh repopulate its deliberately empty view.
    await closeAssetPreview(false);
    contentLoadGenerationRef.current += 1;
    closeContextMenu();
    workspaceCanvasRef.current?.scrollTo({ top: 0, left: 0 });
    resetBrowsePagination();
    setAssets([]);
    setContentLoading(false);
    setContentReadFailed(false);
    setShowTrash(false);
    setShowTagManagement(false);
    setActivePluginSidebarViewId(null);
    setActiveTagId(null);
    setActiveCollectionId(null);
    setActiveSmartCollectionId(collectionId);
    setSidebarFolderScope("all");
    setAssetScope("all");
    clearAssetSelection();
    clearDiscoveryControls();
    recordNavigation({ kind: "smart-collection", collectionId });

    if (!hasConfiguredSmartCollectionQuery(collection.queryDefinition)) {
      // Drafts deliberately do not execute an unconstrained all-assets query.
      // They remain visibly selected so the user can set the filter bar and
      // save it with “用当前条件更新”.
      setSearchTotal(0);
      setSearchOffset(0);
      setNotice(t("toast.smartCollectionNeedsCondition"));
      return;
    }
    await refreshSmartCollectionResults(collectionId);
  }

  async function refreshSmartCollectionResults(collectionId: string) {
    if (!api || !library) return;
    const owner = metadataSessionRef.current;
    if (!metadataController.isCurrent(owner) || owner.libraryId !== library.libraryId) return;
    const generation = ++contentLoadGenerationRef.current;
    const isCurrent = () => metadataController.isCurrent(owner)
      && generation === contentLoadGenerationRef.current;
    setContentLoading((current) => isCurrent() ? true : current);
    setContentReadFailed((current) => isCurrent() ? false : current);
    try {
      const result = await api.executeSmartCollection({
        libraryId: library.libraryId,
        collectionId,
        // Super-87pd: first window only; scrollbar jumps fetch other offsets.
        limit: BROWSE_PAGE_SIZE,
        offset: 0,
      });
      if (!isCurrent()) return;
      if (!result.ok) throw new LibraryOperationError(result.error);
      setSmartCollections((current) =>
        !isCurrent() ? current : current.map((collection) =>
          collection.collectionId === collectionId
            ? { ...collection, assetCount: result.value.total }
            : collection,
        ),
      );
      applySearchResult(result.value);
      registerBrowseSmartCollectionPage(beginBrowsePage, {
        libraryId: library.libraryId,
        collectionId,
        items: result.value.items,
        total: result.value.total,
        offset: result.value.offset,
      });
    } catch (caught) {
      if (isCurrent()) {
        setContentReadFailed((current) => isCurrent() ? true : current);
        setError(toMessage(caught, t("toast.smartCollectionRunFailed"), locale));
      }
    } finally {
      if (isCurrent()) setContentLoading((current) => isCurrent() ? false : current);
    }
  }

  async function renameSmartCollection(collectionId: string, name: string) {
    if (!api || !library || !name.trim()) return;
    try {
      const result = await api.updateSmartCollection({
        libraryId: library.libraryId,
        collectionId,
        name: name.trim(),
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setSmartCollections((current) =>
        current.map((collection) =>
          collection.collectionId === collectionId ? result.value : collection,
        ),
      );
      setNotice(t("toast.smartCollectionRenamed"), result.value.historyEntryId);
    } catch (caught) {
      setError(toMessage(caught, t("toast.smartCollectionRenameFailed"), locale));
    }
  }

  async function updateSmartCollectionQuery(collectionId: string) {
    if (!api || !library) return;
    const definition = currentQueryDefinition();
    if (!hasMeaningfulSmartCollectionCondition(definition)) {
      setError(t("toast.smartCollectionNeedsCondition"));
      return;
    }
    try {
      const result = await api.updateSmartCollection({
        libraryId: library.libraryId,
        collectionId,
        queryDefinitionJson: JSON.stringify(definition),
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setSmartCollections((current) =>
        current.map((collection) =>
          collection.collectionId === collectionId ? result.value : collection,
        ),
      );
      setNotice(t("toast.smartCollectionUpdated"), result.value.historyEntryId);
    } catch (caught) {
      setError(toMessage(caught, t("toast.smartCollectionUpdateFailed"), locale));
    }
  }

  async function deleteSmartCollection(collectionId: string) {
    if (!api || !library) return;
    try {
      const result = await api.deleteSmartCollection({
        libraryId: library.libraryId,
        collectionId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setSmartCollections((current) =>
        current.filter(
          (collection) => collection.collectionId !== collectionId,
        ),
      );
      if (activeSmartCollectionId === collectionId) {
        await closeAssetPreview(false);
        setActiveSmartCollectionId(null);
        await loadContent(library, "all");
      }
      setNotice(t("toast.smartCollectionDeleted"), result.value.historyEntryId);
    } catch (caught) {
      setError(toMessage(caught, t("toast.smartCollectionDeleteFailed"), locale));
    }
  }

  loadAiContentForAssetRef.current = loadAiContentForAsset;
  rebuildAndApplyMultiEditRef.current = rebuildAndApplyMultiEdit;
  refreshAfterAiRef.current = async (assetId: string) => {
    const owner = metadataSession;
    if (!api || !owner || !metadataController.isCurrent(owner)) return;
    // The event/caller synchronously invalidated the affected IDs already.
    // listTags once; all selected-ID reads share the bounded scheduler.
    const ids = [...new Set(selectedAssetIdsRef.current.length >= 2
      ? selectedAssetIdsRef.current : [assetId])];
    try {
      const [tagResult] = await Promise.all([
        api.listTags({ libraryId: owner.libraryId }),
        ...ids.map((id) => metadataController.request(owner, id, "bulk")),
      ]);
      if (!metadataController.isCurrent(owner)) return;
      if (tagResult.ok) setTags(tagResult.value);
      const primary = selectedAssetIdRef.current;
      if (primary && ids.includes(primary)) await loadAiContentForAsset(primary);
      if (metadataController.isCurrent(owner) && ids.length >= 2) rebuildAndApplyMultiEdit(ids);
    } catch {
      // Metadata failures remain explicit/retryable in the Inspector.
    }
  };

  async function revealAfterImport(completion: {
    assets: AssetSummary[];
  }): Promise<void> {
    const reveal = pendingRevealFromAssets(completion.assets);
    if (!reveal) {
      await reloadCurrentContent();
      return;
    }
    pendingRevealRef.current = reveal;
    if (!currentScopeShowsRevealAssets(assetScope, completion.assets)) {
      const target = sharedBrowseScopeForAssets(completion.assets);
      if (target) {
        await chooseFolder(target);
        return;
      }
    }
    await reloadCurrentContent();
  }
  revealAfterImportRef.current = revealAfterImport;

  // --- Existing operations ---

  async function importAssets(kind: "files" | "folder") {
    if (!api || !library) return;
    setUiState("importing");
    setError(null);
    setNotice(null);
    try {
      const result =
        kind === "files"
          ? await api.importFiles({
              libraryId: library.libraryId,
              targetFolderId: selectedFolderId,
              autoDetectImageSequences: imageSequencePrefs.autoDetectOnImport,
            })
          : await api.importFolder({
              libraryId: library.libraryId,
              targetFolderId: selectedFolderId,
              autoDetectImageSequences: imageSequencePrefs.autoDetectOnImport,
            });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") return;
        throw new LibraryOperationError(result.error);
      }
      if (isImportConflictPlan(result.value)) {
        presentImportConflicts(result.value);
        return;
      }
      if (isImageSequenceImportOffer(result.value)) {
        setImageSequenceImportOffer(result.value);
        return;
      }
      setNotice(importSummaryMessage(result.value, locale));
      await revealAfterImport(result.value);
    } catch (caught) {
      showBlockingError(
        t("dialog.blockingError.importFailed"),
        toMessage(caught, t("toast.importFailed"), locale),
      );
    } finally {
      setUiState("ready");
    }
  }

  async function importEagleLibrary() {
    if (!api || !library || importProgress) return;
    setLibraryTransferKind("import");
    setImportProgress({
      type: "import.progress",
      importId: "",
      phase: "validate",
      cancelable: true,
      filesProcessed: 0,
      totalFiles: 0,
      bytesProcessed: 0,
      totalBytes: 0,
    });
    setError(null);
    setNotice(null);
    try {
      const result = await api.importEagleLibrary({ libraryId: library.libraryId });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") return;
        throw new LibraryOperationError(result.error);
      }
      setNotice(importSummaryMessage(result.value, locale));
      await reloadCurrentContent();
    } catch (caught) {
      showBlockingError(
        t("dialog.blockingError.importFailed"),
        toMessage(caught, t("toast.importFailed"), locale),
      );
    } finally {
      setImportProgress(null);
    }
  }

  async function importBillfishLibrary() {
    if (!api || !library || importProgress) return;
    setLibraryTransferKind("import");
    setImportProgress({
      type: "import.progress",
      importId: "",
      phase: "validate",
      cancelable: true,
      filesProcessed: 0,
      totalFiles: 0,
      bytesProcessed: 0,
      totalBytes: 0,
    });
    setError(null);
    setNotice(null);
    try {
      const result = await api.importBillfishLibrary({ libraryId: library.libraryId });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") return;
        throw new LibraryOperationError(result.error);
      }
      setNotice(importSummaryMessage(result.value, locale));
      await reloadCurrentContent();
    } catch (caught) {
      showBlockingError(
        t("dialog.blockingError.importFailed"),
        toMessage(caught, t("toast.importFailed"), locale),
      );
    } finally {
      setImportProgress(null);
    }
  }

  async function confirmImageSequenceImportOffer(input: {
    action: "import-sequence" | "import-selected";
    firstFrame: number;
    fps: number;
    lastFrame: number;
    sequenceIndex: number;
    applyToRest: boolean;
  }) {
    if (!api || !library || !imageSequenceImportOffer) return;
    setImageSequenceImportSubmitting(true);
    setImageSequenceImportError(null);
    setUiState("importing");
    try {
      const result = await api.confirmImageSequenceImport({
        libraryId: library.libraryId,
        offerId: imageSequenceImportOffer.offerId!,
        action: input.action,
        sequenceIndex: input.sequenceIndex,
        firstFrame: input.firstFrame,
        lastFrame: input.lastFrame,
        fps: input.fps,
        applyToRest: input.applyToRest,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (isImportConflictPlan(result.value)) {
        setImageSequenceImportOffer(null);
        presentImportConflicts(result.value);
        return;
      }
      setNotice(importSummaryMessage(result.value, locale));
      await revealAfterImport(result.value);
      const nextSequenceIndex = input.sequenceIndex + 1;
      if (
        !input.applyToRest &&
        nextSequenceIndex < imageSequenceImportOffer.sequences.length
      ) {
        setImageSequenceImportIndex(nextSequenceIndex);
      } else {
        setImageSequenceImportOffer(null);
      }
    } catch (caught) {
      setImageSequenceImportError(
        toMessage(caught, t("toast.importFailed"), locale),
      );
    } finally {
      setImageSequenceImportSubmitting(false);
      setUiState("ready");
    }
  }

  async function resolveImportConflictsWith(
    plan: ImportConflictPlan,
    name: RememberedNameConflictDecision,
    duplicate: RememberedDuplicateDecision,
  ) {
    if (!api || !library || importConfirmationInFlight.current) return;
    importConfirmationInFlight.current = true;
    setImportConfirmationSubmitting(true);
    setUiState("importing");
    try {
      const result = await api.resolveImport({
        importId: plan.importId,
        suspectedDuplicate: duplicate,
        nameConflict: name,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      clearImportConflictsUi();
      setNotice(importSummaryMessage(result.value, locale));
      await revealAfterImport(result.value);
    } catch (caught) {
      // A consumed/failed plan cannot be submitted again from the stale dialog.
      clearImportConflictsUi();
      showBlockingError(
        t("dialog.blockingError.importContinueFailed"),
        toMessage(caught, t("toast.continueImportFailed"), locale),
      );
    } finally {
      importConfirmationInFlight.current = false;
      setImportConfirmationSubmitting(false);
      setUiState("ready");
    }
  }
  resolveImportConflictsRef.current = resolveImportConflictsWith;

  function confirmNameConflictDialog() {
    if (!conflicts || importConfirmationInFlight.current) return;
    if (rememberNameConflict) {
      rememberNameConflictDecision(nameDecision);
    }
    const prefs = loadImportConflictPreferences();
    const next = nextImportConflictPhaseAfterName(conflicts, prefs);
    if (next === "duplicate") {
      setConflictPhase("duplicate");
      return;
    }
    void resolveImportConflictsWith(
      conflicts,
      nameDecision,
      duplicateDecision,
    );
  }

  function confirmContentDuplicateDialog() {
    if (!conflicts || importConfirmationInFlight.current) return;
    if (rememberDuplicate) {
      rememberDuplicateDecision(duplicateDecision);
    }
    void resolveImportConflictsWith(
      conflicts,
      nameDecision,
      duplicateDecision,
    );
  }

  async function abandonConflicts() {
    if (!api || !conflicts || importConfirmationInFlight.current) return;
    const plan = conflicts;
    clearImportConflictsUi();
    try {
      const result = await api.abandonImport({ importId: plan.importId });
      if (!result.ok) throw new LibraryOperationError(result.error);
    } catch (caught) {
      setError(toMessage(caught, t("toast.cancelPendingImportFailed"), locale));
    }
  }

  // A long-hidden window replays queued watcher changes once the Worker
  // leaves background mode. Announce the check before the scan starts, so a
  // restore never looks idle; the completion notice or the safety timer then
  // retires the status line.
  useEffect(() => {
    if (!library) return;
    let hiddenAt: number | undefined;
    let progressTimer: number | undefined;
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt === undefined) return;
      const hiddenForMs = Date.now() - hiddenAt;
      hiddenAt = undefined;
      if (hiddenForMs < DISK_SYNC_RESUME_NOTICE_AFTER_MS) return;
      diskSyncProgressOwnerRef.current = "resume";
      setProgress(t("toast.diskSyncChecking"));
      if (progressTimer !== undefined) window.clearTimeout(progressTimer);
      progressTimer = window.setTimeout(() => {
        progressTimer = undefined;
        if (diskSyncProgressOwnerRef.current !== "resume") return;
        diskSyncProgressOwnerRef.current = undefined;
        setProgress(null);
      }, DISK_SYNC_PROGRESS_TIMEOUT_MS);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (progressTimer !== undefined) window.clearTimeout(progressTimer);
      // Switching/closing the library retires its pending status line.
      if (diskSyncProgressOwnerRef.current === "resume") {
        diskSyncProgressOwnerRef.current = undefined;
        setProgress(null);
      }
    };
  }, [library, locale, setProgress, t]);

  async function refreshAssets() {
    if (!api || !library) return;
    // Announce the manual scan immediately: the Worker may take seconds, and a
    // silent canvas reads as a frozen app.
    diskSyncProgressOwnerRef.current = "manual";
    setProgress(t("toast.diskSyncChecking"));
    setUiState("loading");
    try {
      const result = await api.refreshAssets({ libraryId: library.libraryId });
      if (!result.ok) throw new LibraryOperationError(result.error);
      await reloadCurrentContent();
      setNotice(
        result.value.changedCount
          ? t("toast.diskSynced", { count: result.value.changedCount })
          : t("toast.diskUpToDate"),
      );
    } catch (caught) {
      setError(toMessage(caught, t("toast.refreshFailed"), locale));
    } finally {
      if (diskSyncProgressOwnerRef.current === "manual") {
        diskSyncProgressOwnerRef.current = undefined;
        setProgress(null);
      }
      setUiState("ready");
    }
  }

  async function importFolderAsLinked() {
    if (!api || !library) return;
    setUiState("importing");
    setError(null);
    setNotice(null);
    try {
      const result = await api.importFolderAsLinked({
        libraryId: library.libraryId,
        displayName: undefined,
      });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") return;
        throw new LibraryOperationError(result.error);
      }
      setNotice(t("toast.linkedFolderCreated", { name: result.value.displayName }));
      // The link itself is ready now; bring the durable indexing progress to
      // the foreground instead of leaving a large source looking inert.
      setMediaJobsOpen(true);
      await reloadCurrentContent();
    } catch (caught) {
      setError(toMessage(caught, t("toast.linkFolderFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function relinkFolder(folderId: string) {
    if (!api || !library) return;
    setUiState("loading");
    try {
      const result = await api.relinkMissingFolder({
        libraryId: library.libraryId,
        folderId,
      });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") return;
        throw new LibraryOperationError(result.error);
      }
      setNotice(t("toast.linkedFolderRelocated", { name: result.value.displayName }));
      await reloadCurrentContent();
    } catch (caught) {
      setError(toMessage(caught, t("toast.relocateFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function openLinkedRules(folder: LinkedFolderSummary) {
    if (!api || !library) return;
    try {
      const result = await api.getLinkedFolderRules({
        libraryId: library.libraryId,
        folderId: folder.folderId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setLinkedRulesEditor({
        folderId: folder.folderId,
        name: folder.displayName,
        rules: result.value,
      });
    } catch (caught) {
      setError(toMessage(caught, t("toast.readLinkedRulesFailed"), locale));
    }
  }

  async function saveLinkedRules(finalRules: LinkedFolderRule[]) {
    if (!api || !library || !linkedRulesEditor) return;
    setUiState("loading");
    try {
      const result = await api.setLinkedFolderRules({
        libraryId: library.libraryId,
        folderId: linkedRulesEditor.folderId,
        rules: finalRules,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setNotice(
        t("toast.linkedRulesSaved", {
          hidden: result.value.hiddenCount,
          restored: result.value.restoredCount,
        }),
      );
      setLinkedRulesEditor(null);
      await reloadCurrentContent();
    } catch (caught) {
      setError(toMessage(caught, t("toast.saveLinkedRulesFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function convertLinkedToManaged() {
    if (!api || !library || !convertLinkedDialog.folderId) return;
    const dialogState = convertLinkedDialog;
    if (
      !confirm(
        t("toast.convertLinkedConfirm", { name: dialogState.name }),
      )
    )
      return;
    setUiState("importing");
    try {
      const result = await api.convertLinkedFolderToManaged({
        libraryId: library.libraryId,
        folderId: dialogState.folderId,
        targetFolderId: dialogState.targetFolderId || undefined,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setConvertLinkedDialog({ folderId: "", name: "", targetFolderId: "" });
      setNotice(
        t("toast.convertLinkedDone", { count: result.value.convertedCount }),
      );
      await reloadCurrentContent();
    } catch (caught) {
      setError(toMessage(caught, t("toast.convertLinkedFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function addLinkedFolderAssetsToCollection() {
    if (!api || !library || !linkedFolderCollectionDialog?.collectionId) return;
    const dialogState = linkedFolderCollectionDialog;
    setLinkedFolderCollectionDialog((current) =>
      current ? { ...current, submitting: true } : current,
    );
    setUiState("loading");
    try {
      const result = await api.addLinkedFolderAssetsToCollection({
        libraryId: library.libraryId,
        collectionId: dialogState.collectionId,
        linkedFolderId: dialogState.linkedFolderId,
        relativePath: dialogState.relativePath,
        recursive: dialogState.recursive,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      const collectionResult = await api.listCollections({
        libraryId: library.libraryId,
      });
      if (collectionResult.ok) setCollections(collectionResult.value);
      setLinkedFolderCollectionDialog(null);
      setNotice(
        t("toast.linkedFolderAddedToCollection", {
          count: result.value.addedCount,
        }),
        result.value.historyEntryId,
      );
      await reloadCurrentContent();
    } catch (caught) {
      setLinkedFolderCollectionDialog((current) =>
        current ? { ...current, submitting: false } : current,
      );
      setError(
        toMessage(
          caught,
          t("toast.linkedFolderAddToCollectionFailed"),
          locale,
        ),
      );
    } finally {
      setUiState("ready");
    }
  }

  async function closeLibrary() {
    if (!api || !library) return;
    setUiState("closing");
    let closed = false;
    try {
      await closeAssetPreview(false);
      const result = await api.close({ libraryId: library.libraryId });
      if (!result.ok) throw new LibraryOperationError(result.error);
      closed = true;
      applyClosedLibraryUi();
      await refreshRecentLibraries(null);
    } catch (caught) {
      setError(toMessage(caught, t("toast.closeFailed"), locale));
    } finally {
      setUiState(closed ? "idle" : "ready");
    }
  }

  async function removeLibrary() {
    if (!api || !library) return;
    const removedName = library.displayName;
    const removedPath = library.displayPath;
    setUiState("closing");
    let removed = false;
    try {
      await closeAssetPreview(false);
      const result = await api.close({ libraryId: library.libraryId });
      if (!result.ok) throw new LibraryOperationError(result.error);
      const forgotten = await api.forgetRecent({ path: removedPath });
      if (!forgotten.ok) throw new LibraryOperationError(forgotten.error);
      removed = true;
      applyClosedLibraryUi();
      await refreshRecentLibraries(null);
      setNotice(t("toast.libraryRemoved", { name: removedName }));
    } catch (caught) {
      setError(toMessage(caught, t("toast.libraryRemoveFailed"), locale));
    } finally {
      setUiState(removed ? "idle" : "ready");
    }
  }

  async function forgetRecentLibrary(libraryPath: string) {
    if (!api) return;
    try {
      const result = await api.forgetRecent({ path: libraryPath });
      if (!result.ok) throw new LibraryOperationError(result.error);
      await refreshRecentLibraries(library?.displayPath ?? null);
    } catch (caught) {
      setError(toMessage(caught, t("toast.libraryRemoveFailed"), locale));
    }
  }

  function applyClosedLibraryUi() {
    activateMetadataSession(null);
    setPluginJobs(null);
    setHiddenPluginJobActivityId(null);
    setFolders([]);
    setLinkedFolders([]);
    setAssets([]);
    setAllAssetCount(0);
    setSidebarFolderScope("all");
    setAssetScope("all");
    setShowTrash(false);
    setShowTagManagement(false);
    setActivePluginSidebarViewId(null);
    setTrashedAssets([]);
    setTrashedAssetCount(0);
    setTags([]);
    setCollections([]);
    setSmartCollections([]);
    setActiveTagId(null);
    setActiveCollectionId(null);
    setActiveSmartCollectionId(null);
    setSearchTotal(null);
    setSearchSnippets(new Map());
    resetBrowsePagination();
    setMoveDialog(null);
    resetNavHistory({ kind: "all" });
    api?.setActiveContext(null);
  }

  function requestDeleteLibraryFromDisk() {
    if (!library) return;
    void confirmDeleteLibraryFromDisk();
  }

  async function confirmDeleteLibraryFromDisk() {
    if (!api || !library) return;
    const deletedName = library.displayName;
    const openLibrary = library;
    const openScope = assetScope;
    setUiState("closing");
    let toreDown = false;
    try {
      await closeAssetPreview(false);
      // Super-dfgg: Chromium keeps super:// thumbnail/source files mapped
      // until <img> unmounts. Drop the browse canvas before asking the Worker
      // to rm the library root, then wait one paint so handles actually close.
      flushSync(() => {
        setAssets([]);
        setSelectedAssetIds([]);
        setSelectedAssetId(undefined);
        setHoveredAssetId(null);
        resetBrowsePagination();
      });
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });
      if (IS_WINDOWS_PLATFORM) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 120);
        });
      }
      const result = await api.deleteLibraryFromDisk({
        libraryId: openLibrary.libraryId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      toreDown = true;
      applyClosedLibraryUi();
      await refreshRecentLibraries(null);
      setNotice(t("toast.libraryDeletedFromDisk", { name: deletedName }));
    } catch (caught) {
      // Super-qgm1: a failed disk deletion must NOT masquerade as success.
      // The worker reopens a still-valid library; a half-deleted tree comes
      // back as LIBRARY_NOT_FOUND and the UI must close.
      const cancelled =
        caught instanceof LibraryOperationError && caught.code === "CANCELLED";
      const gone =
        caught instanceof LibraryOperationError &&
        (caught.code === "LIBRARY_NOT_FOUND" || caught.code === "NOT_A_LIBRARY");
      if (!cancelled) {
        setError(toMessage(caught, t("toast.libraryDeleteFailed"), locale));
      }
      if (gone) {
        toreDown = true;
        applyClosedLibraryUi();
        await refreshRecentLibraries(null);
      } else {
        try {
          await loadContent(openLibrary, openScope, { refreshSidebar: true });
        } catch {
          toreDown = true;
          applyClosedLibraryUi();
        }
        void refreshRecentLibraries(openLibrary.displayPath);
      }
    } finally {
      setUiState(toreDown ? "idle" : "ready");
    }
  }

  async function requestRestoreTrashedAssets(assetIds: string[]) {
    if (!api || !library) return;
    try {
      const preview = await api.previewRestoreAssets({
        libraryId: library.libraryId,
        assetIds,
      });
      if (!preview.ok) throw new LibraryOperationError(preview.error);
      if (shouldOpenTrashRestoreDialog(preview.value.hasNameConflicts)) {
        setRestoreDialog({
          assetIds,
          target: "original",
          conflictStrategy: "keep-both",
        });
        return;
      }
      await restoreTrashedAssets(silentTrashRestoreRequest(assetIds));
    } catch (caught) {
      setError(toMessage(caught, t("toast.restoreFailed"), locale));
    }
  }

  // --- Trash operations ---

  async function restoreTrashedAssets(payload?: TrashRestoreRequest) {
    const request = payload ?? restoreDialog;
    if (!api || !library || !request) return;
    const { assetIds, target, conflictStrategy } = request;
    setRestoreDialog(null);
    setUiState("loading");
    try {
      const result = await api.restoreAssets({
        libraryId: library.libraryId,
        assetIds,
        ...(target === "original"
          ? {}
          : { targetFolderId: target === "root" ? null : target }),
        conflictStrategy,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      const skippedCount = assetIds.length - result.value.restoredCount;
      setNotice(
        t("toast.restoredCount", { count: result.value.restoredCount }) +
          (skippedCount
            ? t("toast.conflictAssetsSkippedSuffix", { count: skippedCount })
            : "") +
          t("common.sentenceEnd"),
        result.value.historyEntryId,
      );
      clearAssetSelection();
      await refreshCollectionSummaries();
      if (showTrash) {
        await loadContent(library, "all", { trashMode: true });
      } else {
        await reloadCurrentContent();
      }
    } catch (caught) {
      setError(toMessage(caught, t("toast.restoreFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function restoreTrashedManagedFolder(
    tombstoneId: string,
    name: string,
  ) {
    if (!api || !library) return;
    closeContextMenu();
    setUiState("loading");
    try {
      const result = await api.restoreTrashedManagedFolder({
        libraryId: library.libraryId,
        tombstoneId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setNotice(
        t("toast.restoreTrashedFolderDone", {
          name,
          folders: result.value.restoredFolderCount,
          assets: result.value.restoredAssetCount,
        }) + t("common.sentenceEnd"),
        result.value.historyEntryId,
      );
      clearAssetSelection();
      await refreshCollectionSummaries();
      await loadContent(library, "all", { trashMode: true });
    } catch (caught) {
      setError(toMessage(caught, t("toast.restoreTrashedFolderFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function moveManagedAssets() {
    if (!api || !library || !moveDialog) return;
    const { assetIds, folderIds, targetFolderId, conflictStrategy } = moveDialog;
    setMoveDialog(null);
    setUiState("loading");
    try {
      if (assetIds.length > 0) {
        const result = await api.moveAssets({
          libraryId: library.libraryId,
          assetIds,
          targetFolderId,
          conflictStrategy,
        });
        if (!result.ok) throw new LibraryOperationError(result.error);
        setNotice(
          t("toast.movedCountDetail", { count: result.value.movedCount }) +
            (result.value.skippedCount
              ? t("toast.skippedSuffix", { count: result.value.skippedCount })
              : "") +
            t("common.sentenceEnd"),
          result.value.historyEntryId,
        );
      }
      if (folderIds.length > 0) {
        const folderResult = await api.moveFolders({
          libraryId: library.libraryId,
          folderIds,
          targetParentFolderId: targetFolderId,
          conflictStrategy:
            conflictStrategy === "replace" ? "keep-both" : conflictStrategy,
        });
        if (!folderResult.ok) throw new LibraryOperationError(folderResult.error);
        if (assetIds.length === 0) {
          if (folderResult.value.skippedCount > 0) {
            setNotice(
              t("toast.folderMoveSkipped", {
                moved: folderResult.value.movedCount,
                skipped: folderResult.value.skippedCount,
              }),
              folderResult.value.historyEntryId,
            );
          } else {
            setNotice(
              t("toast.folderMoveDone", {
                count: folderResult.value.movedCount,
              }),
              folderResult.value.historyEntryId,
            );
          }
        }
      }
      clearAssetSelection();
      await reloadCurrentContent();
    } catch (caught) {
      setError(toMessage(caught, t("toast.moveFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  const undoLastFileOp = useCallback(async (expectedHistoryEntryId?: string) => {
    if (isEditableTextTarget(document.activeElement)) {
      document.execCommand("undo");
      return;
    }
    const owner = metadataSession;
    if (!api || !library || !metadataController.isCurrent(owner)) return;
    const current = operationHistory?.undoTop;
    const historyEntryId = expectedHistoryEntryId ?? current?.historyEntryId;
    if (!historyEntryId) return;
    setUiState("loading");
    try {
      const result = await api.undoOperationHistory({
        libraryId: library.libraryId,
        expectedHistoryEntryId: historyEntryId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (!metadataController.isCurrent(owner)) return;
      metadataController.invalidateAfterHistoryRestore(owner);
      setOperationHistory(result.value);
      setNotice(
        t("toast.historyUndoDone", { count: current?.affectedCount ?? 1 }),
      );
      await reloadCurrentContentRef.current();
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return;
      setError(toMessage(caught, t("toast.historyUndoFailed"), locale));
      await refreshOperationHistory();
    } finally {
      if (metadataController.isCurrent(owner)) setUiState("ready");
    }
  }, [api, library, metadataController, metadataSession, locale, operationHistory, refreshOperationHistory, setError, setNotice, t]);

  const redoLastOperation = useCallback(async () => {
    if (isEditableTextTarget(document.activeElement)) {
      document.execCommand("redo");
      return;
    }
    const owner = metadataSession;
    if (!api || !library || !metadataController.isCurrent(owner)) return;
    const current = operationHistory?.redoTop;
    if (!current) return;
    setUiState("loading");
    try {
      const result = await api.redoOperationHistory({
        libraryId: library.libraryId,
        expectedHistoryEntryId: current.historyEntryId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      if (!metadataController.isCurrent(owner)) return;
      metadataController.invalidateAfterHistoryRestore(owner);
      setOperationHistory(result.value);
      setNotice(t("toast.historyRedoDone", { count: current.affectedCount }));
      await reloadCurrentContentRef.current();
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return;
      setError(toMessage(caught, t("toast.historyRedoFailed"), locale));
      await refreshOperationHistory();
    } finally {
      if (metadataController.isCurrent(owner)) setUiState("ready");
    }
  }, [api, library, metadataController, metadataSession, locale, operationHistory, refreshOperationHistory, setError, setNotice, t]);

  async function deletePermanentFromTrash(assetIds: string[]) {
    if (!api || !library || assetIds.length === 0) return;
    setUiState("loading");
    try {
      const result = await api.deleteAssetsPermanent({
        libraryId: library.libraryId,
        assetIds,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      let msg = t("toast.permanentDeleted", {
        count: result.value.deletedCount,
      });
      if (result.value.skippedCount > 0) {
        const skippedNames = new Map(
          trashedAssets.map((asset) => [asset.assetId, asset.displayName]),
        );
        msg += t("toast.permanentDeleteSkipped", {
          count: result.value.skippedCount,
          reasons: result.value.skippedReasons
            .map(({ assetId, reason }) =>
              t("toast.permanentDeleteItem", {
                name: skippedNames.get(assetId) ?? t("toast.selectedAsset"),
                reason: translateForLocale(locale, `error.reason.${reason}`),
              }),
            )
            .join("；"),
        });
      }
      setNotice(msg);
      clearAssetSelection();
      applyLocalAssetRemoval(assetIds, {
        removedCount: result.value.deletedCount,
      });
    } catch (caught) {
      setError(toMessage(caught, t("toast.permanentDeleteFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  function requestAssetDiskDelete(assetIds: string[]) {
    if (assetIds.length === 0) return;
    void deleteManagedAssetsFromDiskAfterClosingPreview(assetIds);
  }

  async function setIgnoreState(input: {
    locationKind: "managed" | "linked";
    linkedFolderId?: string | null;
    relativePath: string;
    pathKind: "asset" | "folder" | "extension";
    ignored: boolean;
    name: string;
  }) {
    if (!api || !library) return;
    try {
      const result = await api.setIgnore({
        libraryId: library.libraryId,
        locationKind: input.locationKind,
        linkedFolderId: input.linkedFolderId,
        relativePath: input.relativePath,
        pathKind: input.pathKind,
        ignored: input.ignored,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      await reloadCurrentContent();
      if (input.ignored && input.pathKind === "extension") {
        setNotice(t("toast.ignoreExtensionUpdated", { extension: input.relativePath }));
        return;
      }
      setNotice(t("toast.ignoreUpdated", {
        action: input.ignored
          ? input.pathKind === "folder"
            ? t("menu.ignoreFolder")
            : t("menu.ignore")
          : t("menu.unignore"),
        name: input.name,
      }));
    } catch (caught) {
      setError(toMessage(caught, t("toast.ignoreFailed"), locale));
    }
  }

  async function deleteManagedAssetsFromDiskAfterClosingPreview(
    assetIds: string[],
  ) {
    await releaseAssetPreviewsBeforeDiskDelete();
    await deleteManagedAssetsFromDisk(assetIds);
  }

  function requestSelectionDiskDelete(
    assetIds: string[],
    folderIds: readonly string[],
  ) {
    const folderIdList = [...folderIds];
    if (folderIdList.length === 0) {
      requestAssetDiskDelete(assetIds);
      return;
    }
    if (assetIds.length === 0 && folderIdList.length === 1) {
      const folderId = folderIdList[0]!;
      const name =
        folderBrowseEntries.find((entry) => entry.folderId === folderId)
          ?.name ??
        folders.find((folder) => folder.folderId === folderId)?.name ??
        folderId;
      openDiskDelete({ kind: "managed", folderId, name });
      return;
    }
    void executeSelectionDiskDelete(assetIds, folderIdList);
  }

  async function executeSelectionDiskDelete(
    assetIds: string[],
    folderIds: readonly string[],
  ) {
    if (!api || !library) return;
    if (assetIds.length === 0 && folderIds.length === 0) return;
    await releaseAssetPreviewsBeforeDiskDelete();
    setUiState("loading");
    try {
      let deletedAssets = 0;
      let deletedFolders = 0;
      if (assetIds.length > 0) {
        const result = await api.deleteAssetsFromDisk({
          libraryId: library.libraryId,
          assetIds,
        });
        if (!result.ok) throw new LibraryOperationError(result.error);
        deletedAssets = result.value.deletedCount;
        const collectionResult = await api.listCollections({
          libraryId: library.libraryId,
        });
        if (collectionResult.ok) setCollections(collectionResult.value);
      }
      for (const folderId of folderIds) {
        const result = await api.deleteFolderFromDisk({
          libraryId: library.libraryId,
          folderId,
        });
        if (!result.ok) throw new LibraryOperationError(result.error);
        deletedFolders += 1;
        deletedAssets += result.value.deletedAssetCount;
      }
      setNotice(
        t("toast.selectionDeletedFromDisk", {
          folders: deletedFolders,
          assets: deletedAssets,
        }),
      );
      clearAssetSelection();
      applyLocalAssetRemoval(assetIds, { removedCount: deletedAssets });
    } catch (caught) {
      setError(toMessage(caught, t("toast.folderDeleteFromDiskFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function trashMixedSelection(
    assetIds: string[],
    folderIds: readonly string[] = [],
  ) {
    if (!api || !library) return;
    if (assetIds.length === 0 && folderIds.length === 0) return;

    const assetById = new Map(assets.map((asset) => [asset.assetId, asset]));
    const linkedAssetIds = assetIds.filter(
      (assetId) => assetById.get(assetId)?.locationKind === "linked",
    );
    const managedAssetIds = assetIds.filter(
      (assetId) => assetById.get(assetId)?.locationKind !== "linked",
    );
    const linkedFolderIds: string[] = [];
    const managedFolderIds: string[] = [];
    for (const folderId of folderIds) {
      if (
        parseLinkedVirtualFolderId(folderId) ||
        linkedFolders.some((folder) => folder.folderId === folderId)
      ) {
        linkedFolderIds.push(folderId);
      } else {
        managedFolderIds.push(folderId);
      }
    }

    if (linkedAssetIds.length > 0) {
      await trashLinkedAssets(linkedAssetIds);
    }
    for (const folderId of linkedFolderIds) {
      const name = resolveManagedFolderName(folderId) ?? folderId;
      const virtual = parseLinkedVirtualFolderId(folderId);
      if (virtual) {
        await trashLinkedFolderSubtree(
          virtual.linkedFolderId,
          virtual.relativePath,
          name,
        );
      } else {
        await trashLinkedFolderSubtree(folderId, "", name);
      }
    }

    if (managedAssetIds.length === 0 && managedFolderIds.length === 0) {
      return;
    }
    if (managedFolderIds.length === 0) {
      await trashManagedAssets(managedAssetIds);
      return;
    }
    setUiState("loading");
    try {
      let trashedAssets = 0;
      let trashedFolders = 0;
      let historyEntryId: string | undefined;
      if (managedAssetIds.length === 0 && managedFolderIds.length === 1) {
        const result = await api.trashFolder({
          libraryId: library.libraryId,
          folderId: managedFolderIds[0]!,
        });
        if (!result.ok) throw new LibraryOperationError(result.error);
        trashedFolders = 1;
        trashedAssets = result.value.trashedAssetCount;
        historyEntryId = result.value.historyEntryId;
      } else {
        const result = await api.trashSelection({
          libraryId: library.libraryId,
          assetIds: managedAssetIds,
          folderIds: [...managedFolderIds],
        });
        if (!result.ok) throw new LibraryOperationError(result.error);
        trashedAssets = result.value.trashedAssetCount;
        trashedFolders = result.value.trashedFolderCount;
        historyEntryId = result.value.historyEntryId;
      }
      if (managedAssetIds.length > 0) {
        const collectionResult = await api.listCollections({
          libraryId: library.libraryId,
        });
        if (collectionResult.ok) setCollections(collectionResult.value);
      }
      setNotice(
        t("toast.selectionTrashed", {
          folders: trashedFolders,
          assets: trashedAssets,
        }),
        historyEntryId,
      );
      clearAssetSelection();
      if (
        isBrowseScopeAffectedByFolderTrash(assetScope, managedFolderIds, folders)
      ) {
        await chooseFolder("root");
      } else {
        await reloadCurrentContent();
      }
    } catch (caught) {
      setError(toMessage(caught, t("toast.batchDeleteFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function emptyTrash() {
    if (!api || !library) return;
    setUiState("loading");
    try {
      const result = await api.purgeTrash({ libraryId: library.libraryId });
      if (!result.ok) throw new LibraryOperationError(result.error);
      const failureReasons = [
        ...new Set(
          result.value.failures.map(({ reason }) =>
            translateForLocale(locale, `error.reason.${reason}`),
          ),
        ),
      ];
      setNotice(
        t("toast.emptyTrashDone", { count: result.value.purgedCount }) +
          (result.value.skippedCount > 0
            ? t("toast.emptyTrashSkipped", {
                count: result.value.skippedCount,
                reasons: failureReasons.join("；"),
              })
            : "") +
          t("common.sentenceEnd"),
      );
      await loadContent(library, "all", { trashMode: true });
    } catch (caught) {
      setError(toMessage(caught, t("toast.emptyTrashFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  // --- Relink operations ---

  async function relinkMissingAsset(assetId = selectedAssetId) {
    if (!api || !library || !assetId) return;
    setUiState("loading");
    try {
      const result = await api.relinkAsset({
        libraryId: library.libraryId,
        assetId,
      });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") return;
        throw new LibraryOperationError(result.error);
      }
      setAssets((current) =>
        mergeAssetSummaries(current, [result.value.asset]),
      );
      setNotice(t("toast.relinkSuccess"));
      await reloadCurrentContent();

      const preview = await api.relinkBatchPreviewAtRoot({
        libraryId: library.libraryId,
        newRootPath: result.value.batchFollowUpRoot,
        keepMetadata: batchRelinkKeepMetadata,
      });
      if (!preview.ok) {
        if (preview.error.code === "CANCELLED") return;
        throw new LibraryOperationError(preview.error);
      }
      if (preview.value.matchedCount > 0) {
        setBatchRelinkPreview({
          preview: preview.value,
          priorRestoredCount: 1,
          priorRestoredExamples: [
            {
              relativeFilePath: formatRelinkExamplePath(
                result.value.asset.relativeFilePath,
              ),
              matched: true,
            },
          ],
        });
      }
    } catch (caught) {
      setError(toMessage(caught, t("toast.relinkFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function startBatchRelink() {
    if (!api || !library) return;
    setUiState("loading");
    try {
      const result = await api.relinkBatchPreview({
        libraryId: library.libraryId,
        keepMetadata: batchRelinkKeepMetadata,
      });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") return;
        throw new LibraryOperationError(result.error);
      }
      setBatchRelinkPreview({
        preview: result.value,
        priorRestoredCount: 0,
        priorRestoredExamples: [],
      });
    } catch (caught) {
      setError(toMessage(caught, t("toast.batchRelinkPreviewFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  async function applyBatchRelink() {
    if (!api || !library || !batchRelinkPreview) return;
    setUiState("loading");
    try {
      const result = await api.relinkBatchApply({
        libraryId: library.libraryId,
        previewId: batchRelinkPreview.preview.previewId,
        keepMetadata: batchRelinkKeepMetadata,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      const priorRestoredCount = batchRelinkPreview.priorRestoredCount;
      setBatchRelinkPreview(null);
      setAssets((current) =>
        mergeAssetSummaries(current, result.value.assets),
      );
      const refresh = await api.refreshAssets({
        libraryId: library.libraryId,
      });
      if (refresh.ok) {
        setAssets((current) =>
          mergeAssetSummaries(current, refresh.value.assets),
        );
      }
      await reloadCurrentContent();
      setNotice(
        t("toast.batchRelinkDone", {
          restored: result.value.restoredCount + priorRestoredCount,
          missing: result.value.unchangedMissingCount,
        }),
      );
    } catch (caught) {
      setBatchRelinkPreview(null);
      setError(toMessage(caught, t("toast.batchRelinkFailed"), locale));
    } finally {
      setUiState("ready");
    }
  }

  const cancelBatchRelink = useCallback(async () => {
    if (!api || !library || !batchRelinkPreview) return;
    const previewId = batchRelinkPreview.preview.previewId;
    setBatchRelinkPreview(null);
    try {
      const result = await api.cancelRelinkBatch({
        libraryId: library.libraryId,
        previewId,
      });
      if (!result.ok && result.error.code !== "CANCELLED") {
        throw new LibraryOperationError(result.error);
      }
    } catch (caught) {
      setError(toMessage(caught, t("toast.cancelBatchRelinkFailed"), locale));
    }
  }, [api, batchRelinkPreview, library, locale, setError, t]);

  // --- Export / Import operations ---

  async function exportLibrary(format: "folder" | "zip", includeLinkedContent: boolean) {
    if (!api || !library) return;
    setExportDialogOpen(false);
    setExportProgress({
      type: "export.progress",
      exportId: "",
      libraryId: library.libraryId,
      phase: "snapshot-db",
      filesProcessed: 0,
      totalFiles: 0,
      bytesProcessed: 0,
      totalBytes: 0,
    });
    try {
      const result = await api.exportLibrary({
        libraryId: library.libraryId,
        libraryName: library.displayName,
        includeLinkedContent,
        format,
      });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") {
          // Super-tye: folder/save dialog cancel must clear the optimistic strip.
          setExportProgress(null);
          setNotice(t("toast.exportCancelled"));
        } else {
          throw new LibraryOperationError(result.error);
        }
      }
    } catch (caught) {
      setExportProgress(null);
      setError(toMessage(caught, t("toast.exportFailed"), locale));
    } finally {
      setTimeout(() => {
        setExportProgress((prev) => {
          if (
            !prev ||
            prev.phase === "complete" ||
            prev.phase === "cancelled" ||
            prev.phase === "failed"
          ) {
            return null;
          }
          // Still running after the dialog returned — keep showing until events settle.
          return prev;
        });
      }, 4000);
    }
  }

  async function cancelExport() {
    if (!api || !exportProgress?.exportId) return;
    try {
      const result = await api.cancelLibraryExport({
        exportId: exportProgress.exportId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setNotice(t("toast.cancellingExport"));
    } catch (caught) {
      setError(toMessage(caught, t("toast.cancelExportFailed"), locale));
    }
  }

  async function cancelImport() {
    if (!api) return;
    if (!importProgress?.importId) {
      setImportProgress(null);
      setLibraryTransferKind("import");
      setLibraryTransferName("");
      return;
    }
    try {
      const result = await api.cancelLibraryImport({
        importId: importProgress.importId,
      });
      if (!result.ok) throw new LibraryOperationError(result.error);
      setNotice(t("toast.cancellingImport"));
    } catch (caught) {
      setError(toMessage(caught, t("toast.cancelImportFailed"), locale));
    }
  }

  async function startImport() {
    if (!api) return;
    setImportProgress({
      type: "import.progress",
      importId: "",
      phase: "validate",
      filesProcessed: 0,
      totalFiles: 0,
      bytesProcessed: 0,
      totalBytes: 0,
    });
    try {
      const result = await api.importLibrary();
      if (!result.ok) {
        if (result.error.code === "CANCELLED") {
          setImportProgress(null);
          return;
        }
        throw new LibraryOperationError(result.error);
      }
      setImportValidated(result.value);
      setImportProgress(null);
    } catch (caught) {
      showBlockingError(
        t("dialog.blockingError.importValidateFailed"),
        toMessage(caught, t("toast.importValidateFailed"), locale),
      );
      setImportProgress(null);
    }
  }

  async function startImportZip() {
    if (!api) return;
    setImportProgress({
      type: "import.progress",
      importId: "",
      phase: "validate",
      filesProcessed: 0,
      totalFiles: 0,
      bytesProcessed: 0,
      totalBytes: 0,
    });
    try {
      const result = await api.importLibraryZip();
      if (!result.ok) {
        if (result.error.code === "CANCELLED") {
          setImportProgress(null);
          setNotice(t("toast.importCancelled"));
          return;
        }
        throw new LibraryOperationError(result.error);
      }
      setImportProgress(null);
      await activateImportedLibrary(result.value);
    } catch (caught) {
      showBlockingError(
        t("dialog.blockingError.libraryImportFailed"),
        toMessage(caught, t("toast.zipImportFailed"), locale),
      );
      setImportProgress(null);
    }
  }

  async function activateImportedLibrary(imported: { libraryId: string }) {
    if (!api) {
      throw new Error(t("toast.bridgeUnavailable"));
    }
    let activated = false;
    try {
      const openResult = await api.listOpen();
      if (!openResult.ok) throw new LibraryOperationError(openResult.error);
      const summary =
        openResult.value.find((entry) => entry.libraryId === imported.libraryId) ??
        null;
      if (!summary) {
        throw new Error(t("toast.importFailed"));
      }
      await closeAssetPreview(false);
      activateMetadataSession(summary);
      setPluginJobs(null);
      setHiddenPluginJobActivityId(null);
      setShowTrash(false);
      setShowTagManagement(false);
      setActivePluginSidebarViewId(null);
      setTrashedAssets([]);
      setTrashedAssetCount(0);
      setSidebarFolderScope("all");
      setAssetScope("all");
      setActiveTagId(null);
      setActiveCollectionId(null);
      setActiveSmartCollectionId(null);
      resetNavHistory({ kind: "all" });
      clearDiscoveryControls();
      api.setActiveContext(summary.libraryId);
      await loadContent(summary, "all");
      await refreshRecentLibraries(summary.displayPath);
      activated = true;
      setNotice(t("toast.libraryImportComplete", { name: summary.displayName }));
    } finally {
      setUiState(activated ? "ready" : "idle");
    }
  }

  async function completeImportCopy() {
    if (!api || !importValidated) return;
    // Super-1tio: the validated dialog must disappear the moment the import
    // starts; the persistent activity strip (正在导入资源库) is the only
    // indicator from here until completion.
    const validated = importValidated;
    setImportValidated(null);
    setImportProgress({
      type: "import.progress",
      importId: validated.importId,
      phase: "copy",
      filesProcessed: 0,
      totalFiles: 0,
      bytesProcessed: 0,
      totalBytes: 0,
    });
    try {
      const result = await api.importLibraryCopy({
        importId: validated.importId,
      });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") {
          setNotice(t("toast.importCancelled"));
        } else {
          throw new LibraryOperationError(result.error);
        }
        return;
      }
      setImportProgress(null);
      await activateImportedLibrary(result.value);
    } catch (caught) {
      showBlockingError(
        t("dialog.blockingError.libraryImportFailed"),
        toMessage(caught, t("toast.importFailed"), locale),
      );
      setImportProgress(null);
    }
  }

  async function completeImportInPlace() {
    if (!api || !importValidated) return;
    // Super-1tio: same immediate-dismissal contract as completeImportCopy —
    // the validated dialog closes as soon as the import starts and the
    // persistent activity strip (正在导入资源库) becomes the only indicator.
    const validated = importValidated;
    setImportValidated(null);
    setImportProgress({
      type: "import.progress",
      importId: validated.importId,
      phase: "open",
      filesProcessed: 0,
      totalFiles: 0,
      bytesProcessed: 0,
      totalBytes: 0,
    });
    try {
      const result = await api.importLibraryOpenInPlace({
        importId: validated.importId,
      });
      if (!result.ok) {
        if (result.error.code === "CANCELLED") {
          setNotice(t("toast.importCancelled"));
        } else {
          throw new LibraryOperationError(result.error);
        }
        return;
      }
      setImportProgress(null);
      await activateImportedLibrary(result.value);
    } catch (caught) {
      showBlockingError(
        t("dialog.blockingError.libraryImportFailed"),
        toMessage(caught, t("toast.importFailed"), locale),
      );
      setImportProgress(null);
    }
  }

  const backgroundLibraryId = library?.libraryId ?? null;
  const backgroundContentPortsRef = useRef({ locale, t, setError, setNotice, networkStorage: library?.networkStorage });
  useEffect(() => {
    backgroundContentPortsRef.current = { locale, t, setError, setNotice, networkStorage: library?.networkStorage };
  }, [locale, t, setError, setNotice, library?.networkStorage]);
  useEffect(() => {
    if (!api || !backgroundLibraryId || !metadataController.isCurrent(metadataSession)
      || metadataSession.libraryId !== backgroundLibraryId) return;
    const owner = metadataSession;
    let reloadTimer: number | undefined;
    let disposed = false;
    let pendingAssetEvent: AssetChangeEvent | undefined;
    let pendingNotificationCandidate: AssetChangeEvent | undefined;
    const pendingAiAssetIds = new Set<string>();
    let networkReloadCooldownTimer: number | undefined;
    let lastNetworkReloadAt = 0;
    let assetChangeDebounceTimer: number | undefined;
    // Share the same bounded read for import, ordinary changes and NAS signals.
    // A long read must not accumulate another full query every debounce period.
    const reconciliation = createCoalescedRefresh(async () => {
      if (disposed || !metadataController.isCurrent(owner)) return;
      const event = pendingAssetEvent;
      const notification = pendingNotificationCandidate;
      const aiAssetIds = new Set(pendingAiAssetIds);
      pendingAssetEvent = undefined;
      pendingNotificationCandidate = undefined;
      pendingAiAssetIds.clear();
      const read = reloadCurrentContentRef.current({ awaitHydration: true });
      const generation = contentLoadGenerationRef.current;
      const isCurrent = () => !disposed && metadataController.isCurrent(owner)
        && generation === contentLoadGenerationRef.current;
      await read;
      if (!isCurrent()) return;
      const selected = selectedAssetIdRef.current;
      if (selected && (event || aiAssetIds.has(selected))) {
        await metadataController.request(owner, selected, "primary");
      }
      if (!isCurrent() || !notification) return;
      const { t, setNotice } = backgroundContentPortsRef.current;
      // The scan announced by the status line has settled: retire it before
      // the result notice takes over the stack.
      if (diskSyncProgressOwnerRef.current === "resume") {
        diskSyncProgressOwnerRef.current = undefined;
        setProgress(null);
      }
      if (notification.source === "text-save") {
        setNotice(t("toast.textFileSaved"));
      } else if (notification.source === "watcher") {
        const missing = notification.missingCount
          ? t("toast.diskSyncedMissing", { count: notification.missingCount })
          : "";
        setNotice(t("toast.diskSyncedAuto", { count: notification.changedCount, missing }));
      }
    });
    // Observe one terminal failure for a shared promise, not one catch for
    // each notification attached to that promise while its read is pending.
    let observed: { promise: Promise<void>; reportError: boolean } | undefined;
    const refreshReconciliation = (reportError: boolean) => {
      if (disposed || !metadataController.isCurrent(owner)) return;
      const promise = reconciliation.refresh();
      if (observed?.promise === promise) {
        observed.reportError ||= reportError;
        return promise;
      }
      const observation = { promise, reportError };
      observed = observation;
      const finished = () => { if (observed === observation) observed = undefined; };
      void promise.then(finished, (caught: unknown) => {
        if (observation.reportError && !disposed && metadataController.isCurrent(owner)) {
          const { t, setError, locale } = backgroundContentPortsRef.current;
          setError(toMessage(caught, t("toast.diskChangedRefreshFailed"), locale));
        }
        finished();
      });
      return promise;
    };
    const background = {
      owner,
      request: (assetIds?: readonly string[], options?: { reportError?: boolean }) => {
        if (disposed || !metadataController.isCurrent(owner)) return;
        for (const assetId of assetIds ?? []) pendingAiAssetIds.add(assetId);
        return refreshReconciliation(options?.reportError ?? true);
      },
    };
    backgroundContentRefreshRef.current = background;
    const scheduleSilentReload = () => {
      if (reloadTimer !== undefined) window.clearTimeout(reloadTimer);
      reloadTimer = window.setTimeout(() => {
        reloadTimer = undefined;
        refreshReconciliation(false);
      }, 120);
    };
    const scheduleNetworkLibraryReload = () => {
      const now = Date.now();
      const elapsed = now - lastNetworkReloadAt;
      if (lastNetworkReloadAt === 0 || elapsed >= NETWORK_LIBRARY_RELOAD_INTERVAL_MS) {
        lastNetworkReloadAt = now;
        scheduleSilentReload();
        return;
      }
      // A burst of thumbnail/job writes can bump the shared sequence many
      // times. Keep one trailing refresh so the latest committed asset set is
      // observed without turning every sequence bump into a full search.
      if (networkReloadCooldownTimer !== undefined) return;
      networkReloadCooldownTimer = window.setTimeout(() => {
        networkReloadCooldownTimer = undefined;
        lastNetworkReloadAt = Date.now();
        scheduleSilentReload();
      }, NETWORK_LIBRARY_RELOAD_INTERVAL_MS - elapsed);
    };
    const unsubscribe = api.onAssetsChanged((event) => {
      if (event.libraryId !== owner.libraryId || !metadataController.isCurrent(owner)) return;
      // Domain reconciliation always receives the event, including import and
      // watchers whose presentation alone is suppressed.
      pendingAssetEvent = event;
      metadataController.invalidate(owner, event.assetIds);
      setLayoutThumbnailArtifacts((current) => metadataController.isCurrent(owner)
        ? invalidateChangedAssetArtifacts(current, event) : current);
      scheduleHistoryRefresh();
      // Super-yqrl: while a user import is applying, each committed asset
      // triggers a silent canvas refresh so cards appear one-by-one.
      if (uiStateRef.current === "importing" || importProgressRef.current) {
        scheduleSilentReload();
        return;
      }
      pendingNotificationCandidate = nextAssetNotificationCandidate(pendingNotificationCandidate, event);
      // Super-关联刷新: batch mutations (delete/trash/relink) broadcast one
      // asset.changed per asset — debounce so a 500-asset delete triggers one
      // reconcile instead of 500 queued full reloads. Local removal already
      // cleared the cards; this reload only reconciles derived data.
      if (assetChangeDebounceTimer !== undefined) {
        window.clearTimeout(assetChangeDebounceTimer);
      }
      assetChangeDebounceTimer = window.setTimeout(() => {
        assetChangeDebounceTimer = undefined;
        refreshReconciliation(true);
      }, 300);
    });
    let historyTimer: number | undefined;
    const scheduleHistoryRefresh = () => {
      if (historyTimer !== undefined) window.clearTimeout(historyTimer);
      historyTimer = window.setTimeout(() => {
        historyTimer = undefined;
        void refreshOperationHistory();
      }, 1500);
    };
    const unsubscribeLibraryChanged = api.onLibraryChanged((event) => {
      if (event.libraryId !== owner.libraryId || !metadataController.isCurrent(owner)) return;
      scheduleHistoryRefresh();
      // Cross-process change-sequence bumps are not asset mutation counts.
      // Refresh silently without forging an asset.changed payload.
      const importing =
        uiStateRef.current === "importing" || Boolean(importProgressRef.current);
      const { networkStorage } = backgroundContentPortsRef.current;
      if (shouldRefreshContentForLibraryChange({
        networkStorage,
        importing,
      })) {
        metadataController.invalidate(owner);
        if (!importing && networkStorage === true) {
          scheduleNetworkLibraryReload();
        } else {
          scheduleSilentReload();
        }
        return;
      }
      // revision_artifacts / jobs writes also bump change-sequence. The grid
      // is patched by onThumbnailEvent; a full searchAssets here freezes the
      // canvas after large imports (Super-yti0). Asset-set mutations still
      // arrive on asset.changed. NAS/SMB libraries are the exception: their
      // database change sequence is the cross-instance signal because the
      // other computer's asset.changed event cannot reach this renderer.
    });
    return () => {
      disposed = true;
      reconciliation.dispose();
      if (backgroundContentRefreshRef.current === background) backgroundContentRefreshRef.current = null;
      if (reloadTimer !== undefined) window.clearTimeout(reloadTimer);
      if (networkReloadCooldownTimer !== undefined) {
        window.clearTimeout(networkReloadCooldownTimer);
      }
      if (historyTimer !== undefined) window.clearTimeout(historyTimer);
      if (assetChangeDebounceTimer !== undefined) {
        window.clearTimeout(assetChangeDebounceTimer);
      }
      unsubscribe();
      unsubscribeLibraryChanged();
    };
  }, [api, backgroundLibraryId, metadataController, metadataSession, refreshOperationHistory, setProgress]);

  useEffect(() => {
    if (!api) return;
    return api.onProgress((event) => {
      if (event.type === "export.progress") {
        setExportProgress(event);
        if (event.phase === "complete") {
          setNotice(
            t("toast.exportComplete", {
              files: event.totalFiles,
              bytes: formatBytes(event.totalBytes),
            }),
          );
        } else if (event.phase === "cancelled") {
          setNotice(t("toast.exportCancelled"));
        }
      } else if (event.type === "import.progress") {
        setImportProgress(event);
        if (["complete", "cancelled", "failed"].includes(event.phase)) {
          setImportProgress(null);
          setLibraryTransferKind("import");
        }
      } else if (event.type === "sync.progress") {
        if (event.phase === "complete") {
          setSyncProgress(null);
          // 完成事件 filesDone=0（worker 不携带 report），只弹中性
          // 「已同步」toast；仅当本次同步实际发生过传输（progress 曾
          // 显示 filesTotal>0）才提示，空跑同步不打扰。
          if (syncRunNotifiedRef.current) {
            syncRunNotifiedRef.current = false;
            setNotice(t("settings.sync.statusSynced"));
          }
        } else {
          setSyncProgress(event);
          if (event.filesTotal > 0 && !syncRunNotifiedRef.current) {
            syncRunNotifiedRef.current = true;
            setNotice(t("settings.sync.statusSyncing"));
          }
        }
      }
    });
  }, [api, setNotice, t]);

  const dialogEscapeSnapshot = useMemo((): DialogEscapeSnapshot => {
    return {
      assetRenameOpen: Boolean(assetRenameDialog),
      imageSequenceImportOpen: Boolean(imageSequenceImportOffer),
      imageSequenceDialogOpen: Boolean(imageSequenceDialog),
      batchRelinkOpen: Boolean(batchRelinkPreview),
      restoreOpen: Boolean(restoreDialog),
      moveOpen: Boolean(moveDialog),
      collectionEditorOpen: Boolean(collectionEditor),
      exportDialogOpen,
      importLibraryChooserOpen,
      openLibraryChooserOpen,
      appSettingsOpen,
      librarySettingsOpen,
      appLogOpen,
      scriptSandboxPreviewOpen,
      aboutOpen,
      openSourceLicensesOpen,
      mediaJobsOpen: Boolean(mediaJobsOpen && library !== null),
      linkedRulesEditorOpen: Boolean(linkedRulesEditor),
      convertLinkedOpen: Boolean(convertLinkedDialog.folderId),
      linkedFolderCollectionOpen: linkedFolderCollectionDialog !== null,
      dialogOpen: Boolean(dialog),
      pluginTrustPromptOpen: false,
      fatalAlertOpen: Boolean(fatalAlertMessage),
      aiConnectionFailureOpen: aiConnectionFailureGate.open,
      conflictsImportId: conflictPhase ? (conflicts?.importId ?? null) : null,
      conflictsSubmitting: importConfirmationSubmitting,
    };
  }, [
    assetRenameDialog,
    imageSequenceImportOffer,
    imageSequenceDialog,
    batchRelinkPreview,
    restoreDialog,
    moveDialog,
    collectionEditor,
    exportDialogOpen,
    importLibraryChooserOpen,
    openLibraryChooserOpen,
    appSettingsOpen,
    librarySettingsOpen,
    appLogOpen,
    scriptSandboxPreviewOpen,
    aboutOpen,
    openSourceLicensesOpen,
    mediaJobsOpen,
    library,
    linkedRulesEditor,
    convertLinkedDialog.folderId,
    linkedFolderCollectionDialog,
    dialog,
    fatalAlertMessage,
    aiConnectionFailureGate.open,
    conflicts?.importId,
    importConfirmationSubmitting,
    conflictPhase,
  ]);

  useDialogEscapeDismiss({
    api: api ?? null,
    snapshot: dialogEscapeSnapshot,
    cancelAssetRename,
    cancelImageSequenceImport: () => {
      setImageSequenceImportOffer(null);
      setImageSequenceImportError(null);
    },
    cancelImageSequenceDialog: () => setImageSequenceDialog(null),
    cancelBatchRelink,
    setRestoreDialog,
    setMoveDialog,
    setCollectionEditor,
    setExportDialogOpen,
    setImportLibraryChooserOpen,
    setOpenLibraryChooserOpen,
    setAppSettingsOpen,
    setLibrarySettingsOpen,
    setAppLogOpen,
    setScriptSandboxPreviewOpen,
    setAboutOpen,
    setOpenSourceLicensesOpen,
    setMediaJobsOpen,
    setLinkedRulesEditor,
    resetConvertLinkedDialog: () => {
      setConvertLinkedDialog({ folderId: "", name: "", targetFolderId: "" });
    },
    closeLinkedFolderCollectionDialog: () => setLinkedFolderCollectionDialog(null),
    setDialog: (value) => {
      // Super-kipk: required no-library surface cannot dismiss; Escape returns
      // to the start phase instead of leaving an empty canvas.
      if (value === null && !library) {
        setCreateLibraryPhase("start");
        return;
      }
      setDialog(value);
    },
    setShowCollectionInput,
    setConflicts: (value) => {
      if (value === null) clearImportConflictsUi();
      else presentImportConflicts(value);
    },
    setError,
    onDismissFatalAlert: dismissFatalAlert,
    onAbortAiConnectionFailure: onAiConnectionFailureAbort,
  });

  const dialogFocusTrapActive = Boolean(
    quickStart.active ||
    Boolean(folderCoverTarget && folderCoverTarget.libraryId === library?.libraryId) ||
    dialog ||
      conflicts ||
      assetRenameDialog ||
      batchRelinkPreview ||
      restoreDialog ||
      moveDialog ||
      collectionEditor ||
      exportDialogOpen ||
      importLibraryChooserOpen ||
      openLibraryChooserOpen ||
      appSettingsOpen ||
      librarySettingsOpen ||
      appLogOpen ||
      scriptSandboxPreviewOpen ||
      aboutOpen ||
      openSourceLicensesOpen ||
      Boolean(imageSequenceDialog) ||
      Boolean(imageSequenceImportOffer) ||
      Boolean(fatalAlertMessage) ||
      aiConnectionFailureGate.open ||
      (mediaJobsOpen && library !== null) ||
      linkedRulesEditor ||
      convertLinkedDialog.folderId ||
      linkedFolderCollectionDialog,
  );
  useDialogFocusTrap(dialogFocusTrapActive);

  useWindowsBrowseShortcutBridge({
    shell: shellApi,
    enabled: Boolean(library) && !showTagManagement && !showPluginSidebarView,
    acceleratorsBlocked:
      dialogFocusTrapActive ||
      Boolean(previewAsset) ||
      editableTextFocused,
  });

  useEffect(() => {
    // Super-0rk: freeze shell pointer targets while any modal is open.
    document.body.classList.toggle("super-modal-open", dialogFocusTrapActive);
    return () => {
      document.body.classList.remove("super-modal-open");
    };
  }, [dialogFocusTrapActive]);

  useBrowseCommandKeyboard({
    enabled: Boolean(library) && !showTagManagement && !showPluginSidebarView,
    platform: SHORTCUT_PLATFORM,
    previewOpen: Boolean(previewAsset),
    showTrash,
    activeCollectionId,
    libraryOpen: Boolean(library),
    busy,
    selectedAsset,
    selectedAssets,
    pasteDestinationFolderId: browsePasteDestination,
    diskDeleteAssetIds: diskDeleteKeyboardTargets.assetIds,
    diskDeleteFolderIds: diskDeleteKeyboardTargets.folderIds,
    searchInputRef,
    onOpenExternal: (assetId) => {
      void handleOpenExternal(assetId);
    },
    onTrashManaged: (assetIds) => {
      void trashManagedAssets(assetIds);
    },
    onTrashLinked: (assetIds) => {
      void trashLinkedAssets(assetIds);
    },
    onRename: openAssetRename,
    onCopyFiles: (assetIds) => {
      void handleCopyAssetFiles(assetIds);
    },
    onCopyFilePath: (assetId) => {
      void handleCopyFilePath(assetId);
    },
    onPasteIntoFolder: pasteOsClipboardFiles,
    onRevealInFolder: (assetId) => {
      void handleRevealInFolder(assetId);
    },
    onDiskDelete: (assetIds, folderIds) => {
      requestSelectionDiskDelete([...assetIds], folderIds);
    },
    onPermanentDelete: (assetIds) => {
      void deletePermanentFromTrash([...assetIds]);
    },
    onRemoveFromCurrentCollection: (assetIds) => {
      if (activeCollectionId) {
        void batchRemoveSelectionFromCollection(activeCollectionId, [...assetIds]);
      }
    },
    onRefreshDisk: () => {
      void refreshAssets();
    },
  });

  usePluginShortcutKeyboard({
    enabled: Boolean(library) && !showTagManagement && !showPluginSidebarView,
    platform: SHORTCUT_PLATFORM,
    pluginApi: (window as RendererWindow).super?.plugins,
    libraryId: library?.libraryId,
    refreshKey: pluginSidebarRefreshKey,
    previewOpen: Boolean(previewAsset),
    selectedAssetIds,
    context: pluginSurfaceContext,
  });

  usePluginInputCaptureFanIn({
    shell: shellApi,
    enabled: Boolean(library),
    previewOpen: Boolean(previewAsset),
  });
  usePluginInputCaptureModalSeam({
    shell: shellApi,
    snapshot: dialogEscapeSnapshot,
  });

  useWorkspaceMouseNavigation({
    enabled: Boolean(library),
    onBack: () => {
      void goWorkspaceBack();
    },
    onForward: () => {
      void goWorkspaceForward();
    },
  });

  // Super-166q: macOS Edit → Copy accelerator (custom menu, not role:copy).
  useEffect(() => {
    if (!shellApi) return;
    return shellApi.onCopySelection(() => {
      const target = document.activeElement;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        void shellApi.nativeEditCopy();
        return;
      }
      if (previewAsset || showTrash || !library) {
        void shellApi.nativeEditCopy();
        return;
      }
      const copyIds = selectedAssets
        .filter(
          (asset) => asset.availability === "available" && !asset.deletedAt,
        )
        .map((asset) => asset.assetId);
      if (copyIds.length > 0) {
        void handleCopyAssetFiles(copyIds);
        return;
      }
      void shellApi.nativeEditCopy();
    });
  }, [
    shellApi,
    previewAsset,
    showTrash,
    library,
    selectedAssets,
    handleCopyAssetFiles,
  ]);

  // Capture-phase Escape guard: when context menu is open, stop
  // propagation so the non-capture handler (which clears selection)
  // does not fire on the same Escape key press. Uses stopPropagation()
  // (not stopImmediatePropagation()) to avoid blocking the context-
  // menu's own native capture listener, which is registered first.
  useEffect(() => {
    const onEscapeCapture = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (isImeKeyboardEvent(event)) return;
      if (document.querySelector(".context-menu")) {
        event.stopPropagation();
      }
    };
    document.addEventListener("keydown", onEscapeCapture, true);
    return () => document.removeEventListener("keydown", onEscapeCapture, true);
  }, []);

  useEffect(() => {
    managedImportTargetFolderIdRef.current = undefined;
  }, [library?.libraryId]);

  // 打开库后拉取同步绑定状态（库切换器 link/link-off 图标）。
  const activeLibraryId = library?.libraryId;
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!api || !activeLibraryId) {
        if (!cancelled) setSyncBindingStatus("none");
        return;
      }
      const result = await api.syncGetBinding({ libraryId: activeLibraryId });
      if (cancelled) return;
      if (result.ok && result.value) {
        setSyncBindingStatus(result.value.enabled ? "enabled" : "disabled");
      } else {
        setSyncBindingStatus("none");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, activeLibraryId]);

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target;
      if (
        !library ||
        busy ||
        showTrash ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;

      const hasImage =
        event.clipboardData &&
        Array.from(event.clipboardData.items).some((item) =>
          item.type.startsWith("image/"),
        );
      if (hasImage) {
        event.preventDefault();
        void pasteClipboardImage();
        return;
      }

      if (browsePasteDestination === undefined) return;
      event.preventDefault();
      pasteOsClipboardFiles(browsePasteDestination);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [
    library,
    busy,
    showTrash,
    browsePasteDestination,
    pasteClipboardImage,
    pasteOsClipboardFiles,
  ]);

  // Keyboard ownership must change in the same commit as the visible viewer.
  // A passive listener can still see the just-closed preview when a new card
  // receives Space, swallowing its open action before passive effects run.
  useLayoutEffect(() => {
    if (
      dialog ||
      conflicts ||
      batchRelinkPreview ||
      restoreDialog ||
      collectionEditor
    )
      return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (previewAsset) {
        if (event.key === "Escape" && !document.fullscreenElement) {
          event.preventDefault();
          void (async () => {
            if (previewModalRef.current) {
              await previewModalRef.current.requestClose();
            } else {
              await closeAssetPreview();
            }
          })();
          return;
        }
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          (target instanceof HTMLElement &&
            (target.isContentEditable || target.closest('[role="dialog"]')))
        ) {
          return;
        }
        if (event.key === "ArrowLeft" && previewIndex > 0) {
          event.preventDefault();
          navigateAssetPreview(visibleAssets[previewIndex - 1]!);
          return;
        }
        const deleteAction = viewerDeleteAction(event, SHORTCUT_PLATFORM, previewAsset);
        if (deleteAction && !busy && !viewerDeletePendingRef.current) {
          event.preventDefault();
          viewerDeletePendingRef.current = true;
          const asset = previewAsset, owner = metadataSessionRef.current;
          void (async () => {
            try {
              if (previewModalRef.current && !(await previewModalRef.current.flushBeforeSwitch())) return;
              if (!metadataController.isCurrent(owner)) return;
              await releaseAssetPreviewsBeforeDiskDelete();
              if (!metadataController.isCurrent(owner)) return;
              if (deleteAction === 'disk') await deleteManagedAssetsFromDisk([asset.assetId]);
              else if (asset.locationKind === 'linked') await trashLinkedAssets([asset.assetId]);
              else await trashManagedAssets([asset.assetId]);
            } catch (caught) { setError(toMessage(caught, t('toast.folderDeleteFromDiskFailed'), locale)); }
            finally { viewerDeletePendingRef.current = false; }
          })();
          return;
        }
        if (
          event.key === "ArrowRight" &&
          previewIndex >= 0 &&
          previewIndex < visibleAssets.length - 1
        ) {
          event.preventDefault();
          navigateAssetPreview(visibleAssets[previewIndex + 1]!);
        }
        return;
      }
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement &&
          (target.isContentEditable || target.closest('[role="dialog"]')))
      )
        return;
      if (
        target instanceof HTMLElement &&
        target.closest(
          'button:not(.asset-card), a, [role="button"]:not(.asset-card), [role="menuitem"]',
        )
      )
        return;
      if ((event.key !== "Enter" && event.key !== " ") || event.repeat) return;
      const focusedAssetId = target instanceof HTMLElement
        ? target.closest<HTMLElement>(".asset-card[data-asset-id]")?.dataset.assetId : undefined;
      const keyboardAsset = resolvePreviewKeyboardAsset(focusedAssetId, selectedAsset, visibleAssets);
      if (!keyboardAsset) return;
      event.preventDefault();
      openAssetPreview(keyboardAsset);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [
    batchRelinkPreview,
    closeAssetPreview,
    collectionEditor,
    conflicts,
    dialog,
    previewAsset,
    previewIndex,
    navigateAssetPreview,
    openAssetPreview,
    restoreDialog,
    selectedAsset,
    visibleAssets,
    busy,
    locale,
    metadataController,
    releaseAssetPreviewsBeforeDiskDelete,
    deleteManagedAssetsFromDisk,
    setError,
    t,
    trashLinkedAssets,
    trashManagedAssets,
  ]);

  // macOS three-finger swipe while viewing → previous/next (same order as arrows).
  useEffect(() => {
    if (!previewAsset) return;
    const shellBridge = (window as RendererWindow).super?.shell;
    if (!shellBridge?.onSwipe) return;
    return shellBridge.onSwipe((direction) => {
      if (direction === "left") {
        if (previewIndex >= 0 && previewIndex < visibleAssets.length - 1) {
          navigateAssetPreview(visibleAssets[previewIndex + 1]!);
        }
        return;
      }
      if (direction === "right") {
        if (previewIndex > 0) {
          navigateAssetPreview(visibleAssets[previewIndex - 1]!);
        }
      }
    });
  }, [
    navigateAssetPreview,
    previewAsset,
    previewIndex,
    visibleAssets,
  ]);

  // Super-oy07: sync BrowserWindow focus to document (native macOS traffic lights
  // dim on inactive via hiddenInset; renderer can mirror for shell chrome).
  useEffect(() => {
    const shellBridge = (window as RendererWindow).super?.shell;
    if (!shellBridge?.onWindowFocusChanged) return;
    const apply = (focused: boolean) => {
      document.documentElement.dataset.windowFocused = focused
        ? "true"
        : "false";
    };
    apply(document.hasFocus());
    return shellBridge.onWindowFocusChanged(apply);
  }, []);

  function workspaceTitle() {
    if (!library) return t("scope.workspace");
    if (showTagManagement) return t("scope.tagManagement");
    if (showPluginSidebarView) return activePluginSidebarView?.title ?? t("scope.workspace");
    if (showTrash) return t("scope.trash");
    if (activeTagId) {
      const tag = tags.find((x) => x.tagId === activeTagId);
      return tag
        ? t("scope.tagNamed", { name: tag.name })
        : t("scope.tagFilter");
    }
    if (activeCollectionId) {
      const collection = collections.find(
        (x) => x.collectionId === activeCollectionId,
      );
      return collection
        ? t("scope.collectionNamed", { name: collection.name })
        : t("scope.collectionView");
    }
    if (activeSmartCollectionId) {
      const smart = smartCollections.find(
        (x) => x.collectionId === activeSmartCollectionId,
      );
      return smart
        ? t("scope.smartCollectionScope", { name: smart.name })
        : t("scope.smartCollections");
    }
    if (assetScope === "all") return t("scope.allAssets");
    if (assetScope === "root") return t("scope.rootFolder");
    return selectedFolder?.name ?? t("scope.workspace");
  }

  async function loadAiConfig() {
    if (!api) return;
    const result = await api.getAiConfig();
    if (!result.ok) return;
    setAiApiFormat(
      (result.value.apiFormat as AiApiFormat) ?? "dashscope_native",
    );
    setAiModel(result.value.model ?? "qwen3-vl-plus");
    setAiBaseUrl(result.value.baseUrl ?? "");
    setAiHasKey(result.value.hasKey);
    setAiDescriptionEnabled(result.value.enabledFields.description);
    setAiTagsEnabled(result.value.enabledFields.tags);
    setAiRatingEnabled(result.value.enabledFields.rating);
    setAiForceExistingTags(result.value.analysisSettings.forceExistingTags);
    setAiAnalysisSettings(
      toWireAiAnalysisSettings(
        normalizeAiAnalysisSettings(result.value.analysisSettings),
      ),
    );
    const langs = result.value.languages as
      | Array<"zh-CN" | "en" | "ja" | "ko">
      | undefined;
    setAiLanguages(langs?.length ? [langs[0]!] : ["zh-CN"]);
    setAiConcurrencyLimit(result.value.concurrencyLimit);
    setAiMaxAnalysisImageEdgePx(result.value.maxAnalysisImageEdgePx);
    setAiAutoAnalyzeEnabled(result.value.autoAnalyzeEnabled);
    setAiDisclaimerAccepted(result.value.disclaimerAccepted);
    aiVerifiedFingerprintRef.current = null;
  }

  function aiCredentialFingerprint(): string {
    return [
      aiApiFormat,
      aiModel.trim(),
      aiBaseUrl.trim(),
      aiApiKey.trim() || (aiHasKey ? "__stored__" : ""),
    ].join("\u0001");
  }

  const testAiConnectionFromDialog = useCallback(async (): Promise<{
    success: boolean;
    reason?: string;
  }> => {
    if (!api) return { success: false, reason: t("aiConfig.testFailed") };
    if (!aiApiKey.trim() && !aiHasKey) {
      setAiConnectionState("disconnected");
      setAiConnectionReason(t("aiConfig.testFailed"));
      aiVerifiedFingerprintRef.current = null;
      return { success: false, reason: t("aiConfig.testFailed") };
    }
    setAiConnectionState("connecting");
    setAiConnectionReason(undefined);
    const fingerprint = [
      aiApiFormat,
      aiModel.trim(),
      aiBaseUrl.trim(),
      aiApiKey.trim() || (aiHasKey ? "__stored__" : ""),
    ].join("\u0001");
    const result = await api.testAiConnection({
      apiFormat: aiApiFormat,
      model: aiModel.trim(),
      ...(aiApiKey.trim() ? { apiKey: aiApiKey.trim() } : {}),
      baseUrl: aiBaseUrl.trim() || undefined,
    });
    if (!result.ok) {
      const reason = toMessage(
        result.error,
        t("aiConfig.testFailed"),
        locale,
      );
      setAiConnectionState("error");
      setAiConnectionReason(reason);
      aiVerifiedFingerprintRef.current = null;
      return { success: false, reason };
    }
    if (result.value.success) {
      setAiConnectionState("connected");
      setAiConnectionReason(undefined);
      aiVerifiedFingerprintRef.current = fingerprint;
      aiHeartbeatFailureCountRef.current = 0;
      // Typed key is not on disk until save — only mark ready when stored.
      if (aiHasKey || !aiApiKey.trim()) {
        setAiHasKey(true);
      } else {
        // Probe OK with unsaved key: refresh from disk (still false until save).
        void api.getAiConfig().then((cfg) => {
          if (cfg.ok) setAiHasKey(cfg.value.hasKey);
        });
      }
      return { success: true };
    }
    const reason = result.value.reason ?? t("aiConfig.testFailed");
    setAiConnectionState("error");
    setAiConnectionReason(reason);
    aiVerifiedFingerprintRef.current = null;
    return { success: false, reason };
  }, [
    aiApiFormat,
    aiApiKey,
    aiBaseUrl,
    aiHasKey,
    aiModel,
    api,
    locale,
    t,
  ]);

  type AiConfigPersistOverrides = {
    maxAnalysisImageEdgePx?: number;
    concurrencyLimit?: number;
    analysisSettings?: AiAnalysisSettingsWire;
  };

  async function persistAiConfig(
    overrides: AiConfigPersistOverrides = {},
    options: {
      showNotice?: boolean;
      clearApiKeyDraft?: boolean;
      verifyConnection?: boolean;
    } = {},
  ): Promise<boolean> {
    const {
      showNotice = true,
      clearApiKeyDraft = false,
      verifyConnection = false,
    } = options;
    if (!api) return false;
    const draft = aiConfigPersistDraftRef.current;
    if (!draft.apiKey.trim() && !draft.hasKey) {
      if (showNotice) {
        setError(t("toast.aiConfigSaveFailed"));
      }
      return false;
    }
    const result = await api.setAiConfig({
      apiFormat: draft.apiFormat,
      model: draft.model,
      baseUrl: draft.baseUrl.trim(),
      ...(draft.apiKey.trim() ? { apiKey: draft.apiKey.trim() } : {}),
      enabledFields: {
        description: draft.descriptionEnabled,
        tags: draft.tagsEnabled,
        rating: draft.ratingEnabled,
      },
      analysisSettings: {
        ...(overrides.analysisSettings ?? draft.analysisSettings),
        forceExistingTags: draft.forceExistingTags,
      },
      languages: draft.languages.length > 0 ? [draft.languages[0]!] : ["zh-CN"],
      concurrencyLimit: overrides.concurrencyLimit ?? draft.concurrencyLimit,
      maxAnalysisImageEdgePx:
        overrides.maxAnalysisImageEdgePx ?? draft.maxAnalysisImageEdgePx,
      autoAnalyzeEnabled: draft.autoAnalyzeEnabled,
      disclaimerAccepted: draft.disclaimerAccepted,
    });
    if (!result.ok) {
      if (showNotice) {
        setError(toMessage(result.error, t("toast.aiConfigSaveFailed"), locale));
      }
      return false;
    }
    setAiHasKey(true);
    if (clearApiKeyDraft) setAiApiKey("");
    if (showNotice) setNotice(t("toast.aiConfigSaved"));
    if (verifyConnection) {
      setAiSaveVerifying(true);
      try {
        const connection = await testAiConnectionFromDialog();
        if (connection.success) {
          setAiConnectionReason(undefined);
        }
      } finally {
        setAiSaveVerifying(false);
      }
    }
    return true;
  }

  function commitAiMaxAnalysisImageEdgePx(value: number) {
    setAiMaxAnalysisImageEdgePx(value);
    aiConfigPersistDraftRef.current.maxAnalysisImageEdgePx = value;
    void persistAiConfig({ maxAnalysisImageEdgePx: value });
  }

  function commitAiConcurrencyLimit(value: number) {
    setAiConcurrencyLimit(value);
    aiConfigPersistDraftRef.current.concurrencyLimit = value;
    void persistAiConfig({ concurrencyLimit: value });
  }

  function commitAiAnalysisSettingsPatch(
    patch: Partial<AiAnalysisSettingsWire>,
  ) {
    const next = { ...aiAnalysisSettings, ...patch };
    setAiAnalysisSettings(next);
    aiConfigPersistDraftRef.current.analysisSettings = next;
    void persistAiConfig({ analysisSettings: next });
  }

  async function saveAiConfig() {
    if (!api || (!aiApiKey.trim() && !aiHasKey)) return;
    const alreadyVerified =
      aiVerifiedFingerprintRef.current === aiCredentialFingerprint() &&
      aiConnectionState === "connected";
    const ok = await persistAiConfig(
      {},
      {
        showNotice: true,
        clearApiKeyDraft: true,
        verifyConnection: !alreadyVerified,
      },
    );
    if (!ok) return;
    if (alreadyVerified) {
      setAiConnectionReason(undefined);
      setAiSaveVerifying(false);
    }
  }

  useEffect(() => {
    const aiSettingsOpen =
      appSettingsOpen && appSettingsCategory === "ai";
    if (!aiSettingsOpen) {
      aiAutoConnectAttemptedRef.current = false;
      return;
    }
    if (!aiHasKey || aiAutoConnectAttemptedRef.current) return;
    aiAutoConnectAttemptedRef.current = true;
    void testAiConnectionFromDialog();
  }, [
    appSettingsOpen,
    appSettingsCategory,
    aiHasKey,
    testAiConnectionFromDialog,
  ]);

  useEffect(() => {
    if (!appSettingsOpen || appSettingsCategory !== "ai") return;
    void loadAiConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload when AI settings surface opens
  }, [appSettingsOpen, appSettingsCategory]);

  useEffect(() => {
    if (!librarySettingsOpen || !api || !library) return;
    void api.getGitignore({ libraryId: library.libraryId }).then((gitignoreResult) => {
      if (gitignoreResult.ok) setGitignoreContent(gitignoreResult.value.content);
    });
  }, [librarySettingsOpen, api, library]);

  const probeStoredAiConnection = useCallback(async (): Promise<boolean> => {
    if (!api) return false;
    if (!shouldRunAiConnectionHeartbeat(aiHasKey)) {
      setAiConnectionState("disconnected");
      setAiConnectionReason(undefined);
      aiVerifiedFingerprintRef.current = null;
      return false;
    }
    setAiConnectionState((prev) =>
      prev === "connected" || prev === "connecting" ? prev : "connecting",
    );
    const cfg = await api.getAiConfig();
    if (!cfg.ok || !cfg.value.hasKey || !cfg.value.apiFormat || !cfg.value.model) {
      setAiConnectionState("disconnected");
      setAiConnectionReason(t("aiConfig.testFailed"));
      aiVerifiedFingerprintRef.current = null;
      return false;
    }
    const result = await api.testAiConnection({
      apiFormat: cfg.value.apiFormat,
      model: cfg.value.model,
      baseUrl: cfg.value.baseUrl.trim() || undefined,
    });
    if (!result.ok) {
      setAiConnectionState("error");
      setAiConnectionReason(
        toMessage(result.error, t("aiConfig.testFailed"), locale),
      );
      aiVerifiedFingerprintRef.current = null;
      return false;
    }
    if (result.value.success) {
      setAiConnectionState("connected");
      setAiConnectionReason(undefined);
      aiVerifiedFingerprintRef.current = [
        cfg.value.apiFormat,
        cfg.value.model.trim(),
        cfg.value.baseUrl.trim(),
        "__stored__",
      ].join("\u0001");
      return true;
    }
    setAiConnectionState("error");
    setAiConnectionReason(result.value.reason ?? t("aiConfig.testFailed"));
    aiVerifiedFingerprintRef.current = null;
    return false;
  }, [api, aiHasKey, locale, t]);

  useEffect(() => {
    if (!shouldRunAiConnectionHeartbeat(aiHasKey)) {
      return;
    }
    let timer: number | undefined;
    let disposed = false;
    const stop = () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timer = undefined;
      }
    };
    const schedule = (delay: number) => {
      timer = window.setTimeout(() => {
        timer = undefined;
        void run();
      }, delay);
    };
    const run = async () => {
      if (!shouldRunAiConnectionHeartbeat(aiHasKey, document.hidden)) return;
      const connected = await probeStoredAiConnection();
      if (disposed || document.hidden) return;
      aiHeartbeatFailureCountRef.current = connected
        ? 0
        : aiHeartbeatFailureCountRef.current + 1;
      schedule(aiConnectionHeartbeatDelay(aiHeartbeatFailureCountRef.current));
    };
    const start = () => {
      if (!shouldRunAiConnectionHeartbeat(aiHasKey, document.hidden)) return;
      void run();
    };
    const onVisibilityChange = () => {
      stop();
      start();
    };
    start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      disposed = true;
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [aiHasKey, probeStoredAiConnection]);

  async function fetchAiModelsFromDialog(): Promise<{
    models: string[];
    reason?: string;
  }> {
    if (!api) return { models: [], reason: t("aiConfig.fetchModelsFailed") };
    const result = await api.listAiModels({
      apiFormat: aiApiFormat,
      ...(aiApiKey.trim() ? { apiKey: aiApiKey.trim() } : {}),
      baseUrl: aiBaseUrl.trim() || undefined,
    });
    if (!result.ok) {
      return {
        models: [],
        reason: toMessage(
          result.error,
          t("aiConfig.fetchModelsFailed"),
          locale,
        ),
      };
    }
    return {
      models: result.value.models,
      reason: result.value.reason,
    };
  }

  async function handleAnalyzeClick(
    assetId = selectedAssetId,
    batchIds?: readonly string[],
  ) {
    if (!api || !library) {
      setError(t("toast.aiAnalyzeFailed"));
      return;
    }
    const targetIds = [
      ...new Set(
        (batchIds && batchIds.length > 0
          ? batchIds
          : assetId
            ? [assetId]
            : []
        ).filter(Boolean),
      ),
    ] as string[];
    if (targetIds.length === 0) {
      setError(t("toast.aiAnalyzeNoAsset"));
      return;
    }
    if (!aiHasKey) {
      setError(t("command.reason.aiNotConfigured"));
      void loadAiConfig();
      return;
    }
    try {
      const status = await api.getAiJobStatus({ libraryId: library.libraryId });
      if (status.ok) {
        setAiJobs(status.value);
        notifyAiConnectionBatchStarted(status.value.jobs);
      } else {
        notifyAiConnectionBatchStarted(aiJobs?.jobs ?? []);
      }
    } catch {
      notifyAiConnectionBatchStarted(aiJobs?.jobs ?? []);
    }
    try {
      const result = await api.analyzeAssets({
        libraryId: library.libraryId,
        assetIds: targetIds,
      });
      if (!result.ok) {
        setError(toMessage(result.error, t("toast.aiAnalyzeFailed"), locale));
        return;
      }
      const jobIds = result.value.jobIds;
      const skippedCount = result.value.skippedAssetIds.length;
      if (jobIds.length === 0) {
        if (skippedCount > 0) {
          // 全部跳过（已有分析结果）——8-09 WIP 恢复：跳过不是失败
          setNotice(t("toast.aiAnalyzeSkippedBatch", { count: skippedCount }));
        } else {
          setError(t("toast.aiAnalyzeFailed"));
        }
        return;
      }
      aiBatchStatusRequestRef.current++;
      aiBatchJobIdsRef.current = jobIds;
      aiBatchSkippedCountRef.current = skippedCount;
      aiBatchSkippedAssetsRef.current = result.value.skippedAssets;
      aiBatchReviewFolderNameRef.current = null;
      lastAiBatchJobIdsRef.current = jobIds;
      analyzingAssetIdRef.current = targetIds[0] ?? null;
      lastAiBatchAssetIdRef.current = analyzingAssetIdRef.current;
      analyzingBatchSizeRef.current = jobIds.length + skippedCount;
      setAiBatchProgress(
        computeAiBatchProgressForJobs(jobIds, [], { skipped: skippedCount }),
      );
      flushSync(() => {
        aiAnalyzingRef.current = true;
        setAiAnalyzing(true);
        setAiProgressBannerVisible(true);
      });
      // The fixed workspace progress banner is the only in-progress signal.
      // A transient notice duplicates it and can hide more important feedback.
      void loadAiJobs(true);
      void refreshAiBatchStatus();
    } catch (caught) {
      setError(toMessage(caught, t("toast.aiAnalyzeFailed"), locale));
    }
  }

  async function handleClearAiContent(assetIds: string[]) {
    const owner = metadataSession;
    if (!api || !library || assetIds.length === 0 || !metadataController.isCurrent(owner)) return;
    // Product brief: batch clear requires confirmation (UI gate; worker only
    // enforces confirm for folder/library scopes).
    if (
      assetIds.length > 1 &&
      !confirm(
        t("toast.aiContentClearConfirm", { count: String(assetIds.length) }),
      )
    ) {
      return;
    }
    try {
      const result = await api.clearAiContent({
        libraryId: library.libraryId,
        scope: { kind: "asset", assetIds },
        confirm: assetIds.length > 1,
      });
      if (!metadataController.isCurrent(owner)) return;
      if (!result.ok) {
        setError(
          toMessage(result.error, t("toast.aiContentClearFailed"), locale),
        );
        return;
      }
      metadataController.invalidate(owner, assetIds);
      if (
        selectedAssetId &&
        assetIds.includes(selectedAssetId)
      ) {
        setAiContent(null);
      }
      // Toast + list refresh also arrive via onAiCleared.
    } catch (caught) {
      if (!metadataController.isCurrent(owner)) return;
      setError(toMessage(caught, t("toast.aiContentClearFailed"), locale));
    }
  }

  async function loadMediaJobs(quiet = false) {
    if (!api || !library) return;
    if (!quiet) setMediaJobsLoading(true);
    try {
      const result = await api.listMediaJobs({ libraryId: library.libraryId });
      if (!result.ok) {
        if (!quiet) setError(toMessage(result.error, t("toast.mediaJobsLoadFailed"), locale));
        return;
      }
      setMediaJobs(result.value);
    } catch {
      if (!quiet) setError(t("toast.mediaJobsLoadNoResponse"));
    } finally {
      if (!quiet) setMediaJobsLoading(false);
    }
  }

  async function loadAiJobs(quiet = false) {
    if (!api || !library) return;
    if (!quiet) setMediaJobsLoading(true);
    try {
      const result = await api.getAiJobStatus({ libraryId: library.libraryId });
      if (!result.ok) {
        if (!quiet) setError(toMessage(result.error, t("toast.aiJobsLoadFailed"), locale));
        return;
      }
      setAiJobs(result.value);
    } catch {
      if (!quiet) setError(t("toast.aiJobsLoadNoResponse"));
    } finally {
      if (!quiet) setMediaJobsLoading(false);
    }
  }

  async function refreshAiBatchStatus() {
    const owner = metadataSession;
    if (!api || !library || !metadataController.isCurrent(owner)) return;
    const jobIds = aiBatchJobIdsRef.current;
    if (jobIds.length === 0) return;
    const requestNumber = ++aiBatchStatusRequestRef.current;
    try {
      const result = await api.getAiJobStatus({
        libraryId: library.libraryId,
        jobIds,
      });
      if (
        !metadataController.isCurrent(owner) ||
        !result.ok ||
        requestNumber !== aiBatchStatusRequestRef.current ||
        aiBatchJobIdsRef.current !== jobIds
      ) {
        return;
      }
      const progress = computeAiBatchProgressForJobs(jobIds, result.value.jobs, {
        skipped: aiBatchSkippedCountRef.current,
      });
      setAiBatchProgress(progress);
      if (progress.done < progress.batchTotal) return;
      metadataController.invalidate(owner, result.value.jobs.filter((job) => job.status === "succeeded").map((job) => job.assetId));

      // Completion is defined by this batch's durable job IDs, not by the
      // whole library becoming idle. Other manual or automatic jobs may run.
      aiBatchJobIdsRef.current = [];
      aiBatchStatusRequestRef.current++;
      const reviewFolderName = aiBatchReviewFolderNameRef.current;
      const skippedReviewItems = aiBatchSkippedAssetsRef.current;
      const pendingAssetId = analyzingAssetIdRef.current;
      const batchSize = analyzingBatchSizeRef.current;
      aiAnalyzingRef.current = false;
      analyzingAssetIdRef.current = null;
      analyzingBatchSizeRef.current = 0;
      setAiAnalyzing(false);
      setAiBatchProgress(null);

      if (reviewFolderName) {
        const toReviewItem = (job: AiJobStatus["jobs"][number]): AiBatchReviewItem => ({
          assetId: job.assetId,
          assetName: job.assetName ?? job.assetId,
          detail: job.errorDetail ?? job.errorCode,
        });
        setAiBatchReview({
          folderName: reviewFolderName,
          succeeded: result.value.jobs
            .filter((job) => job.status === "succeeded")
            .map(toReviewItem),
          failed: result.value.jobs
            .filter((job) => job.status === "failed")
            .map(toReviewItem),
          skipped: skippedReviewItems,
          cancelled: result.value.jobs
            .filter((job) => job.status === "cancelled")
            .map(toReviewItem),
        });
      }
      aiBatchSkippedAssetsRef.current = [];
      aiBatchReviewFolderNameRef.current = null;

      const detail = summarizeAiFailureCodes(
        collectRecentAiFailureCodes(result.value.jobs),
        locale,
      );
      const showTotalFailure = () => {
        showBlockingError(
          t("dialog.aiAnalyzeFailure.title"),
          detail
            ? t("toast.aiAnalyzeFailedDetail", { detail })
            : t("toast.aiAnalyzeFailed"),
        );
      };
      const showSingleFailure = () => {
        setError(
          detail
            ? t("toast.aiAnalyzeFailedDetail", { detail })
            : t("toast.aiAnalyzeFailed"),
        );
      };

      const failedOutcomes = progress.failed;
      if (failedOutcomes > 0) {
        if (progress.succeeded === 0 && progress.cancelled === 0) {
          if (pendingAssetId && batchSize <= 1) showSingleFailure();
          else showTotalFailure();
        } else {
          setNotice(
            t("toast.aiAnalyzeDoneBatch", {
              succeeded: progress.succeeded,
              failed: failedOutcomes,
            }) +
              (progress.skipped > 0
                ? t("toast.aiAnalyzeSkippedSuffix", { count: progress.skipped })
                : "") +
              (detail ? ` ${detail}` : ""),
          );
        }
      } else if (progress.cancelled > 0) {
        setNotice(t("toast.aiAnalyzeStopped"));
      } else if (batchSize > 1) {
        setNotice(
          t("toast.aiAnalyzeDoneBatch", {
            succeeded: progress.succeeded,
            failed: 0,
          }) +
            (progress.skipped > 0
              ? t("toast.aiAnalyzeSkippedSuffix", { count: progress.skipped })
              : ""),
        );
      } else if (batchSize > 0) {
        setNotice(t("toast.aiAnalyzeDone"));
      }
      const background = backgroundContentRefreshRef.current;
      if (background?.owner === owner) {
        background.request(result.value.jobs.filter((job) => job.status === "succeeded").map((job) => job.assetId));
      }
    } catch {
      // A transient status query must not finish or miscount an active batch;
      // the next throttled progress event will retry this refresh.
    }
  }
  refreshAiBatchStatusRef.current = () => {
    void refreshAiBatchStatus();
  };

  useEffect(() => {
    if (!taskStatusLibraryId || !api) return;
    let active = true;
    const poll = async () => {
      try {
        // Wait for every request before allowing the next poll, even when one
        // bridge request rejects during a Worker restart.
        const [media, ai, plugin, linkedRemoval, linkedIndex] = await Promise.allSettled([
          api.listMediaJobs({ libraryId: taskStatusLibraryId }),
          api.getAiJobStatus({ libraryId: taskStatusLibraryId }),
          api.listPluginJobs({ libraryId: taskStatusLibraryId }),
          api.listLinkedFolderRemovalJobs({ libraryId: taskStatusLibraryId }),
          api.listLinkedFolderIndexJobs({ libraryId: taskStatusLibraryId }),
        ]);
        if (active && media.status === "fulfilled" && media.value.ok) setMediaJobs(media.value.value);
        if (active && ai.status === "fulfilled" && ai.value.ok) setAiJobs(ai.value.value);
        if (active && plugin.status === "fulfilled" && plugin.value.ok) setPluginJobs(plugin.value.value);
        if (active && linkedRemoval.status === "fulfilled" && linkedRemoval.value.ok) setLinkedFolderRemovalJobs(linkedRemoval.value.value);
        if (active && linkedIndex.status === "fulfilled" && linkedIndex.value.ok) setLinkedFolderIndexJobs(linkedIndex.value.value);
      } catch {
        // Keep the last known task state during a transient Worker restart.
      } finally {
        if (active) setMediaJobsLoading(false);
      }
    };
    const controller = createSerialPoll(poll, 2_000);
    taskStatusPollRef.current = controller;
    void controller.refresh();
    return () => {
      active = false;
      controller.dispose();
      if (taskStatusPollRef.current === controller) taskStatusPollRef.current = null;
    };
  }, [api, taskStatusLibraryId]);

  useEffect(() => {
    const controller = taskStatusPollRef.current;
    if (!controller) return;
    controller.setIntervalMs(mediaJobsOpen ? 1_000 : 2_000);
    if (mediaJobsOpen) {
      const initial = window.setTimeout(() => {
        setMediaJobsLoading(true);
        void controller.refresh();
      }, 0);
      return () => window.clearTimeout(initial);
    }
  }, [api, taskStatusLibraryId, mediaJobsOpen]);

  async function controlMediaJobs(
    action: "pause" | "resume" | "cancel" | "retry",
    jobIds?: string[],
  ) {
    if (!api || !library) return;
    setMediaJobsLoading(true);
    try {
      const result =
        action === "pause"
          ? await api.pauseMediaJobs({ libraryId: library.libraryId, jobIds })
          : action === "resume"
            ? await api.resumeMediaJobs({
                libraryId: library.libraryId,
                jobIds,
              })
            : action === "cancel"
              ? await api.cancelMediaJobs({
                  libraryId: library.libraryId,
                  jobIds,
                })
              : await api.retryMediaJobs({
                  libraryId: library.libraryId,
                  jobIds: jobIds ?? [],
                });
      if (!result.ok) {
        setError(toMessage(result.error, t("toast.mediaJobsOpFailed"), locale));
        return;
      }
      await loadMediaJobs(true);
    } catch {
      setError(t("toast.mediaJobsOpNoResponse"));
    } finally {
      setMediaJobsLoading(false);
    }
  }

  async function handleInspectorAnalyze(assetId: string) {
    if (!api || !library) return;
    const isReanalysis = aiContent?.assetId === assetId;
    if (!isReanalysis) {
      await handleAnalyzeClick(assetId);
      return;
    }
    if (!aiHasKey) {
      setError(t("command.reason.aiNotConfigured"));
      return;
    }
    const result = await api.analyzeAsset({ libraryId: library.libraryId, assetId });
    if (!result.ok) {
      setError(toMessage(result.error, t("toast.aiAnalyzeFailed"), locale));
      return;
    }
    setNotice("已开始重新分析；新结果将在右侧栏等待你的确认。");
  }

  async function analyzeUnanalyzedFolder(folderId: string, name: string) {
    if (!api || !library || !aiHasKey) {
      setError(t("command.reason.aiNotConfigured"));
      return;
    }
    if (aiAnalyzingRef.current) {
      setNotice("已有 AI 批量分析正在进行，请等待完成或先停止该任务。");
      return;
    }
    const scoped = await api.searchAssets({
      libraryId: library.libraryId,
      scope: { kind: "folder", folderId, recursive: true },
      idsOnly: true,
      scopeMode: true,
    });
    if (!scoped.ok) {
      setError(toMessage(scoped.error, t("toast.aiAnalyzeFailed"), locale));
      return;
    }
    const assetIds = scoped.value.assetIds ?? [];
    if (assetIds.length === 0) {
      setNotice(`${name} 中没有可分析的素材。`);
      return;
    }
    const jobIds: string[] = [];
    const skippedAssetIds: string[] = [];
    const skippedAssets: AiBatchReviewItem[] = [];
    for (let offset = 0; offset < assetIds.length; offset += 10_000) {
      const result = await api.analyzeAssets({
        libraryId: library.libraryId,
        assetIds: assetIds.slice(offset, offset + 10_000),
      });
      if (!result.ok) {
        setError(toMessage(result.error, t("toast.aiAnalyzeFailed"), locale));
        return;
      }
      jobIds.push(...result.value.jobIds);
      skippedAssetIds.push(...result.value.skippedAssetIds);
      skippedAssets.push(...result.value.skippedAssets);
    }
    if (jobIds.length === 0) {
      setAiBatchReview({
        folderName: name,
        succeeded: [],
        failed: [],
        skipped: skippedAssets,
        cancelled: [],
      });
      setNotice(`${name} 中的素材均已分析或不支持分析。`);
      return;
    }
    aiBatchStatusRequestRef.current++;
    aiBatchJobIdsRef.current = jobIds;
    aiBatchSkippedCountRef.current = skippedAssetIds.length;
    aiBatchSkippedAssetsRef.current = skippedAssets;
    aiBatchReviewFolderNameRef.current = name;
    lastAiBatchJobIdsRef.current = jobIds;
    analyzingAssetIdRef.current = null;
    lastAiBatchAssetIdRef.current = null;
    analyzingBatchSizeRef.current = jobIds.length + skippedAssetIds.length;
    setAiBatchProgress(computeAiBatchProgressForJobs(jobIds, [], { skipped: skippedAssetIds.length }));
    aiAnalyzingRef.current = true;
    setAiAnalyzing(true);
    setAiProgressBannerVisible(true);
    setNotice(`已将 ${name} 的 ${jobIds.length} 项未分析素材加入 AI 队列。`);
    void loadAiJobs(true);
    void refreshAiBatchStatus();
  }

  async function setFolderAutoAiAnalysis(enabled: boolean) {
    if (!api || !library || !activeFolderAiTarget) return;
    const result = await api.setFolderAutoAiAnalysis({
      libraryId: library.libraryId,
      folderId: activeFolderAiTarget.folderId,
      enabled,
    });
    if (!result.ok) {
      setError(toMessage(result.error, "无法更新文件夹的自动 AI 分析设置。", locale));
      return;
    }
    const updateFolder = <T extends { folderId: string; autoAiAnalysis?: boolean; linkedFolderId?: string }>(folder: T): T =>
      folder.folderId === result.value.folderId || folder.linkedFolderId === result.value.folderId
        ? { ...folder, autoAiAnalysis: result.value.autoAiAnalysis }
        : folder;
    setFolders((current) => current.map(updateFolder));
    setLinkedFolders((current) => current.map(updateFolder));
    setNotice(
      enabled
        ? `${activeFolderAiTarget.name} 已开启自动 AI 分析。`
        : `${activeFolderAiTarget.name} 已关闭自动 AI 分析。`,
    );
  }

  async function resolveAiReanalysis(assetId: string, accept: boolean) {
    const owner = metadataSession;
    if (!api || !library || !metadataController.isCurrent(owner)) return;
    const result = await api.resolveAiReanalysis({ libraryId: library.libraryId, assetId, accept });
    if (!metadataController.isCurrent(owner)) return;
    if (!result.ok) {
      setError(toMessage(result.error, t("toast.aiAnalyzeFailed"), locale));
      return;
    }
    metadataController.invalidate(owner, [assetId]);
    await loadAiContentForAsset(assetId);
    if (!metadataController.isCurrent(owner)) return;
    setNotice(accept ? "已采用新的 AI 分析结果" : "已保留原有 AI 分析结果");
  }

  async function controlLinkedFolderRemoval(
    action: "pause" | "resume",
    jobIds?: string[],
  ) {
    if (!api || !library) return;
    setMediaJobsLoading(true);
    try {
      const result = action === "pause"
        ? await api.pauseLinkedFolderRemovalJobs({ libraryId: library.libraryId, jobIds })
        : await api.resumeLinkedFolderRemovalJobs({ libraryId: library.libraryId, jobIds });
      if (!result.ok) {
        setError(toMessage(result.error, t("toast.mediaJobsOpFailed"), locale));
        return;
      }
      const jobs = await api.listLinkedFolderRemovalJobs({ libraryId: library.libraryId });
      if (jobs.ok) setLinkedFolderRemovalJobs(jobs.value);
    } catch {
      setError(t("toast.mediaJobsOpNoResponse"));
    } finally {
      setMediaJobsLoading(false);
    }
  }

  async function controlLinkedFolderIndex(
    action: "pause" | "resume",
    jobIds?: string[],
  ) {
    if (!api || !library) return;
    setMediaJobsLoading(true);
    try {
      const result = action === "pause"
        ? await api.pauseLinkedFolderIndexJobs({ libraryId: library.libraryId, jobIds })
        : await api.resumeLinkedFolderIndexJobs({ libraryId: library.libraryId, jobIds });
      if (!result.ok) {
        setError(toMessage(result.error, t("toast.mediaJobsOpFailed"), locale));
        return;
      }
      const jobs = await api.listLinkedFolderIndexJobs({ libraryId: library.libraryId });
      if (jobs.ok) setLinkedFolderIndexJobs(jobs.value);
    } catch {
      setError(t("toast.mediaJobsOpNoResponse"));
    } finally {
      setMediaJobsLoading(false);
    }
  }

  async function controlAiJobs(
    action: "pause" | "resume" | "cancel" | "retry",
    jobIds?: string[],
  ) {
    if (!api || !library) return;
    try {
      const result =
        action === "pause"
          ? await api.pauseAiJobs({ libraryId: library.libraryId, jobIds })
          : action === "resume"
            ? await api.resumeAiJobs({ libraryId: library.libraryId, jobIds })
            : action === "cancel"
              ? await api.cancelAiJobs({ libraryId: library.libraryId, jobIds })
              : await api.retryAiJobs({
                  libraryId: library.libraryId,
                  jobIds: jobIds ?? [],
                });
      if (!result.ok) {
        setError(toMessage(result.error, t("toast.aiJobsOpFailed"), locale));
        return;
      }
      if (action === "cancel") {
        const activeJobIds = aiBatchJobIdsRef.current;
        const affectsActiveBatch = cancellationAffectsAiBatch(activeJobIds, jobIds);
        if (!jobIds) {
          // The workspace Stop control cancels the whole queue, including the
          // active batch. A panel action with explicit ids must not erase
          // unrelated or partially cancelled batch tracking.
          aiBatchJobIdsRef.current = [];
          aiBatchSkippedCountRef.current = 0;
          aiBatchSkippedAssetsRef.current = [];
          aiBatchReviewFolderNameRef.current = null;
          lastAiBatchJobIdsRef.current = [];
          lastAiBatchAssetIdRef.current = null;
          aiBatchStatusRequestRef.current++;
          aiAnalyzingRef.current = false;
          analyzingAssetIdRef.current = null;
          analyzingBatchSizeRef.current = 0;
          setAiAnalyzing(false);
          setAiBatchProgress(null);
          setNotice(t("toast.aiAnalyzeStopped"));
        } else if (affectsActiveBatch) {
          // Keep the full ID set: the next status refresh records cancelled
          // jobs alongside any remaining success/failure outcomes.
          void refreshAiBatchStatus();
        }
      }
      await loadAiJobs(true);
    } catch {
      setError(t("toast.aiJobsOpNoResponse"));
    }
  }
  controlAiJobsRef.current = controlAiJobs;

  const mainMenuSections = buildMainMenuSections({
    locale,
    platform: SHORTCUT_PLATFORM,
    state: {
      libraryOpen: Boolean(library),
      busy,
      hasUndoableOperation: editableTextFocused
        || (operationHistory?.undoTop !== null && operationHistory?.undoTop !== undefined),
      hasRedoableOperation: editableTextFocused
        || (operationHistory?.redoTop !== null && operationHistory?.redoTop !== undefined),
      undoLabel: operationHistory?.undoTop === null || operationHistory?.undoTop === undefined
        ? undefined
        : t("shell.mainMenuUndoCount", { count: operationHistory.undoTop.affectedCount }),
      redoLabel: operationHistory?.redoTop === null || operationHistory?.redoTop === undefined
        ? undefined
        : t("shell.mainMenuRedoCount", { count: operationHistory.redoTop.affectedCount }),
      hasSelectedAssets: selectedAssetIds.length > 0,
      hasPasteTarget: browsePasteDestination !== undefined,
      hasBrowseAssets: browseScopeAssetIds.length > 0,
    },
    actions: {
      createLibrary: () => {
        setDialogValue(t("shell.myLibrary"));
        setCreateLibraryPhase("form");
        setDialog("library");
      },
      openLibrary: () => {
        setImportLibraryChooserOpen(false);
        setOpenLibraryChooserOpen(true);
      },
      closeLibrary: () => void closeLibrary(),
      removeLibrary: () => void removeLibrary(),
      deleteLibraryFromDisk: requestDeleteLibraryFromDisk,
      importFiles: () => void importAssets("files"),
      importFolder: () => void importAssets("folder"),
      importLinkedFolder: () => void importFolderAsLinked(),
      importLibrary: () => {
        setOpenLibraryChooserOpen(false);
        setImportLibraryChooserOpen(true);
      },
      exportLibrary: () => setExportDialogOpen(true),
      openLibrarySettings: () => {
        setAppSettingsOpen(false);
        setLibrarySettingsOpen(true);
      },
      undo: () => void undoLastFileOp(),
      redo: () => void redoLastOperation(),
      copySelection: () => {
        const copyIds = selectedAssets
          .filter((asset) => asset.availability === "available" && !asset.deletedAt)
          .map((asset) => asset.assetId);
        if (copyIds.length > 0) void handleCopyAssetFiles(copyIds);
      },
      paste: () => {
        if (browsePasteDestination !== undefined) {
          pasteOsClipboardFiles(browsePasteDestination);
        }
      },
      selectAll: () => void selectAllBrowseScope(),
      invertSelection: () => void invertBrowseScope(),
      clearSelection: clearAssetSelection,
      openSettings: () => {
        setAppSettingsCategory("general");
        setAppSettingsOpen(true);
      },
      openBackgroundJobs: () => setMediaJobsOpen(true),
      openAppLog,
      openAbout,
    },
  });

  // macOS keeps a native menu bar. Route its commands through the same
  // canonical renderer menu actions used by the Windows in-app menu so the
  // two platforms expose identical product functionality.
  useEffect(() => {
    if (!shellApi) return;
    const findMenuItem = (
      items: readonly MainMenuItem[],
      id: string,
    ): MainMenuItem | undefined => {
      for (const item of items) {
        if (item.id === id) return item;
        const nested = item.submenu === undefined
          ? undefined
          : findMenuItem(item.submenu, id);
        if (nested) return nested;
      }
      return undefined;
    };
    return shellApi.onApplicationMenuCommand((command: ApplicationMenuCommand) => {
      if (command === "settings") {
        mainMenuSections.find((section) => section.id === "settings")?.onSelect?.();
        return;
      }
      const item = mainMenuSections.reduce<MainMenuItem | undefined>(
        (found, section) => found ?? findMenuItem(section.items ?? [], command),
        undefined,
      );
      // Super-q0b1: honor the same disabled state the Windows in-app menu
      // renders greyed out — a native macOS item stays clickable otherwise.
      if (item && !item.disabled) item.onSelect();
    });
  }, [mainMenuSections, shellApi]);

  useEffect(() => {
    if (!shellApi) return;
    shellApi.setApplicationMenuCommandLabel(
      "edit.undo",
      operationHistory?.undoTop === null || operationHistory?.undoTop === undefined
        ? t("shell.mainMenuUndo")
        : t("shell.mainMenuUndoCount", { count: operationHistory.undoTop.affectedCount }),
    );
    shellApi.setApplicationMenuCommandLabel(
      "edit.redo",
      operationHistory?.redoTop === null || operationHistory?.redoTop === undefined
        ? t("shell.mainMenuRedo")
        : t("shell.mainMenuRedoCount", { count: operationHistory.redoTop.affectedCount }),
    );
    // Super-接管: the native menu accelerator must NOT intercept Cmd/Ctrl+Z
    // while a text field is focused — Chromium's native text undo/redo would
    // be swallowed. The item is only enabled for the business history outside
    // editable text (which is also what the in-app menu labels advertise).
    shellApi.setApplicationMenuCommandEnabled(
      "edit.undo",
      !editableTextFocused
        && operationHistory?.undoTop !== null && operationHistory?.undoTop !== undefined
        && !busy,
    );
    shellApi.setApplicationMenuCommandEnabled(
      "edit.redo",
      !editableTextFocused
        && operationHistory?.redoTop !== null && operationHistory?.redoTop !== undefined
        && !busy,
    );
  }, [busy, editableTextFocused, operationHistory, shellApi, t]);

  // Super-接管: Windows has no native menu bar (its accelerators are gone),
  // so the business undo/redo shortcuts live in the renderer. A focused text
  // field keeps Ctrl+Z/Ctrl+Shift+Z for Chromium's native text undo/redo.
  useEffect(() => {
    if (!IS_WINDOWS_PLATFORM) return;
    const onUndoRedoKeyDown = (event: KeyboardEvent) => {
      if (editableTextFocused || busy) return;
      if (!event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key !== "z" && event.key !== "Z") return;
      event.preventDefault();
      if (event.shiftKey) {
        if (operationHistory?.redoTop !== null && operationHistory?.redoTop !== undefined) {
          void redoLastOperation();
        }
      } else if (operationHistory?.undoTop !== null && operationHistory?.undoTop !== undefined) {
        void undoLastFileOp();
      }
    };
    document.addEventListener("keydown", onUndoRedoKeyDown);
    return () => document.removeEventListener("keydown", onUndoRedoKeyDown);
  }, [busy, editableTextFocused, operationHistory, undoLastFileOp, redoLastOperation]);

  const lastWorkspaceLibrary = useRef<string | null>(null);
  useEffect(() => {
    const id = library?.libraryId ?? null;
    if (lastWorkspaceLibrary.current === id) return;
    lastWorkspaceLibrary.current = id;
    setWorkspaceRegistry(state => ({activeId: state.activeId, items: [state.items.find(item => item.id === state.activeId)!]}));
  }, [library?.libraryId, setWorkspaceRegistry]);
  const restoredWorkspace = useRef(workspaces.registry.activeId);
  const [workspaceHydrated, setWorkspaceHydrated] = useState<string | null>(null);
  const pendingWorkspaceScroll = useRef<{id: string; left: number; top: number} | null>(null);
  useLayoutEffect(() => {
    if (restoredWorkspace.current === workspaces.registry.activeId) return;
    restoredWorkspace.current = workspaces.registry.activeId;
    searchRequestGenerationRef.current++; contentLoadGenerationRef.current++; previewCloseGenerationRef.current++;
    if (previewRestoreFrameRef.current !== null) cancelAnimationFrame(previewRestoreFrameRef.current);
    setPreviewRestoring(false); previewRestoringRef.current = false;
    previewScrollSnapshotRef.current = null;
    const active = workspaces.registry.items.find(item => item.id === workspaces.registry.activeId)!;
    if (active.empty === true) {
      // 2.5.4：空白工作区不触发内容 reload，避免自动 setter 清掉 empty 标记。
      pendingWorkspaceScroll.current = null;
      return;
    }
    pendingWorkspaceScroll.current = {id: active.id, ...active.scroll};
    collectionRecursiveRef.current = collectionRecursive; folderRecursiveRef.current = folderRecursive;
    closeContextMenu();
    void reloadCurrentContentRef.current({ awaitHydration: true }).then(() => setWorkspaceHydrated(active.id));
    // Other dependencies change during ordinary navigation; this is a tab-only transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaces.registry.activeId]);
  useLayoutEffect(() => {
    if (contentLoading || workspaceHydrated !== workspaces.registry.activeId || !pendingWorkspaceScroll.current) return;
    const bookmark = pendingWorkspaceScroll.current;
    const frame = requestAnimationFrame(() => {
      if (bookmark.id !== restoredWorkspace.current) return;
      workspaceCanvasRef.current?.scrollTo({left: bookmark.left, top: bookmark.top});
      pendingWorkspaceScroll.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [contentLoading, workspaceHydrated, browseLayout, assets, workspaces.registry.activeId]);

  async function changeWorkspace(id?: string, removeId?: string) {
    if (busy || !library || (previewModalRef.current && !await previewModalRef.current.flushBeforeSwitch())) return;
    const canvas = workspaceCanvasRef.current;
    workspaces.setRegistry(state => {
      const items = state.items.map(item => item.id === state.activeId ? {...item, scroll: {left: canvas?.scrollLeft ?? 0, top: canvas?.scrollTop ?? 0}} : item);
      const current = {...state, items};
      if (removeId) return closeWorkspace(current, removeId);
      if (id) return items.some(item => item.id === id) ? {...current, activeId: id} : current;
      if (items.length >= MAX_WORKSPACES) return current;
      const next = {id: crypto.randomUUID(), name: nextWorkspaceName(items), values: {}, scroll: {left: 0, top: 0}};
      return {activeId: next.id, items: [...items, next]};
    });
  }

  const activeWorkspaceEmpty =
    library !== null &&
    workspaces.registry.items.find(
      (item) => item.id === workspaces.registry.activeId,
    )?.empty === true;

  return (
    <>
    <HoverTipHost />
    <EditTextContextMenuHost />
    <QuickStartGuide
      open={quickStart.active && !busy && browserSessionReady}
      step={quickStart.step}
      onSkip={quickStart.finish}
      onNext={quickStart.next}
      onBack={quickStart.back}
      onCreate={() => {
        setDialogValue(t("shell.myLibrary"));
        setCreateLibraryPhase("form");
        setDialog("library");
      }}
      onOpen={() => { void runLibraryOperation("open"); }}
      onImport={() => { void importAssets("files"); }}
      onLink={() => { void importFolderAsLinked(); }}
      onSettings={(category) => {
        setAppSettingsCategory(category);
        setAppSettingsOpen(true);
      }}
      onHelp={(kind) => {
        void shellApi?.openExternalUrl(kind === "feedback"
          ? "https://github.com/aimtowin/Super/issues"
          : `https://github.com/aimtowin/Super/blob/main/docs/user-guide/README${locale === "en" ? ".en" : ""}.md`);
      }}
    />
    <main
      className={`app-shell${leftPaneVisible ? "" : " left-collapsed"}${rightPaneVisible ? "" : " right-collapsed"}${panelResizing ? " is-resizing" : ""}`}
      style={{
        ...panelResizeShellStyle,
        ...(IS_WINDOWS_PLATFORM
          ? {
              "--shell-toolbar-height": ribbonPrefs.collapsed ? "48px" : "144px",
            }
          : {}),
      } as React.CSSProperties}
    >
      {IS_WINDOWS_PLATFORM ? (
        <Ribbon
          chrome={{
            activeTab: ribbonPrefs.activeTab,
            busy,
            collapsed: ribbonPrefs.collapsed,
            libraryName: library?.displayName ?? null,
            libraryOpen: Boolean(library),
            onCheckUpdates: () => {
              setAboutOpen(true);
              void checkForAppUpdates();
            },
            onForgetRecent: (path) => void forgetRecentLibrary(path),
            onOpenAbout: () => setAboutOpen(true),
            onOpenAppLog: () => openAppLog(),
            onOpenBackgroundJobs: () => setMediaJobsOpen(true),
            onOpenExtensions: () => setPluginManagerOpen(true),
            onOpenLibraryIndex: openLibraryIndex,
            onOpenRecent: (path) => void openRecentLibrary(path),
            onOpenRemoteSync: () => setOpenSyncLibraryOpen(true),
            onOpenSettingsCategory: (category) => {
              setAppSettingsCategory(category);
              setAppSettingsOpen(true);
            },
            onSelectTab: (tab) =>
              updateRibbonPrefs(withRibbonTab(ribbonPrefs, tab)),
            onToggleCollapsed: () =>
              updateRibbonPrefs(
                withRibbonCollapsed(ribbonPrefs, !ribbonPrefs.collapsed),
              ),
            recentLibraries,
            shell: shellApi,
            syncLabel: ribbonSyncLabel,
            syncState: ribbonSyncState,
            updateBadge: availableAppUpdate
              ? "v" + availableAppUpdate.latestVersion
              : null,
            version: SUPER_VERSION,
          }}
          home={{
            aiReady: aiAnalyzeConnectionReady(aiHasKey, aiConnectionState),
            allAssetCount,
            busy,
            canCopy: selectedAssets.some(
              (asset) => asset.availability === "available" && !asset.deletedAt,
            ),
            canPaste: browsePasteDestination !== undefined,
            canRedo: editableTextFocused || operationHistory?.redoTop != null,
            canSelectAll: browseScopeAssetIds.length > 0,
            canUndo: editableTextFocused || operationHistory?.undoTop != null,
            hasSelection: selectedAssetIds.length > 0,
            libraryOpen: Boolean(library),
            onAiFind: () => {
              cancelInlineFolderEdit();
              cancelInlineSmartCollectionEdit();
              setAiSmartSearchPlan(null);
              setAiSmartTemporaryCollection(null);
              setAiSmartSearchOpen(true);
            },
            onClearSelection: clearAssetSelection,
            onCopy: () => {
              const copyIds = selectedAssets
                .filter((asset) => asset.availability === "available" && !asset.deletedAt)
                .map((asset) => asset.assetId);
              if (copyIds.length > 0) void handleCopyAssetFiles(copyIds);
            },
            onCycleSidebarSort: () =>
              updateSidebarSortOrder(
                sidebarSortOrder === "manual"
                  ? "name-asc"
                  : sidebarSortOrder === "name-asc"
                    ? "name-desc"
                    : "manual",
              ),
            onCreateFolder: () => {
              cancelInlineSmartCollectionEdit();
              openInlineFolderCreate(selectedSidebarFolderId ?? null);
            },
            onCreateFoldersInBatch: () => {
              if (!library) return;
              setBatchFolderTarget({
                libraryId: library.libraryId,
                parent: selectedSidebarFolderId ?? null,
                linked:
                  Boolean(selectedSidebarFolderId) &&
                  linkedFolders.some(
                    (folder) => folder.folderId === selectedSidebarFolderId,
                  ),
              });
            },
            canFocusSidebarFilter: Boolean(library) && leftPaneNeeded,
            onFocusSidebarFilter: () => {
              setLeftOpen(true);
              window.requestAnimationFrame(() =>
                sidebarSearchInputRef.current?.focus(),
              );
            },
            onImportFiles: () => void importAssets("files"),
            onImportFolder: () => void importAssets("folder"),
            onImportLinkedFolder: () => void importFolderAsLinked(),
            onInvertSelection: () => void invertBrowseScope(),
            onPaste: () => {
              if (browsePasteDestination !== undefined) {
                pasteOsClipboardFiles(browsePasteDestination);
              }
            },
            onRedo: () => void redoLastOperation(),
            onSelectAll: () => void selectAllBrowseScope(),
            onCreateLibrary: beginCreateLibrary,
            onImportLibrary: () => {
              setOpenLibraryChooserOpen(false);
              setImportLibraryChooserOpen(true);
            },
            onOpenLibrary: () => {
              setImportLibraryChooserOpen(false);
              setOpenLibraryChooserOpen(true);
            },
            onShowAllAssets: () => void chooseFolder("all"),
            onShowExtensions: () => setPluginManagerOpen(true),
            onShowRootFolder: () => void chooseFolder("root"),
            onShowTags: () => void enterTagManagement(),
            onShowTrash: () => void enterTrash(),
            onToggleShowIgnoredItems: () => {
              const next = !showIgnoredItems;
              setShowIgnoredItems(next);
              if (library) {
                void loadContent(library, assetScope, {
                  trashMode: showTrash,
                  discovery: currentQueryDefinition(),
                  showIgnored: next,
                });
              }
            },
            onTrashDragEnter: (event) => {
              if (
                supportsManagedFolderDrag(event.dataTransfer) ||
                supportsManagedAssetDrag(event.dataTransfer)
              ) {
                setTrashDropActive(true);
              }
            },
            onTrashDragLeave: (event) => {
              if (
                event.currentTarget.contains(event.relatedTarget as Node | null)
              ) {
                return;
              }
              setTrashDropActive(false);
            },
            onTrashDragOver: (event) => {
              if (
                supportsManagedFolderDrag(event.dataTransfer) ||
                supportsManagedAssetDrag(event.dataTransfer)
              ) {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setAssetDragPreviewCopyMode(dragPreviewRef.current, false);
              }
            },
            onTrashDrop: (event) => {
              const folderIds = parseManagedFolderDrag(event.dataTransfer);
              setTrashDropActive(false);
              if (folderIds && folderIds.length > 0) {
                event.preventDefault();
                handleFoldersDroppedOnTrash(folderIds);
                return;
              }
              const ids =
                parseManagedAssetDrag(event.dataTransfer) ??
                (getManagedAssetDragIds
                  ? [...(getManagedAssetDragIds() ?? [])]
                  : null);
              if (ids && ids.length > 0) {
                event.preventDefault();
                handleAssetsDroppedOnTrash(ids);
                return;
              }
              const files = Array.from(event.dataTransfer.files);
              if (files.length > 0) {
                event.preventDefault();
                void resolveManagedAssetDrop(files).then((resolvedIds) => {
                  if (resolvedIds.length > 0) {
                    handleAssetsDroppedOnTrash(resolvedIds);
                  }
                });
              }
            },
            onUndo: () => void undoLastFileOp(),
            rootAssetCount,
            scope: (showTrash
              ? "trash"
              : showTagManagement
                ? "tags"
                : activePluginSidebarViewId
                  ? "extensions"
                  : assetScope === "all"
                    ? "all"
                    : assetScope === "root"
                      ? "root"
                      : "other") as RibbonScope,
            showIgnoredItems,
            sidebarSort: sidebarSortOrder,
            trashedAssetCount,
            trashDropActive,
          }}
          library={{
            busy,
            libraryOpen: Boolean(library),
            onCreateLibrary: beginCreateLibrary,
            onExportLibrary: () => setExportDialogOpen(true),
            onImportLibrary: () => {
              setOpenLibraryChooserOpen(false);
              setImportLibraryChooserOpen(true);
            },
            onOpenLibrary: () => {
              setImportLibraryChooserOpen(false);
              setOpenLibraryChooserOpen(true);
            },
            onOpenLibraryIndex: openLibraryIndex,
            onOpenLibrarySettings: () => {
              setAppSettingsOpen(false);
              setLibrarySettingsOpen(true);
            },
            onOpenRemoteSync: () => setOpenSyncLibraryOpen(true),
            onRemoveLibrary: () => setRemoveLibraryConfirmOpen(true),
          }}
          window={{
            busy,
            collectionsVisible: moduleVisibility.collections,
            directoryTreeVisible: moduleVisibility.directoryTree,
            inspectorVisible: moduleVisibility.inspector,
            onCustomizeLayout: () => {
              setAppSettingsCategory("appearance");
              setAppSettingsOpen(true);
            },
            onOpenAppLog: () => openAppLog(),
            onOpenBackgroundJobs: () => setMediaJobsOpen(true),
            onToggleCollections: () => {
              layoutTransition.pulse();
              setModuleVisible("collections", !moduleVisibility.collections);
            },
            onToggleDirectoryTree: () => {
              layoutTransition.pulse();
              setModuleVisible("directoryTree", !moduleVisibility.directoryTree);
            },
            onToggleInspector: () => {
              layoutTransition.pulse();
              setModuleVisible("inspector", !moduleVisibility.inspector);
            },
          }}
        />
      ) : (
        <header className="app-toolbar">
        <div className="toolbar-cluster toolbar-nav-cluster">
          <ToolButton
            icon={leftOpen ? "panel-left-close" : "panel-left"}
            label={leftOpen ? t("shell.collapseNav") : t("shell.expandNav")}
            onClick={() => setLeftOpen((v) => !v)}
            pressed={leftOpen}
          />
        </div>
        <div className="toolbar-cluster toolbar-workspace-cluster">
          <div className="toolbar-workspace-main">
            <ScopeHistoryButtons
              canBack={navHistoryUi.canBack}
              canForward={navHistoryUi.canForward}
              onBack={() => void goWorkspaceBack()}
              onForward={() => void goWorkspaceForward()}
            />
            {/* 2.5.1 阶段 3/4 过渡入口：无库页面（品牌空页 / 资源库索引）
                也必须有设置与拓展管理入口；阶段 5 由上侧边栏常驻齿轮与
                「常用 > 拓展」接管后移除 Windows 这两个按钮。 */}
            <AppSettingsEntry
              disabled={busy}
              onOpen={() => {
                setAppSettingsCategory("general");
                setAppSettingsOpen(true);
              }}
            />
            {IS_WINDOWS_PLATFORM ? (
              <button
                className="app-settings-entry"
                disabled={busy}
                onClick={() => setPluginManagerOpen(true)}
                type="button"
                {...iconActionAttrs(t("nav.extensions"))}
              >
                <Icon name="box" size={15} />
              </button>
            ) : null}
            <ScopeBreadcrumbs
              onNavigateFolder={(folderId) => void chooseFolder(folderId)}
              onNavigateTrashTombstone={(tombstoneId) => {
                void enterTrashAt(tombstoneId);
              }}
              segments={buildScopeBreadcrumbSegments(
                {
                  showTrash,
                  trashBreadcrumbHops,
                  activeTagLabel: activeTagId
                    ? (tags.find((tag) => tag.tagId === activeTagId)?.name ??
                      null)
                    : null,
                  activeCollectionLabel: activeCollectionId
                    ? (collections.find(
                        (collection) =>
                          collection.collectionId === activeCollectionId,
                      )?.name ?? null)
                    : null,
                  activeSmartCollectionLabel: activeSmartCollectionId
                    ? (smartCollections.find(
                        (collection) =>
                          collection.collectionId === activeSmartCollectionId,
                      )?.name ?? null)
                    : null,
                  assetScope,
                  folderTrail:
                    assetScope !== "all" && assetScope !== "root"
                      ? buildManagedFolderBreadcrumbTrail(folders, assetScope)
                          .length > 0
                        ? buildManagedFolderBreadcrumbTrail(folders, assetScope)
                        : buildLinkedFolderBreadcrumbTrail(
                            linkedFolders,
                            assetScope,
                          )
                      : [],
                  linkedFolderLabel: null,
                },
                t,
              )}
            />
          </div>
          <WorkspaceSearch
            disabled={!library}
            history={searchHistory}
            inputRef={searchInputRef}
            onChange={setSearchValue}
            onClearHistory={() => {
              searchHistoryGeneration.current++;
              setSearchHistory([]);
              try {
                if (library) localStorage.removeItem("super.search-history.v1." + library.libraryId);
              } catch {
                /* optional */
              }
            }}
            onSubmit={() => void runSearch()}
            value={searchValue}
          />
        </div>
        <div className="toolbar-cluster toolbar-inspector-cluster">
          {/* 2.5.1 阶段 4 过渡入口：阶段 5 的上侧边栏「资源库」页签与库胶囊
              接管后移除本按钮。 */}
          <ToolButton
            icon="grid"
            label={t("libraryIndex.title")}
            onClick={openLibraryIndex}
          />
          <ToolButton
            icon={rightOpen ? "panel-right-close" : "panel-right"}
            label={
              rightOpen
                ? t("shell.collapseInspector")
                : t("shell.expandInspector")
            }
            onClick={() => setRightOpen((v) => !v)}
            pressed={rightOpen}
          />
        </div>
        {IS_WINDOWS_PLATFORM ? (
          <WindowsWindowControls shell={shellApi} />
        ) : null}
        </header>
      )}
      <NavigationSidebar
        footer={IS_WINDOWS_PLATFORM ? undefined : (
          <div className="navigation-footer-content">
            {IS_WINDOWS_PLATFORM ? null : (
            <LibrarySwitcher
              busy={busy}
              disabled={busy}
              syncStatus={syncBindingStatus}
              importMenuCopy={importMenuCopy}
              libraryName={library?.displayName ?? null}
              libraryOpen={Boolean(library)}
              onCloseLibrary={() => void closeLibrary()}
              onRemoveLibrary={() => setRemoveLibraryConfirmOpen(true)}
              onDeleteLibraryFromDisk={() => requestDeleteLibraryFromDisk()}
              onOpenLibrarySettings={() => {
                setAppSettingsOpen(false);
                setLibrarySettingsOpen(true);
              }}
              onCreateLibrary={() => {
                setDialogValue(t("shell.myLibrary"));
                setCreateLibraryPhase("form");
                setDialog("library");
              }}
              onExportLibrary={() => setExportDialogOpen(true)}
              onImportFolder={() => void importAssets("folder")}
              onImportLibrary={() => {
                setOpenLibraryChooserOpen(false);
                setImportLibraryChooserOpen(true);
              }}
              onImportLinkedFolder={() => void importFolderAsLinked()}
              onMenuOpen={() => void refreshRecentLibraries()}
              onOpenLibrary={() => {
                setImportLibraryChooserOpen(false);
                setOpenLibraryChooserOpen(true);
              }}
              onOpenRecent={(path) => void openRecentLibrary(path)}
              onForgetRecent={(path) => void forgetRecentLibrary(path)}
              recentLibraries={recentLibraries}
            />
            )}
            <div className="navigation-footer-actions">
              {/* 非 Windows 没有 Ribbon：拓展管理在页脚保留独立入口（设置导航
                  已按 B 方案移除上方「拓展」分类，功能仍完全可达）。 */}
              <button
                className="app-settings-entry"
                disabled={busy}
                onClick={() => setPluginManagerOpen(true)}
                type="button"
                {...iconActionAttrs(t("nav.extensions"))}
              >
                <Icon name="box" size={15} />
              </button>
              <AppSettingsEntry
                disabled={busy}
                onOpen={() => {
                  setAppSettingsCategory("general");
                  setAppSettingsOpen(true);
                }}
              />
            </div>
          </div>
        )}
        library={library}
        assetScope={sidebarFolderScope}
        showDirectoryTree={moduleVisibility.directoryTree}
        showCollections={moduleVisibility.collections}
        onSortOrderChange={updateSidebarSortOrder}
        searchInputRef={sidebarSearchInputRef}
        sortOrder={sidebarSortOrder}
        showTrash={showTrash}
        showTagManagement={showTagManagement}
        activePluginSidebarViewId={activePluginSidebarViewId}
        pluginSidebarViews={pluginSidebarViews}
        activeTagId={activeTagId}
        activeCollectionId={activeCollectionId}
        activeSmartCollectionId={activeSmartCollectionId}
        folders={folders}
        collections={collections}
        collectionTree={collectionTree}
        smartCollections={smartCollections}
        linkedFolders={linkedFolders}
        showCollectionInput={showCollectionInput}
        collectionInputValue={collectionInputValue}
        newCollectionParentId={newCollectionParentId}
        inlineCollectionRename={inlineCollectionRename}
        draggedCollectionId={draggedCollectionId}
        onSetDraggedCollectionId={setDraggedCollectionId}
        onChoosePluginSidebarView={(viewId) => void enterPluginSidebarView(viewId)}
        onChooseFolder={(folderId) => void chooseFolder(folderId)}
        onResetFolderCreateParent={() => setSidebarFolderScope("root")}
        onChooseCollection={(collectionId, recursive) =>
          void chooseCollection(collectionId, recursive)
        }
        onChooseSmartCollection={(collectionId) =>
          void chooseSmartCollection(collectionId)
        }
        onExternalDragOver={handleTargetExternalDragOver}
        onExternalDrop={(event, targetFolderId, targetCollectionId) =>
          handleTargetExternalDrop(event, targetFolderId, targetCollectionId)
        }
        getManagedAssetDragIds={getManagedAssetDragIds}
        onResolveManagedAssetDrop={resolveManagedAssetDrop}
        onAssetsDroppedOnFolder={(folderId, assetIds, mode) =>
          handleAssetsDroppedOnFolder(folderId, assetIds, mode)
        }
        onFoldersDroppedOnFolder={(targetId, ids) => handleFoldersDroppedOnFolder(targetId, ids, true)}
        selectedFolderIds={selectedFolderIds}
        onAssetsDroppedOnCollection={(collectionId, assetIds, mode) =>
          handleAssetsDroppedOnCollection(collectionId, assetIds, mode)
        }
        onManagedAssetCopyModeChange={(copyMode) => {
          setAssetDragPreviewCopyMode(dragPreviewRef.current, copyMode);
        }}
        onRelinkFolder={(folderId) => void relinkFolder(folderId)}
        onConvertLinkedDialog={setConvertLinkedDialog}
        onAddCollection={(parentId) => {
          setShowCollectionInput(true);
          setCollectionInputValue("");
          setNewCollectionParentId(parentId);
        }}
        onSetShowCollectionInput={setShowCollectionInput}
        onSetCollectionInputValue={setCollectionInputValue}
        onSetNewCollectionParentId={setNewCollectionParentId}
        onCollectionInputCommit={() => createCollection()}
        onInlineCollectionRenameChange={(value) =>
          setInlineCollectionRename((current) =>
            current ? { ...current, value } : current,
          )
        }
        onInlineCollectionRenameCommit={() => commitInlineCollectionRename()}
        onInlineCollectionRenameCancel={cancelInlineCollectionRename}
        onAddSmartCollection={() => {
          cancelInlineFolderEdit();
          openInlineSmartCollectionCreate();
        }}
        onOpenAiSmartSearch={() => {
          cancelInlineFolderEdit();
          cancelInlineSmartCollectionEdit();
          setAiSmartSearchPlan(null);
          setAiSmartTemporaryCollection(null);
          setAiSmartSearchOpen(true);
        }}
        inlineFolderEdit={inlineFolderEdit}
        onInlineFolderEditChange={changeInlineFolderEdit}
        onInlineFolderEditCommit={(onCreateSuccess) =>
          void commitInlineFolderEdit((folderId, parentFolderId) => {
            onCreateSuccess?.(folderId, parentFolderId);
          })
        }
        onInlineFolderEditCancel={cancelInlineFolderEdit}
        inlineSmartCollectionEdit={inlineSmartCollectionEdit}
        onInlineSmartCollectionEditChange={changeInlineSmartCollectionEdit}
        onInlineSmartCollectionEditCommit={() =>
          void commitInlineSmartCollectionEdit()
        }
        onInlineSmartCollectionEditCancel={cancelInlineSmartCollectionEdit}
        onOpenContextMenu={openContextMenu}
        onReorderCollection={(sourceId, targetId) =>
          void reorderCollectionSibling(sourceId, targetId)
        }
        onImportDroppedFiles={(files, targetFolderId, targetCollectionId, webPayload) =>
          void importDroppedFiles(files, targetFolderId, targetCollectionId, webPayload)
        }
        onCopyManagedToLinked={(folder, assetIds) =>
          void copyManagedSelectionToLinked(folder, assetIds)
        }
      />
      <section
        className={`workspace${library ? "" : " is-no-library"}${libraryIndexOpen ? " is-library-index" : ""}${activeWorkspaceEmpty ? " is-empty-workspace" : ""}`}
        ref={workspaceRef}
      >
        {/* 2.5.2：面板开关 / 窗口拖拽导致的重排期间显示轻量过渡，避免瀑布流跳变。 */}
        <div
          aria-live="polite"
          className={`layout-transition-overlay${layoutTransition.active ? " is-active" : ""}`}
          data-testid="layout-transition-overlay"
          role="status"
        >
          <span aria-hidden="true" className="layout-transition-spinner" />
          <span className="layout-transition-label">{t("shell.switchingLayout")}</span>
        </div>
        {libraryIndexOpen || !library ? (
          <div className="library-entry-surface">
            {/* 无库启动与索引背景共用品牌空页；索引是悬浮窗口而不是内嵌页面。 */}
            <BrandEmptyPage onOpenLibraryIndex={openLibraryIndex} />
            {libraryIndexOpen ? (
              <div className="library-index-overlay" data-testid="library-index-overlay">
                <LibraryIndexPage
                  activeLibraryPath={library?.displayPath ?? indexActiveLibraryPath}
                  busy={busy}
                  loadLibraryTree={loadIndexLibraryTree}
                  onDeleteFromDisk={deleteIndexLibraryFromDisk}
                  version={SUPER_VERSION}
                  entries={
                    indexActiveLibraryPath !== null &&
                    !indexLibraries.some(
                      (entry) => entry.path === indexActiveLibraryPath,
                    )
                      ? [
                          {
                            path: indexActiveLibraryPath,
                            name: indexActiveLibraryName ?? indexActiveLibraryPath,
                          },
                          ...indexLibraries,
                        ]
                      : indexLibraries
                  }
                  onClose={closeLibraryIndex}
                  onCopyLibraryId={(libraryId) => void copyIndexLibraryId(libraryId)}
                  onCreateLibrary={beginCreateLibrary}
                  onDismissSyncTutorial={() =>
                    libraryIndexPrefs.setSyncTutorialSeen(true)
                  }
                  onForgetRecent={(path) => void forgetIndexLibrary(path)}
                  onImportLibrary={() => setImportLibraryChooserOpen(true)}
                  onOpenExistingLibrary={() => {
                    const session = libraryIndexSessionRef.current;
                    void runLibraryOperation("open").then((opened) => {
                      if (opened && libraryIndexSessionRef.current === session) {
                        closeLibraryIndex();
                      }
                    });
                  }}
                  onOpenRecent={(path) => {
                    const session = libraryIndexSessionRef.current;
                    void openRecentLibrary(path).then((opened) => {
                      if (opened && libraryIndexSessionRef.current === session) {
                        closeLibraryIndex();
                      }
                    });
                  }}
                  onOpenRemoteSync={() => setOpenSyncLibraryOpen(true)}
                  onOpenSyncSettings={() => {
                    setAppSettingsCategory("sync");
                    setAppSettingsOpen(true);
                  }}
                  onRevealInFolder={(path) => void revealIndexLibrary(path)}
                  onSetDisplayName={(path, name) =>
                    libraryIndexPrefs.setDisplayName(path, name)
                  }
                  onSetOrder={(paths) => libraryIndexPrefs.setOrder(paths)}
                  preferences={libraryIndexPrefs.preferences}
                  remoteSync={remoteSyncStatus}
                  showSyncTutorial={!libraryIndexPrefs.preferences.syncTutorialSeen}
                />
              </div>
            ) : null}
          </div>
        ) : null}
        {library && (
          <div className="workspace-tabs-bar">
            {/* 2.5.1：旧顶栏撤下后，历史前进/后退仍保留可见入口（当前范围
                导航能力不因 UI 迁移丢失）。 */}
            {IS_WINDOWS_PLATFORM ? (
              <ScopeHistoryButtons
                canBack={navHistoryUi.canBack}
                canForward={navHistoryUi.canForward}
                onBack={() => void goWorkspaceBack()}
                onForward={() => void goWorkspaceForward()}
              />
            ) : null}
            <div className="workspace-tabs" role="tablist" aria-label={t("localUpgrade.workspace")}>
              {workspaces.registry.items.map(item => <div className="workspace-tab" key={item.id}>
                <button type="button" role="tab" aria-selected={item.id === workspaces.registry.activeId} disabled={busy}
                  onClick={() => void changeWorkspace(item.id)}>{t("localUpgrade.workspace")} {item.name}</button>
                <button type="button" disabled={busy}
                  aria-label={t("localUpgrade.closeWorkspace")} onClick={() => void changeWorkspace(undefined,item.id)}>×</button>
              </div>)}
              <button type="button" disabled={busy || workspaces.registry.items.length >= MAX_WORKSPACES}
                aria-label={t("localUpgrade.newWorkspace")} onClick={() => void changeWorkspace()}>＋</button>
            </div>
            {IS_WINDOWS_PLATFORM ? (
              <WorkspaceSearch
                disabled={!library}
                history={searchHistory}
                inputRef={searchInputRef}
                onChange={setSearchValue}
                onClearHistory={() => {
                  searchHistoryGeneration.current++;
                  setSearchHistory([]);
                  try {
                    if (library) {
                      localStorage.removeItem(
                        "super.search-history.v1." + library.libraryId,
                      );
                    }
                  } catch {
                    /* optional */
                  }
                }}
                onSubmit={() => void runSearch()}
                value={searchValue}
              />
            ) : null}
          </div>
        )}
        {activeWorkspaceEmpty ? (
          <EmptyWorkspacePage
            busy={busy}
            onCreateWorkspace={() => void changeWorkspace()}
            primaryLabel={t("emptyWorkspace.newWorkspace")}
            subtitle={t("emptyWorkspace.subtitle")}
          />
        ) : null}
        <div
          className={`workspace-bar${previewAsset ? " is-viewing" : previewRestoring ? " is-restoring" : ""}`}
        >
          <div className="workspace-title">
            {library &&
              !showTrash &&
              !showTagManagement &&
              !showPluginSidebarView &&
              !activeTagId &&
              !activeCollectionId &&
              !activeSmartCollectionId &&
              assetScope !== "all" &&
              assetScope !== "root" && (
                <button
                  aria-pressed={folderRecursive}
                  className="workspace-include-subfolders"
                  onClick={() => {
                    // Include-subfolders changes the browse result set (REQ-VIEW-004).
                    void closeAssetPreview(false);
                    const next = !folderRecursiveRef.current;
                    if (linkedFolders.some(
                      (folder) => folder.folderId === assetScope && folder.relativePath === "",
                    )) {
                      explicitLinkedRootRecursionRef.current.add(
                        `${library.libraryId}\u0000${assetScope}`,
                      );
                    }
                    folderRecursiveRef.current = next;
                    setFolderRecursive(next);
                    const nextPrefs = withFolderRecursiveEnabled(
                      folderRecursivePrefs,
                      library.libraryId,
                      assetScope,
                      next,
                    );
                    setFolderRecursivePrefs(nextPrefs);
                    saveFolderRecursivePreferences(nextPrefs);
                    void loadContent(library, assetScope, {
                      discovery: currentQueryDefinition(),
                      searchScope: {
                        kind: "folder",
                        folderId: assetScope,
                        recursive: next,
                      },
                    }).catch((caught) => {
                      setError(
                        toMessage(caught, t("toast.readAssetsFailed"), locale),
                      );
                    });
                  }}
                  type="button"
                  {...iconActionAttrs(t("nav.includeChildFolders"))}
                >
                  <Icon name="folders" size={14} />
                </button>
              )}
            {library &&
              !showTrash &&
              !showTagManagement &&
              !activeTagId &&
              activeCollectionId &&
              !activeSmartCollectionId && (
                <button
                  aria-pressed={collectionRecursive}
                  className="workspace-include-subfolders"
                  onClick={() => {
                    // Collection scope uses the same explicit recursive toggle
                    // as folder scope, but the control lives beside its title.
                    void closeAssetPreview(false);
                    const next = !collectionRecursiveRef.current;
                    collectionRecursiveRef.current = next;
                    setCollectionRecursive(next);
                    void chooseCollection(
                      activeCollectionId,
                      next,
                      collectionSourceFolderId,
                    );
                  }}
                  type="button"
                  {...iconActionAttrs(t("nav.includeChildCollections"))}
                >
                  <Icon name="folders" size={14} />
                </button>
              )}
            {IS_WINDOWS_PLATFORM ? (
              <ScopeBreadcrumbs
                onNavigateFolder={(folderId) => void chooseFolder(folderId)}
                onNavigateTrashTombstone={(tombstoneId) => {
                  void enterTrashAt(tombstoneId);
                }}
                segments={buildScopeBreadcrumbSegments(
                  {
                    showTrash,
                    trashBreadcrumbHops,
                    activeTagLabel: activeTagId
                      ? (tags.find((tag) => tag.tagId === activeTagId)?.name ??
                        null)
                      : null,
                    activeCollectionLabel: activeCollectionId
                      ? (collections.find(
                          (collection) =>
                            collection.collectionId === activeCollectionId,
                        )?.name ?? null)
                      : null,
                    activeSmartCollectionLabel: activeSmartCollectionId
                      ? (smartCollections.find(
                          (collection) =>
                            collection.collectionId === activeSmartCollectionId,
                        )?.name ?? null)
                      : null,
                    assetScope,
                    folderTrail:
                      assetScope !== "all" && assetScope !== "root"
                        ? buildManagedFolderBreadcrumbTrail(folders, assetScope)
                            .length > 0
                          ? buildManagedFolderBreadcrumbTrail(folders, assetScope)
                          : buildLinkedFolderBreadcrumbTrail(
                              linkedFolders,
                              assetScope,
                            )
                        : [],
                    linkedFolderLabel: null,
                  },
                  t,
                )}
              />
            ) : null}
            {!IS_WINDOWS_PLATFORM ? (
              <span>{workspaceTitle()}</span>
            ) : null}
            <span className="item-count">
              {library
                ? showTagManagement
                  ? t("common.itemCount", { count: tags.length })
                  : t("common.itemCount", { count: workspaceBrowseCount })
                : t("common.notLoaded")}
            </span>
          </div>
          <div className="workspace-tools">
            {library && !showTrash && <select aria-label={t("localUpgrade.generationFilter")} title={t("localUpgrade.generationHint")}
              className="workspace-generation-filter text-field" value={generationStatusFilter}
              onChange={event => setGenerationStatusFilter(event.target.value as typeof generationStatusFilter)}>
              <option value="any">{t("localUpgrade.generationAny")}</option>
              <option value="marked">{t("localUpgrade.generationMarked")}</option>
              <option value="unmarked">{t("localUpgrade.generationUnmarked")}</option>
            </select>}
            {library && showTrash ? (
              <>
                <button
                  className="compact-action"
                  disabled={busy}
                  onClick={() => void emptyTrash()}
                  type="button"
                >
                  <Icon name="trash" size={14} />
                  {t("toolbar.emptyTrash")}
                </button>
                <span className="tool-separator" />
              </>
            ) : (
              library &&
              !showTrash &&
              !showTagManagement &&
              !showPluginSidebarView &&
              visibleAssets.some(
                (a) => a.availability === "missing" && !a.deletedAt,
              ) && (
                <>
                  <button
                    className="compact-action"
                    disabled={busy}
                    onClick={() => void startBatchRelink()}
                    type="button"
                  >
                    <Icon name="folder" size={14} />
                    {t("toolbar.batchRelink")}
                  </button>
                  <span className="tool-separator" />
                </>
              )
            )}
            {!showTagManagement && !showPluginSidebarView && (
              activeFolderAiTarget && !showTrash && !activeTagId && !activeCollectionId && !activeSmartCollectionId ? (
                <div className="workspace-folder-ai-controls">
                  <button
                    className="compact-action"
                    disabled={busy || !aiHasKey}
                    onClick={() => void analyzeUnanalyzedFolder(assetScope, activeFolderAiTarget.name)}
                    title={aiHasKey ? "分批分析当前文件夹中尚未分析的素材" : "请先在 AI 设置中连接模型"}
                    type="button"
                  >
                    <Icon name="smart" size={14} />
                    AI 分析未分析素材
                  </button>
                  <label className="workspace-auto-ai-toggle" title="仅对这个文件夹及其后续新增素材生效">
                    <input
                      checked={activeFolderAiTarget.autoAiAnalysis ?? false}
                      onChange={(event) => void setFolderAutoAiAnalysis(event.currentTarget.checked)}
                      type="checkbox"
                    />
                    自动 AI 分析
                  </label>
                </div>
              ) : null
            )}
            {!showTagManagement && !showPluginSidebarView && (
              <CanvasToolbarControls
                actions={{
                  refresh: () => {
                    void refreshAssets();
                  },
                  setViewMode: (mode) => {
                    setCanvasPrefs((p) => ({ ...p, viewMode: mode }));
                  },
                  toggleField: (field) => {
                    setCanvasPrefs((p) => ({
                      ...p,
                      fields: { ...p.fields, [field]: !p.fields[field] },
                    }));
                  },
                  openAiSettings: () => {
                    setAppSettingsCategory("ai");
                    setAppSettingsOpen(true);
                  },
                  openAppSettings: () => {
                    setAppSettingsCategory("general");
                    setAppSettingsOpen(true);
                  },
                }}
                busy={busy}
                canvasPrefs={canvasPrefs}
                cardSize={assetCardSize}
                cardSizeStops={cardSizeStops}
                libraryOpen={Boolean(library)}
                locale={locale}
                onCardSizeChange={resizeAssetCards}
                platform={SHORTCUT_PLATFORM}
              />
            )}
            <PluginToolbarButtons
              disabled={busy || library === null || showTagManagement || showPluginSidebarView}
              libraryId={library?.libraryId}
              pluginApi={(window as RendererWindow).super?.plugins}
              refreshKey={pluginContributionRefreshKey}
              selectedAssetIds={selectedAssetIds}
              context={pluginSurfaceContext}
            />
            <WorkspaceToolsOverflow
              items={[
                {
                  active: backgroundJobsActive,
                  disabled: library === null,
                  id: "background-jobs",
                  label: t("toolbar.backgroundJobs"),
                  onSelect: openMediaJobs,
                },
                {
                  id: "script-sandbox-preview",
                  label: t("automation.preview.open"),
                  onSelect: () => setScriptSandboxPreviewOpen(true),
                },
              ]}
            />
          </div>
        </div>
        <PluginWorkspaceViews
          disabled={busy || library === null || showTagManagement || showPluginSidebarView}
          libraryId={library?.libraryId}
          pluginApi={(window as RendererWindow).super?.plugins}
          refreshKey={pluginContributionRefreshKey}
        />
        {!showTagManagement && !showPluginSidebarView && (
        <div
          className={`workspace-discovery${previewAsset ? " is-viewing" : previewRestoring ? " is-restoring" : ""}`}
        >
          <DimensionFilterBar
            analysisStatusFilter={analysisStatusFilter}
            generationStatusFilter={generationStatusFilter}
            availabilityFilter={availabilityFilter}
            aspectRatioRange={aspectRatioRange}
            aspectRatioRanges={aspectRatioRanges}
            colorFilter={colorFilter}
            disabled={!library}
            interactionsLocked={dialogFocusTrapActive}
            durationRange={durationRange}
            excludeAvailabilityFilter={excludeAvailabilityFilter}
            excludeColorFilter={excludeColorFilter}
            excludeFormatFilter={excludeFormatFilter}
            excludeRatingFilter={excludeRatingFilter}
            excludeTagFilter={excludeTagFilter}
            favoriteFilter={favoriteFilter}
            formatFilter={formatFilter}
            heightRange={heightRange}
            longEdgeRange={longEdgeRange}
            onClearFilter={clearDiscoveryFilter}
            onTagNamesChange={(names) => {
              // Discovery tag filters overlay the current folder/collection
              // scope. Do not set activeTagId — that is "browse by tag" mode
              // (chooseTag) and would clear folder nav highlight + folder cards
              // (Super-w9c6 / resolveFolderBrowseParentId).
              setTagFilter(names.join(", "));
              setActiveTagId(null);
            }}
            ratingFilter={ratingFilter}
            setAspectRatioRange={setAspectRatioRange}
            setAspectRatioRanges={setAspectRatioRanges}
            setAnalysisStatusFilter={setAnalysisStatusFilter}
            setAvailabilityFilter={setAvailabilityFilter}
            setColorFilter={setColorFilter}
            setDurationRange={setDurationRange}
            setExcludeAvailabilityFilter={setExcludeAvailabilityFilter}
            setExcludeColorFilter={setExcludeColorFilter}
            setExcludeFormatFilter={setExcludeFormatFilter}
            setExcludeRatingFilter={setExcludeRatingFilter}
            setExcludeTagFilter={setExcludeTagFilter}
            setFavoriteFilter={setFavoriteFilter}
            setFormatFilter={setFormatFilter}
            setHeightRange={setHeightRange}
            setLongEdgeRange={setLongEdgeRange}
            setRatingFilter={setRatingFilter}
            setSortField={(field) => {
              setShuffleSeed(null);
              setSortField(field);
            }}
            setSortOrder={(order) => {
              setShuffleSeed(null);
              setSortOrder(order);
            }}
            setSourceUrlFilter={setSourceUrlFilter}
            setTagFilter={(value) => {
              // Explicit filter-bar edits leave the tag-management AND mode.
              setTagFilterMatch("any");
              setTagFilter(value);
            }}
            setWidthRange={setWidthRange}
            shuffleActive={shuffleSeed !== null}
            onShuffle={() => {
              setShuffleSeed((prev) => {
                const next = Date.now() >>> 0;
                return prev === null ? next : (next ^ ((prev + 1) >>> 0)) >>> 0;
              });
            }}
            snapshot={{
              colorFilter,
              excludeColorFilter,
              formatFilter,
              excludeFormatFilter,
              tagFilter,
              excludeTagFilter,
              ratingFilter,
              excludeRatingFilter,
              favoriteFilter,
              sourceUrlFilter,
              availabilityFilter,
              excludeAvailabilityFilter,
              analysisStatusFilter,
              widthRange,
              heightRange,
              aspectRatioRange,
              aspectRatioRanges,
              longEdgeRange,
              durationRange,
            }}
            sortField={sortField}
            sortOrder={sortOrder}
            sourceUrlFilter={sourceUrlFilter}
            tagFilter={tagFilter}
            tags={tags}
            widthRange={widthRange}
          />
        </div>
        )}
        {(aiAnalyzing ||
          (aiJobs !== null && aiJobs.queued + aiJobs.running > 0)) &&
          aiProgressBannerVisible &&
          (() => {
            const batchProgress = aiBatchProgress;
            const progressLabel =
              batchProgress && batchProgress.batchTotal > 0
                ? t("toast.aiAnalyzeProgressCount", {
                    done: String(batchProgress.done),
                    total: String(batchProgress.batchTotal),
                  })
                : t("toast.aiAnalyzeStarted");
            return (
              <div className="workspace-ai-progress" role="status">
                <div className="workspace-ai-progress-body">
                  <div className="workspace-ai-progress-headline">
                    <span className="activity-pulse" aria-hidden />
                    <span className="workspace-ai-progress-message">
                      {progressLabel}
                    </span>
                  </div>
                  {batchProgress && batchProgress.batchTotal > 0 && (
                    <div
                      aria-valuemax={batchProgress.batchTotal}
                      aria-valuemin={0}
                      aria-valuenow={batchProgress.done}
                      className="task-progress-track workspace-ai-progress-bar"
                      role="progressbar"
                    >
                      <div
                        className="task-progress-fill"
                        style={{
                          width: `${Math.round((batchProgress.ratio ?? 0) * 100)}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
                <div className="workspace-ai-progress-actions">
                  <button
                    className="secondary-button"
                    onClick={() => void controlAiJobs("cancel")}
                    type="button"
                  >
                    {t("toast.aiAnalyzeStop")}
                  </button>
                  <button
                    className="secondary-button"
                    onClick={() => setAiProgressBannerVisible(false)}
                    type="button"
                  >
                    {t("toast.aiAnalyzeRunInBackground")}
                  </button>
                </div>
              </div>
            );
          })()}
        {pluginJobActivity !== null && (
          <PluginJobActivityBanner
            job={pluginJobActivity}
            onDismiss={() => hidePluginJobActivity(pluginJobActivity.jobId)}
            onRunInBackground={() => hidePluginJobActivity(pluginJobActivity.jobId)}
          />
        )}
        <div
          className={`workspace-canvas-host${previewAsset ? " is-viewing" : previewRestoring ? " is-restoring" : ""}`}
        >
          {renderedToastStack.length > 0
            ? createPortal(
                <div
                  aria-atomic="false"
                  aria-live="polite"
                  className={`workspace-notice-stack workspace-notice${previewAsset ? ' is-viewer-notice' : ''}`}
                >
                  {renderedToastStack.map((message) => {
                    const isUndoTarget =
                      !message.closing &&
                      message.id === topVisibleToastId;
                    return (
                      <WorkspaceNoticeBanner
                        key={message.id}
                        closing={message.closing}
                        message={message}
                        onDismiss={() => dismissToast(message.id)}
                        onTransitionEnd={handleToastTransitionEnd}
                        onUndo={
                          message.kind === "notice" &&
                          isUndoTarget &&
                          message.historyEntryId
                            ? () => void undoLastFileOp(message.historyEntryId)
                            : undefined
                        }
                        toastId={message.id}
                        undoLabel={
                          message.kind === "notice" &&
                          isUndoTarget &&
                          message.historyEntryId
                            ? t("action.undo")
                            : undefined
                        }
                      />
                    );
                  })}
                </div>,
                document.body,
              )
            : null}
          {(availableAppUpdate !== null || appUpdateDownloading || preparedAppUpdate !== null)
            ? createPortal(
                <section
                  aria-live="polite"
                  className="app-update-ready-prompt"
                  role="status"
                >
                  <div className="app-update-ready-copy">
                    <strong>{appUpdateDownloading
                      ? t('dialog.about.updateDownloading')
                      : preparedAppUpdate !== null
                        ? t('dialog.about.updateReadyTitle')
                        : t('dialog.about.updateAvailable', { version: availableAppUpdate?.latestVersion ?? '' })}</strong>
                    {appUpdateDownloading ? (
                      <>
                        <div className="app-update-download-meta">
                          <span>{appUpdatePercent === undefined
                            ? formatBytes(appUpdateProgress?.downloadedBytes ?? 0)
                            : `${formatBytes(appUpdateProgress?.downloadedBytes ?? 0)} / ${formatBytes(appUpdateProgress?.totalBytes ?? 0)}`}</span>
                          {appUpdatePercent !== undefined ? <span className="app-update-download-percent">{appUpdatePercent}%</span> : null}
                        </div>
                        <div
                          className="app-update-mini-progress"
                          role="progressbar"
                          aria-label={t('dialog.about.updateDownloading')}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={appUpdatePercent}
                          data-indeterminate={appUpdatePercent === undefined ? '' : undefined}
                        >
                          <span style={appUpdatePercent === undefined ? undefined : { width: `${appUpdatePercent}%` }} />
                        </div>
                      </>
                    ) : preparedAppUpdate !== null ? (
                      <span>{t('dialog.about.updateReadyMessage', { version: preparedAppUpdate.version })}</span>
                    ) : (
                      <span>{availableAppUpdate?.releaseNotes || t('dialog.about.updateAvailableMessage')}</span>
                    )}
                  </div>
                  {appUpdateDownloading ? (
                    <button className="secondary-button app-update-ready-action" onClick={cancelAppUpdateDownload} type="button">
                      {t('dialog.about.cancelDownload')}
                    </button>
                  ) : preparedAppUpdate !== null ? (
                    <div className="app-update-ready-actions">
                      <button className="secondary-button app-update-ready-action" onClick={() => setPreparedAppUpdate(null)} type="button">
                        {t('dialog.about.updateLater')}
                      </button>
                      <button className="primary-button app-update-ready-action" disabled={appUpdateRestarting} onClick={() => void completePreparedAppUpdate()} type="button">
                        {appUpdateRestarting ? t('dialog.about.updateRestarting') : t('dialog.about.updateRestart')}
                      </button>
                    </div>
                  ) : (
                    <button className="primary-button app-update-ready-action" onClick={() => void downloadAppUpdate()} type="button">
                      {t('dialog.about.updateDownload')}
                    </button>
                  )}
                </section>,
                document.body,
              )
            : null}
          {completedAppUpdate !== null
            ? createPortal(
                <section aria-live="polite" className="app-update-completed-prompt" role="status">
                  <button className="app-update-completed-close" onClick={() => setCompletedAppUpdate(null)} type="button" aria-label={t('dialog.about.closeAria')}>×</button>
                  <strong>{t('dialog.about.updateCompletedTitle', { version: completedAppUpdate.version })}</strong>
                  {completedAppUpdate.releaseNotes ? <span>{completedAppUpdate.releaseNotes}</span> : null}
                </section>,
                document.body,
              )
            : null}
          {uiState === "importing" && !importProgress && (
            <div className="activity-strip" role="status">
              <span className="activity-pulse" />
              <span className="activity-strip-message">
                {t("toolbar.importingProgress")}
              </span>
            </div>
          )}
          {exportProgress &&
            !["complete", "cancelled", "failed"].includes(
              exportProgress.phase,
            ) && (
              <div className="activity-strip" role="status">
                <span className="activity-pulse" />
                <span className="activity-strip-message">
                  {t("progress.exportingLibrary")}
                  {exportProgress.phase === "snapshot-db"
                    ? t("progress.snapshotDb")
                    : exportProgress.phase === "enumerate"
                      ? t("progress.enumerateFiles")
                      : exportProgress.phase === "compress"
                        ? t("progress.compressing")
                        : t("progress.copyingFiles", {
                            processed: exportProgress.filesProcessed,
                            total: exportProgress.totalFiles,
                            bytesProcessed: formatBytes(
                              exportProgress.bytesProcessed,
                            ),
                            bytesTotal: formatBytes(exportProgress.totalBytes),
                          })}
                </span>
                <button
                  className="secondary-button"
                  disabled={!exportProgress.exportId}
                  onClick={() => void cancelExport()}
                  type="button"
                >
                  {t("progress.cancelExport")}
                </button>
              </div>
            )}
          {importProgress &&
            !["complete", "cancelled", "failed"].includes(
              importProgress.phase,
            ) && (
              <div className="activity-strip import-progress-strip" role="status">
                <span className="activity-pulse" />
                <div className="import-progress-body">
                  <span className="activity-strip-message">
                    {(() => {
                      const headline = libraryTransferHeadlineKey(libraryTransferKind);
                      return headline.name
                        ? t(headline.key, { name: libraryTransferName })
                        : t(headline.key);
                    })()}
                    {importProgress.phase === "validate"
                      ? importProgress.totalFiles > 0
                        ? t("progress.readingSourceItems", {
                            processed: importProgress.filesProcessed,
                            total: importProgress.totalFiles,
                          })
                        : t("progress.validating")
                      : importProgress.phase === "copy"
                        ? importProgress.totalFiles > 0
                          ? t("progress.copyingFiles", {
                              processed: importProgress.filesProcessed,
                              total: importProgress.totalFiles,
                              bytesProcessed: formatBytes(importProgress.bytesProcessed),
                              bytesTotal: formatBytes(importProgress.totalBytes),
                            })
                          : t("progress.copying")
                        : t("progress.opening")}
                  </span>
                  {importProgress.totalFiles > 0 && (
                    <div
                      aria-valuemax={importProgress.totalFiles}
                      aria-valuemin={0}
                      aria-valuenow={Math.min(
                        importProgress.filesProcessed,
                        importProgress.totalFiles,
                      )}
                      className="task-progress-track import-progress-bar"
                      role="progressbar"
                    >
                      <div
                        className="task-progress-fill"
                        style={{
                          width: `${Math.round(
                            (Math.min(
                              importProgress.filesProcessed,
                              importProgress.totalFiles,
                            ) /
                              importProgress.totalFiles) *
                              100,
                          )}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
                {importProgress.cancelable !== false && (
                  <button
                    className="secondary-button"
                    onClick={() => void cancelImport()}
                    type="button"
                  >
                    {isLibraryOpenTransferKind(libraryTransferKind)
                      ? t("progress.cancelOpen")
                      : t("progress.cancelImport")}
                  </button>
                )}
              </div>
            )}
        <div
          className={`workspace-canvas${previewAsset ? " is-viewing" : previewRestoring ? " is-restoring" : ""}${externalDropActive ? " is-external-drop" : ""}`}
          onDragEnter={handleExternalDragEnter}
          onDragLeave={handleExternalDragLeave}
          onDragOver={handleExternalDragOver}
          onDragOverCapture={handleExternalDragOver}
          onDrop={handleExternalDrop}
          onMouseDown={showTagManagement || showPluginSidebarView ? undefined : handleCanvasMouseDown}
          onContextMenu={(event) => {
            const target = event.target;
            if (!(target instanceof Element)) return;
            if (
              target.closest(
                ".asset-card, .folder-card, button, [role='button'], [role='menuitem'], a, input, textarea, select",
              )
            ) {
              return;
            }
            if (!library || previewAsset || showTagManagement || showPluginSidebarView) return;
            event.preventDefault();
            openContextMenu(
              {
                type: "workspace",
                ...(selectedAssetIds.length > 0
                  ? { assetIds: [...selectedAssetIds] }
                  : {}),
              },
              { x: event.clientX, y: event.clientY },
            );
          }}
          ref={workspaceCanvasRef}
        >
          {/* Super-wgl2: rendered once, mutated directly via ref — a
              per-frame React state would re-render the whole grid. */}
          <div
            className="marquee-selection-box"
            ref={marqueeBoxRef}
          />
          {library && showPluginSidebarView ? (
            <PluginSidebarViewPanel
              activeView={activePluginSidebarView}
              libraryId={library.libraryId}
              pluginApi={(window as RendererWindow).super?.plugins}
            />
          ) : library && showTagManagement ? (
            <TagManagementWorkspace
              busy={busy}
              onCreate={handleCreateTagInManagement}
              onDeleteMany={handleDeleteTagsInManagement}
              onMerge={handleMergeTagsInManagement}
              onOpenTag={(tagId) => void chooseTag(tagId)}
              onRename={handleRenameTagInManagement}
              onSearchTags={(names, match) =>
                void handleSearchTagsFromManagement(names, match)
              }
              tags={tags}
            />
          ) : library ? (
            (contentReadFailed || folderBrowseError) && browseCanvasBodyLayout.mode === "empty" ? (
              <div className="empty-library" role="alert">
                <div className="empty-orbit"><Icon name="warning" size={24} /></div>
                <h1>{t("toast.readAssetsFailed")}</h1>
                {folderBrowseError ? <p>{folderBrowseError}</p> : null}
              </div>
            ) : (!browserSessionReady || uiState === "opening" || uiState === "creating" ||
              (browseCanvasBodyLayout.mode === "empty" && !(activeSmartCollectionId && !isConfiguredSmartCollectionActive)
                && (contentLoading || !browsePagination.firstPageReady || folderBrowseLoading))) ? (
              <div aria-busy="true" className="empty-library" role="status">
                <div className="empty-orbit"><Icon name="file" size={24} /></div>
                <h1>{t("common.loading")}</h1>
                <Progress
                  aria-label={t("common.loading")}
                  className="library-content-loading-progress"
                  indeterminate
                />
              </div>
            ) : browseCanvasBodyLayout.mode !== "empty" ? (
              <>
                {browseCanvasBodyLayout.showFolders && (
                  <div
                    className={
                      browseCanvasBodyLayout.mode === "folders-only"
                        ? "folder-card-row is-folders-only"
                        : "folder-card-row"
                    }
                    style={
                      {
                        "--folder-card-size": `${folderCardWidthPx}px`,
                        ...(panelResizing && panelReflowFrozenWidthRef.current
                          ? {
                              width: `${panelReflowFrozenWidthRef.current}px`,
                            }
                          : {}),
                      } as CSSProperties
                    }
                  >
                    {canvasFolderBrowseEntries.map((entry) => (
                      <FolderCard
                        draggable={!showTrash && !activeCollectionId}
                        entry={entry}
                        key={entry.folderId}
                        libraryId={library.libraryId}
                        trashed={showTrash}
                        {...(showTrash || activeCollectionId
                          ? {}
                          : createFolderCardDropHandlers(entry.folderId))}
                        onDragStart={(event) => {
                          if (activeCollectionId) {
                            event.preventDefault();
                            return;
                          }
                          const folderIds = resolveDraggedFolderIds(
                            entry.folderId,
                            selectedFolderIds,
                          );
                          event.dataTransfer.setData(
                            MANAGED_FOLDERS_DRAG_TYPE,
                            JSON.stringify(folderIds),
                          );
                          event.dataTransfer.effectAllowed = "move";
                        }}
                        onClick={(folderId, event) => {
                          if (activeCollectionId) return;
                          handleFolderCardClick(folderId, event);
                        }}
                        onContextMenu={(clickedEntry, event) => {
                          event.preventDefault();
                          if (activeCollectionId) return;
                          if (showTrash) {
                            openContextMenu(
                              {
                                type: "trashed-folder",
                                tombstoneId: clickedEntry.folderId,
                                name: clickedEntry.name,
                                relativePath: clickedEntry.relativePath,
                              },
                              { x: event.clientX, y: event.clientY },
                            );
                            return;
                          }
                          const intent = resolveBrowseContextMenuIntent(
                            { kind: "folder", id: clickedEntry.folderId },
                            {
                              assetIds: selectedAssetIds,
                              folderIds: selectedFolderIds,
                            },
                          );
                          if (intent.type === "single-folder") {
                            setSelectedFolderIds([intent.folderId]);
                            setSelectedAssetIds([]);
                            openContextMenu(
                              {
                                type: "folder",
                                folderId:
                                  clickedEntry.linkedFolderId ??
                                  intent.folderId,
                                name: clickedEntry.name,
                                locationKind: clickedEntry.locationKind,
                                linkedRelativePath:
                                  clickedEntry.locationKind === "linked" &&
                                  clickedEntry.relativePath
                                    ? clickedEntry.relativePath
                                    : undefined,
                              },
                              { x: event.clientX, y: event.clientY },
                            );
                            return;
                          }
                          if (intent.type !== "multi") return;
                          openContextMenu(
                            {
                              type: "multi-asset",
                              assetIds: [...intent.assetIds],
                              folderIds: [...intent.folderIds],
                              count:
                                intent.assetIds.length + intent.folderIds.length,
                            },
                            { x: event.clientX, y: event.clientY },
                          );
                        }}
                        onDoubleClick={(folderId) => {
                          if (showTrash) {
                            const entry = canvasFolderBrowseEntries.find(
                              (item) => item.folderId === folderId,
                            );
                            if (!entry) return;
                            void enterTrashAt(entry.folderId);
                            return;
                          }
                          if (activeCollectionId) {
                            void chooseCollection(
                              activeCollectionId,
                              collectionRecursive,
                              folderId,
                            );
                            return;
                          }
                          void chooseFolder(folderId);
                        }}
                        onMouseDown={(event) => {
                          cardMouseDownRef.current = event.button;
                        }}
                        selected={selectedFolderIdSet.has(entry.folderId)}
                      />
                    ))}
                  </div>
                )}
                {browseCanvasBodyLayout.showAssetGrid && (
                  <div
                    className={`asset-grid is-${assetViewMode}`}
                    ref={assetGridRef}
                    style={{
                      ...assetGridLayoutStyle(assetViewMode, assetCardSize),
                      ...(panelResizing && panelReflowFrozenWidthRef.current
                        ? {
                            width: `${panelReflowFrozenWidthRef.current}px`,
                            maxWidth: "none",
                          }
                        : {}),
                    }}
                  >
                  {(() => {
                    const showCornerBadges =
                      shouldShowAssetCardBadges(assetCardSize);
                    const renderAssetCard = (asset: AssetSummary) => {
                      const typeBadge = assetTypeBadgeLabel(
                        asset.mediaType,
                        asset.displayName,
                      );
                      const showExtension =
                        showCornerBadges &&
                        canvasPrefs.fields.badgeExtension &&
                        shouldShowExtensionBadge(asset.mediaType);
                      const showDuration =
                        showCornerBadges &&
                        canvasPrefs.fields.badgeDuration &&
                        shouldShowDurationBadge(
                          asset.mediaType,
                          asset.displayName,
                          asset.durationMs,
                        );
                      const showTypeBadge =
                        showCornerBadges &&
                        canvasPrefs.fields.badgeType &&
                        Boolean(typeBadge) &&
                        shouldShowTypeBadgeAlongsideExtension(showExtension) &&
                        !asset.deletedAt &&
                        !shouldShowMissingAssetOverlay(asset.availability);
                      const sourceBadgeLabel =
                        showCornerBadges &&
                        canvasPrefs.fields.badgeSource &&
                        !showTrash &&
                        shouldShowAssetSourceBadge(
                          sourceBadgeContext,
                          asset.managedFolderId,
                        )
                          ? resolveAssetSourceBadgeLabel(
                              folders,
                              asset.managedFolderId,
                              selectedFolderId ?? null,
                            )
                          : null;
                      const trashOriginBadgeLabel =
                        showTrash &&
                        asset.deletedAt &&
                        asset.trashedFromPath
                          ? trashedFromLabel(asset.trashedFromPath, locale)
                          : null;
                      const snippetCaption = resolveSearchSnippetCaption(
                        searchSnippets.get(asset.assetId),
                        asset.displayName,
                      );
                      const layoutThumbnailArtifactId =
                        layoutThumbnailArtifacts.libraryId === library?.libraryId
                          ? layoutThumbnailArtifacts.ids.get(asset.assetId)
                          : undefined;
                      const cardCover = resolveAssetCardCoverUrl({
                        libraryId: library?.libraryId,
                        assetId: asset.assetId,
                        mediaType: asset.mediaType,
                        availability: asset.availability,
                        deletedAt: asset.deletedAt,
                        thumbnailStatus: layoutThumbnailArtifactId
                          ? "ready"
                          : asset.thumbnailStatus,
                        thumbnailArtifactId:
                          layoutThumbnailArtifactId ?? asset.thumbnailArtifactId,
                      });
                      const showThumbnailFailure = shouldShowThumbnailFailureBadge(
                        asset,
                        thumbnailFailures.has(asset.assetId),
                      );
                      const renamingThisAsset =
                        assetRenameDialog?.assetId === asset.assetId;
                      const corruptAsset = isCorruptAsset(asset);
                      const CardTag = renamingThisAsset ? "div" : "button";
                      return (
                    <CardTag
                      aria-label={canvasPrefs.fields.name ? undefined : asset.displayName}
                      aria-pressed={selectedIdSet.has(asset.assetId)}
                      className={`asset-card${selectedIdSet.has(asset.assetId) ? " is-selected" : ""}${asset.availability === "missing" ? " is-missing" : ""}${corruptAsset ? " is-corrupt" : ""}${asset.deletedAt ? " is-trashed" : ""}${renamingThisAsset ? " is-renaming" : ""}`}
                      data-asset-id={asset.assetId}
                      title={asset.displayName}
                      draggable={!showTrash && !renamingThisAsset}
                      key={assetCardKey(library?.libraryId, asset.assetId)}
                      {...(renamingThisAsset
                        ? { role: "group" as const }
                        : { type: "button" as const })}
                      onMouseDown={(e) => {
                        cardMouseDownRef.current = e.button;
                        // A deliberate new selection supersedes delayed focus
                        // restoration from the previous viewer. Never steal it.
                        if (e.button === 0 && previewRestoreFrameRef.current !== null) {
                          cancelAnimationFrame(previewRestoreFrameRef.current);
                          previewRestoreFrameRef.current = null;
                          previewCloseGenerationRef.current += 1;
                          closingPreviewRef.current = null;
                          previewRestoringRef.current = false;
                          setPreviewRestoring(false);
                        }
                      }}
                      onMouseEnter={() => {
                        setHoveredAssetId(asset.assetId);
                      }}
                      onMouseLeave={() => {
                        clearHoveredAssetId(asset.assetId);
                      }}
                      onClick={(event) => {
                        if (renamingThisAsset) return;
                        cancelPendingReveal();
                        handleCardClick(asset.assetId, event);
                      }}
                      onKeyDown={(event) => {
                        if (
                          renamingThisAsset ||
                          assetViewMode !== "masonry" ||
                          event.key !== "Tab"
                        ) {
                          return;
                        }
                        const nextAssetId = resolveMasonryTabTarget(
                          selectionAssetIds ?? [],
                          asset.assetId,
                          event.shiftKey,
                        );
                        if (!nextAssetId) return;
                        const nextCard = workspaceCanvasRef.current?.querySelector<HTMLElement>(
                          `.asset-card[data-asset-id="${CSS.escape(nextAssetId)}"]`,
                        );
                        if (!nextCard) return;
                        event.preventDefault();
                        nextCard.focus();
                      }}
                      onDoubleClick={() => {
                        if (renamingThisAsset) return;
                        openAssetPreview(asset);
                      }}
                      onDragEnd={() => {
                        setDraggedMemberId(null);
                        managedAssetDragIdsRef.current = null;
                        // REQ-DND-003: unmount the custom drag ghost.
                        dismissAssetDragPreview(dragPreviewRef.current);
                        dragPreviewRef.current = null;
                      }}
                      onDragOver={(event) => {
                        if (draggedMemberId) event.preventDefault();
                      }}
                      onDragStart={(event) => {
                        // Collection member reorder keeps its own drag path.
                        if (activeCollectionId && !collectionRecursive) {
                          setDraggedMemberId(asset.assetId);
                          event.dataTransfer.effectAllowed = "move";
                          return;
                        }
                        // REQ-DND-001/002: folder/trash drops resolve this
                        // selection snapshot at the target (asset-drag-drop.ts).
                        const ids = resolveDraggedAssetIds(asset.assetId, selectedAssetIds);
                        // Native OS drag and Chromium HTML5 drag cannot share a
                        // single session: Electron requires preventDefault()
                        // before startDrag, while in-app E2E keeps the HTML5
                        // payload to exercise internal targets. The test flag
                        // only disables the OS hand-off; production always
                        // uses the native path.
                        // `globalThis` in preload is isolated from the page
                        // world when contextIsolation is enabled. Use the
                        // explicit diagnostics bridge so E2E HTML5 drops do
                        // not enter Electron's native OS drag loop, while
                        // production still uses startDrag().
                        const isE2e = Boolean(
                          (window as RendererWindow).super?.e2e,
                        );
                        if (!isE2e && api && library) {
                          // Electron's supported path is an asynchronous
                          // one-way IPC from dragstart. A synchronous round
                          // trip deadlocks when this native file drag returns
                          // to Super as a drop.
                          event.preventDefault();
                          api.startAssetDrag({
                            libraryId: library.libraryId,
                            assetIds: ids,
                          });
                          return;
                        }
                        managedAssetDragIdsRef.current = ids;
                        event.dataTransfer.setData(
                          MANAGED_ASSETS_DRAG_TYPE,
                          JSON.stringify(ids),
                        );
                        // Super-aa3: Option/Alt during dragover selects copy
                        // vs move via dropEffect; both must be allowed here.
                        event.dataTransfer.effectAllowed = "copyMove";
                        // REQ-DND-003: replace Chromium's full-card ghost with
                        // the small, translucent, rounded preview tile
                        // (asset-drag-preview.ts); the same super:// URL as
                        // the card's <img>, so it is already cached.
                        const preview = showAssetDragPreview({
                          thumbnailUrl:
                            asset.thumbnailStatus === "ready" &&
                            asset.thumbnailArtifactId &&
                            library
                              ? `super://preview/${library.libraryId}/${asset.thumbnailArtifactId}`
                              : null,
                          fileName: asset.displayName,
                          count: ids.length,
                          copyMode: resolveDragDropMode({
                            altKey: event.altKey,
                          }) === "copy",
                        });
                        dragPreviewRef.current = preview;
                        event.dataTransfer.setDragImage(
                          preview,
                          ASSET_DRAG_PREVIEW_WIDTH / 2,
                          ASSET_DRAG_PREVIEW_HEIGHT / 2,
                        );
                      }}
                      onDrop={(event) => {
                        if (!draggedMemberId) return;
                        event.preventDefault();
                        void reorderCollectionMember(
                          draggedMemberId,
                          asset.assetId,
                        );
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        cancelPendingReveal();
                        const intent = resolveBrowseContextMenuIntent(
                          { kind: "asset", id: asset.assetId },
                          {
                            assetIds: selectedAssetIds,
                            folderIds: selectedFolderIds,
                          },
                        );
                        if (intent.type === "single-asset") {
                          if (!selectedIdSet.has(intent.assetId)) {
                            setSelectedAssetIds([intent.assetId]);
                            setSelectedAssetId(intent.assetId);
                          }
                          setSelectedFolderIds([]);
                          if (library) {
                            openContextMenu(
                              {
                                type: "asset",
                                assetId: asset.assetId,
                                displayName: asset.displayName,
                                locationKind: asset.locationKind,
                                isAvailable: asset.availability === "available",
                                isDeleted: Boolean(asset.deletedAt),
                              },
                              { x: e.clientX, y: e.clientY },
                            );
                          }
                          return;
                        }
                        if (intent.type !== "multi" || !library) return;
                        openContextMenu(
                          {
                            type: "multi-asset",
                            assetIds: [...intent.assetIds],
                            folderIds: [...intent.folderIds],
                            count:
                              intent.assetIds.length + intent.folderIds.length,
                          },
                          { x: e.clientX, y: e.clientY },
                        );
                      }}
                      type="button"
                    >
                      <div
                        className="asset-preview"
                        title={
                          showThumbnailFailure
                            ? thumbnailFailures.get(asset.assetId)
                            : undefined
                        }
                      >
                        {(() => {
                          if (asset.mediaType === "text" && api && library) {
                            return (
                              <TextAssetPreviewTile
                                api={api}
                                assetId={asset.assetId}
                                displayName={asset.displayName}
                                libraryId={library.libraryId}
                                revisionId={asset.currentRevisionId}
                              />
                            );
                          }
                          const thumbCover = cardCover.url;
                          if (isCardSequencePlayable(asset) && library) {
                            const sequenceActive =
                              hoveredAssetId === asset.assetId ||
                              selectedAssetId === asset.assetId;
                            if (
                              thumbCover ||
                              asset.sequence?.frames.some(
                                (frame) => frame.thumbnailArtifactId,
                              )
                            ) {
                              return (
                                <AssetCardMedia
                                  alt={asset.displayName}
                                  coverUrl={thumbCover}
                                  hovering={hoveredAssetId === asset.assetId}
                                  hoverAudioPlay={canvasPrefs.hoverAudioPlay}
                                  hoverVideoSound={canvasPrefs.hoverVideoSound}
                                  isActive={sequenceActive}
                                  libraryId={library.libraryId}
                                  mediaMuted={viewerVolumeMuted}
                                  mediaVolume={viewerVolume}
                                  preview={null}
                                  sequence={asset.sequence}
                                />
                              );
                            }
                          }
                          const cardActive =
                            activePreviewAssetId === asset.assetId;
                          const cardThumbFailed =
                            asset.thumbnailStatus === "failed"
                            && !layoutThumbnailArtifactId;
                          if (isCardHoverPreviewable(asset)) {
                            if (
                              thumbCover ||
                              (cardActive && activeResolution?.url)
                            ) {
                              return (
                                <AssetCardMedia
                                  alt={asset.displayName}
                                  coverUrl={thumbCover}
                                  failed={cardThumbFailed}
                                  hovering={hoveredAssetId === asset.assetId}
                                  hoverAudioPlay={canvasPrefs.hoverAudioPlay}
                                  hoverVideoSound={canvasPrefs.hoverVideoSound}
                                  isActive={cardActive}
                                  libraryId={library.libraryId}
                                  mediaMuted={viewerVolumeMuted}
                                  mediaVolume={viewerVolume}
                                  onLiveVideoError={() =>
                                    retryLiveVideoProxyFallback(asset.assetId)
                                  }
                                  preview={
                                    cardActive ? activeResolution : null
                                  }
                                />
                              );
                            }
                          } else if (thumbCover) {
                            // Super-2ajm: unify with AssetCardMedia so a
                            // failed load shows the themed fallback icon
                            // instead of the browser's broken-image glyph.
                            return (
                              <AssetCardMedia
                                alt={asset.displayName}
                                coverUrl={thumbCover}
                                failed={cardThumbFailed}
                                hovering={hoveredAssetId === asset.assetId}
                                hoverAudioPlay={canvasPrefs.hoverAudioPlay}
                                hoverVideoSound={canvasPrefs.hoverVideoSound}
                                isActive={false}
                                libraryId={library.libraryId}
                                mediaMuted={viewerVolumeMuted}
                                mediaVolume={viewerVolume}
                                preview={null}
                              />
                            );
                          }
                          if (!assetSupportsThumbnail(asset)) {
                            return <FileTypeThumbnail fileName={asset.displayName} />;
                          }
                          return (
                            <>
                              <Icon
                                name={
                                  cardThumbFailed ? "broken-file" : "file"
                                }
                                size={28}
                              />
                              {!showExtension &&
                                shouldShowExtensionBadge(asset.mediaType) && (
                                  <span className="asset-extension">
                                    {fileExtensionLabel(asset.displayName)}
                                  </span>
                                )}
                            </>
                          );
                        })()}
                        {sourceBadgeLabel && (
                          <span
                            aria-label={t("scope.containingFolder", {
                              name: sourceBadgeLabel,
                            })}
                            className="asset-source-badge"
                            title={t("scope.containingFolder", {
                              name: sourceBadgeLabel,
                            })}
                          >
                            {sourceBadgeLabel}
                          </span>
                        )}
                        {trashOriginBadgeLabel && (
                          <span
                            aria-label={t("scope.containingFolder", {
                              name: trashOriginBadgeLabel,
                            })}
                            className="asset-source-badge"
                            title={asset.trashedFromPath ?? trashOriginBadgeLabel}
                          >
                            {trashOriginBadgeLabel}
                          </span>
                        )}
                        {showExtension && (
                          <span className="asset-extension">
                            {fileExtensionLabel(asset.displayName)}
                          </span>
                        )}
                        {showThumbnailFailure && (
                          <span className="missing-banner">
                            <Icon name="warning" size={12} />
                            {t("toast.thumbnailFailedBadge")}
                          </span>
                        )}
                        {shouldShowMissingAssetOverlay(asset.availability) && (
                          <span
                            aria-label={
                              corruptAsset
                                ? t("inspector.dataCorrupt")
                                : t("inspector.missing")
                            }
                            title={
                              corruptAsset
                                ? t("inspector.dataCorrupt")
                                : t("inspector.missing")
                            }
                            className="missing-overlay"
                          >
                            {(() => {
                              const affordance = corruptAsset
                                ? corruptAssetAffordance()
                                : missingAssetAffordance();
                              return (
                                <Icon
                                  color={affordance.iconColor}
                                  name={affordance.icon}
                                  size={28}
                                />
                              );
                            })()}
                          </span>
                        )}
                        {asset.deletedAt && (
                          <span
                            className="missing-banner"
                            style={{
                              background: "var(--raised-2)",
                              color: "var(--secondary)",
                              bottom: 6,
                              right: 6,
                            }}
                          >
                            <Icon name="trash" size={12} />
                            {t("inspector.trashed")}
                            {asset.remainingDays !== null &&
                              t("scope.remainingDays", {
                                days: asset.remainingDays,
                              })}
                          </span>
                        )}
                        {showDuration && asset.durationMs != null && (
                          <span className="asset-duration-badge">
                            {formatDuration(asset.durationMs)}
                          </span>
                        )}
                        {asset.sequence && (
                          <span className="asset-duration-badge asset-sequence-badge">
                            {asset.sequence.frameCount}F · {asset.sequence.fps} FPS ·{" "}
                            {formatSequenceDuration(
                              asset.sequence.frameCount,
                              asset.sequence.fps,
                            )}
                          </span>
                        )}
                        {showTypeBadge && typeBadge && (
                          <span className="asset-type-badge">{typeBadge}</span>
                        )}
                      </div>
                      {(renamingThisAsset ||
                        canvasPrefs.fields.name ||
                        canvasPrefs.fields.size ||
                        canvasPrefs.fields.date ||
                        snippetCaption != null ||
                        shouldShowGridDimensions(
                          canvasPrefs.fields,
                          assetViewMode,
                          asset.width,
                          asset.height,
                          { mediaType: asset.mediaType },
                        )) && (
                        <div
                          className={`asset-caption ${assetCaptionAlignClass(canvasPrefs.captionAlign)}`}
                        >
                          {shouldShowGridDimensions(
                            canvasPrefs.fields,
                            assetViewMode,
                            asset.width,
                            asset.height,
                            { mediaType: asset.mediaType },
                          ) &&
                            !renamingThisAsset && (
                              <span className="asset-dimensions">
                                {asset.width} × {asset.height}
                              </span>
                            )}
                          {(canvasPrefs.fields.name || renamingThisAsset) && (
                            <>
                              {renamingThisAsset && assetRenameDialog ? (
                                <AssetInlineRenameField
                                  ariaLabel={t("dialog.rename.fileTitle")}
                                  disabled={assetRenameDialog.submitting}
                                  error={assetRenameDialog.error}
                                  extensionLength={
                                    assetRenameDialog.extension.length
                                  }
                                  onCancel={cancelAssetRename}
                                  onChange={changeAssetRenameValue}
                                  onCommit={() => void submitAssetRename()}
                                  value={assetRenameDialog.value}
                                />
                              ) : (
                                <strong className="asset-caption-filename" title={asset.displayName}>
                                  {renderMiddleEllipsisFilename(asset.displayName, searchValue)}
                                </strong>
                              )}
                            </>
                          )}
                          {snippetCaption != null ? (
                            <span className="search-snippet">
                              {highlightSnippet(snippetCaption)}
                            </span>
                          ) : (canvasPrefs.fields.size ||
                              canvasPrefs.fields.date) ? (
                            <span>
                              {canvasPrefs.fields.size &&
                                formatBytes(asset.byteSize)}
                              {canvasPrefs.fields.size &&
                                canvasPrefs.fields.date &&
                                " · "}
                              {canvasPrefs.fields.date &&
                                formatDate(asset.modifiedAt, locale, t("common.unknownTime"))}
                            </span>
                          ) : null}
                        </div>
                      )}
                    </CardTag>
                    );
                    };
                    return assetRenderSections.map((section) => (
                      <div
                        className={
                          section.label ? "trash-folder-group" : undefined
                        }
                        key={section.key || "__root__"}
                      >
                        {section.label ? (
                          <h3 className="trash-folder-group-header">
                            {section.label}
                          </h3>
                        ) : null}
                        {assetViewMode === "masonry" ? (
                          <MasonryColumns
                            assets={section.assets}
                            layout={visibleBrowseLayout}
                            cardSize={assetCardSize}
                            renderCard={renderAssetCard}
                            renderLayoutPreview={(entry) =>
                              library ? (
                                <BrowseLayoutPreview
                                  entry={entry}
                                  fields={canvasPrefs.fields}
                                  libraryId={library.libraryId}
                                  previewArtifactId={
                                    layoutThumbnailArtifacts.libraryId === library.libraryId
                                      ? layoutThumbnailArtifacts.ids.get(entry.assetId)
                                      : undefined
                                  }
                                  viewMode="masonry"
                                />
                              ) : null
                            }
                            showCaption={
                              canvasPrefs.fields.name ||
                              canvasPrefs.fields.size ||
                              canvasPrefs.fields.date ||
                              canvasPrefs.fields.dimensions
                            }
                            captionBandPx={
                              canvasPrefs.fields.dimensions
                                ? MASONRY_DIMENSIONS_CAPTION_BAND_PX
                                : undefined
                            }
                            suspendScrollRestoration={
                              Boolean(previewAsset || previewRestoring)
                            }
                          />
                        ) : (
                          <JustifiedAssetRows
                            assets={section.assets}
                            layout={visibleBrowseLayout}
                            cardSize={assetCardSize}
                            renderCard={renderAssetCard}
                            renderLayoutPreview={(entry) =>
                              library ? (
                                <BrowseLayoutPreview
                                  entry={entry}
                                  fields={canvasPrefs.fields}
                                  libraryId={library.libraryId}
                                  previewArtifactId={
                                    layoutThumbnailArtifacts.libraryId === library.libraryId
                                      ? layoutThumbnailArtifacts.ids.get(entry.assetId)
                                      : undefined
                                  }
                                  viewMode="grid"
                                />
                              ) : null
                            }
                          />
                        )}
                      </div>
                    ));
                  })()}
                  {/* Keep the probe inside the content-sized grid. As a separate
                      workspace grid row it can sit before the overflowing
                      virtual canvas and never intersect at the actual tail. */}
                  {/* Super-87pd: invisible tail probe. A jump to the end fills
                      the last window, not pages 0 → 100 → 200. Super-6z5r:
                      no spinner or "loading more" copy. */}
                  {browsePagination.hasMorePages && (
                    <div
                      ref={browsePagination.sentinelRef}
                      className="browse-load-more"
                      aria-hidden="true"
                    />
                  )}
                  </div>
                )}
              </>
            ) : (
              <div className="empty-library">
                <div className="empty-orbit">
                  <Icon name={browseEmptyState.icon} size={24} />
                </div>
                <h1>{t(browseEmptyState.titleKey)}</h1>
                <p>{t(browseEmptyState.detailKey)}</p>
                {browseEmptyState.showImportActions ? (
                  <div className="empty-actions">
                    <button
                      className="primary-button"
                      onClick={() => void importAssets("files")}
                      type="button"
                    >
                      {t("toolbar.importFiles")}
                    </button>
                    <button
                      className="secondary-button"
                      onClick={() => void importAssets("folder")}
                      type="button"
                    >
                      {t("toolbar.importFolder")}
                    </button>
                  </div>
                ) : null}
              </div>
            )
          ) : null}
        </div>
        {/* Drop overlay lives outside the scrollable canvas so it stays put
            while the browse grid scrolls (Super-ns3r). */}
        {externalDropActive && (
          <div className="external-drop-overlay" role="status">
            <div className="external-drop-overlay-content">
              <Icon name="upload" size={28} />
              <strong>{t("toolbar.dropToImport")}</strong>
              <span>
                {activeCollectionId
                  ? t("toolbar.dropHintWithCollection")
                  : t("toolbar.dropHint")}
              </span>
            </div>
          </div>
        )}
        </div>
        {previewAsset && library && api && (
          <div className="viewer-fullscreen-host" ref={viewerFullscreenHostRef}>
          <WorkspacePreviewContext.Provider value={workspacePreviewSessions.get(previewAsset.assetId)!}>
          <AssetPreviewModal
            ref={previewModalRef}
            api={api}
            asset={previewAsset}
            chromeIdle={viewerChromeIdle}
            fullscreenHost={viewerFullscreenHostRef}
            key={workspaces.registry.activeId + ":" + previewAsset.assetId}
            libraryId={library.libraryId}
            onChromeActivity={onViewerChromeActivity}
            onSetColorSpace={(assetId, colorSpace) => {
              void persistAssetColorSpace(assetId, colorSpace);
            }}
            onClose={() => void closeAssetPreview()}
            onInfoNotice={setNotice}
            onNext={
              previewIndex >= 0 && previewIndex < visibleAssets.length - 1
                ? () => navigateAssetPreview(visibleAssets[previewIndex + 1]!)
                : undefined
            }
            onPrevious={
              previewIndex > 0
                ? () => navigateAssetPreview(visibleAssets[previewIndex - 1]!)
                : undefined
            }
            pluginApi={(window as RendererWindow).super?.plugins}
            pluginContributionRefreshKey={pluginContributionRefreshKey}
            gallery={{
              items: visibleAssets.map((galleryAsset) => ({
                assetId: galleryAsset.assetId,
                displayName: galleryAsset.displayName,
                mediaType: galleryAsset.mediaType,
                thumbnailUrl:
                  galleryAsset.thumbnailStatus === "ready" &&
                  galleryAsset.thumbnailArtifactId
                    ? `super://preview/${library.libraryId}/${galleryAsset.thumbnailArtifactId}`
                    : null,
              })),
              onSelect: (assetId) => {
                const index = visibleAssets.findIndex(
                  (candidate) => candidate.assetId === assetId,
                );
                if (index >= 0) navigateAssetPreview(visibleAssets[index]!);
              },
            }}
          />
          </WorkspacePreviewContext.Provider>
          </div>
        )}
      </section>
      <InspectorPanel
        selectedFolderId={selectedFolderId}
        folderInspectionOwner={metadataSession}
        browseContentPending={contentLoading || !browsePagination.firstPageReady || folderBrowseLoading || !browserSessionReady}
        indexedChildFolderCount={folderBrowseParentId === selectedFolderId && !folderRecursive ? folderBrowseEntries.length : undefined}
        aiContent={
          aiContent?.assetId === selectedAsset?.assetId ? aiContent : null
        }
        aiContentLoaded={aiContentLoadedAssetId === selectedAsset?.assetId}
        aiAnalyzing={aiAnalyzing}
        descriptionIsAi={descriptionIsAi}
        showAiBadges={aiUiPrefs.showAiBadges}
        allAssetCount={allAssetCount}
        allTags={tags}
        api={api}
        assetMetadata={singleMetadataReadState.status === "ready" ? assetMetadata : null}
        automaticPaletteRatios={automaticPaletteRatios}
        displayedPalette={displayedPalette}
        editDescription={editDescription}
        editFavorite={editFavorite}
        editRating={editRating}
        editSourceUrl={editSourceUrl}
        editAuthor={editAuthor}
        folderCount={folders.length}
        handleFavoriteToggle={handleFavoriteToggle}
        handleMetadataDescriptionInput={handleMetadataDescriptionInput}
        handleMetadataDescriptionSave={handleMetadataDescriptionSave}
        handleRatingClick={handleRatingClick}
        handleSourceUrlInput={handleSourceUrlInput}
        handleSourceUrlSave={handleSourceUrlSave}
        handleAuthorInput={handleAuthorInput}
        handleAuthorSave={handleAuthorSave}
        library={library}
        loadMetadata={loadMetadata}
        onAssignTagToAsset={handleInspectorAssignTag}
        onCreateAndAssignTag={handleInspectorCreateAndAssignTag}
        onOpenSourceUrl={handleOpenSourceUrl}
        onAnalyze={(assetId) => { void handleInspectorAnalyze(assetId); }}
        onResolveReanalysis={(assetId, accept) => { void resolveAiReanalysis(assetId, accept); }}
        onRelink={(assetId) => { void relinkMissingAsset(assetId); }}
        onPaletteColorCopy={(color, copied) => {
          if (copied) {
            setNotice(t("toast.colorCopiedAlt", { color }));
          } else {
            setError(t("toast.colorCopyUnavailable"));
          }
        }}
        onRemoveTagFromAsset={(tagId) => void handleInspectorRemoveTag(tagId)}
        selectedAsset={selectedAsset}
        selectedAssets={selectedAssets}
        selectedAssetIds={selectedAssetIds}
        metadataReadState={selectedAssetIds.length >= 2 ? multiMetadataReadState : singleMetadataReadState}
        onRetryMetadata={selectedAssetIds.length >= 2 ? retryMultiMetadata : retrySingleMetadata}
        multiEdit={multiEdit}
        versionConflict={versionConflict}
        pluginApi={(window as RendererWindow).super?.plugins}
        libraryId={library?.libraryId}
        pluginContributionRefreshKey={pluginContributionRefreshKey}
      />
      <ImageSequenceDialog
        count={
          imageSequenceDialog?.mode === "update"
            ? imageSequenceDialog.frameCount ?? 0
            : imageSequenceDialog?.assetIds.length ?? 0
        }
        error={imageSequenceDialog?.error}
        fps={imageSequenceDialog?.fps ?? DEFAULT_IMAGE_SEQUENCE_FPS}
        mode={imageSequenceDialog?.mode}
        onCancel={() => setImageSequenceDialog(null)}
        onFpsChange={(fps) =>
          setImageSequenceDialog((current) =>
            current ? { ...current, fps, error: null } : current,
          )
        }
        onSubmit={() =>
          void (
            imageSequenceDialog?.mode === "update"
              ? updateImageSequenceFps()
              : createSelectedImageSequence()
          )
        }
        open={imageSequenceDialog !== null}
        submitting={imageSequenceDialog?.submitting}
      />
      <ImageSequenceImportDialog
        error={imageSequenceImportError}
        offer={imageSequenceImportOffer}
        sequenceIndex={imageSequenceImportIndex}
        onCancel={() => {
          setImageSequenceImportOffer(null);
          setImageSequenceImportError(null);
        }}
        onConfirm={(input) => void confirmImageSequenceImportOffer(input)}
        open={imageSequenceImportOffer !== null}
        submitting={imageSequenceImportSubmitting}
      />
      {linkedRulesEditor && (
        <LinkedRulesDialog
          name={linkedRulesEditor.name}
          initialRules={linkedRulesEditor.rules}
          onClose={() => setLinkedRulesEditor(null)}
          onSave={(finalRules) => void saveLinkedRules(finalRules)}
        />
      )}
      {convertLinkedDialog.folderId && (
        <ConvertLinkedDialog
          folderName={convertLinkedDialog.name}
          folders={folders}
          targetFolderId={convertLinkedDialog.targetFolderId}
          onCancel={() =>
            setConvertLinkedDialog({
              folderId: "",
              name: "",
              targetFolderId: "",
            })
          }
          onConfirm={() => void convertLinkedToManaged()}
          onTargetChange={(targetFolderId) =>
            setConvertLinkedDialog((current) => ({
              ...current,
              targetFolderId,
            }))
          }
        />
      )}
      {linkedFolderCollectionDialog && (
        <LinkedFolderCollectionDialog
          collectionId={linkedFolderCollectionDialog.collectionId}
          collections={collections}
          folderName={linkedFolderCollectionDialog.name}
          recursive={linkedFolderCollectionDialog.recursive}
          submitting={linkedFolderCollectionDialog.submitting}
          onCancel={() => setLinkedFolderCollectionDialog(null)}
          onCollectionChange={(collectionId) =>
            setLinkedFolderCollectionDialog((current) =>
              current ? { ...current, collectionId } : current,
            )
          }
          onConfirm={() => void addLinkedFolderAssetsToCollection()}
          onRecursiveChange={(recursive) =>
            setLinkedFolderCollectionDialog((current) =>
              current ? { ...current, recursive } : current,
            )
          }
        />
      )}
      {restoreDialog && (
        <RestoreDialog
          assetIds={restoreDialog.assetIds}
          folders={folders}
          target={restoreDialog.target}
          conflictStrategy={restoreDialog.conflictStrategy}
          onTargetChange={(target) =>
            setRestoreDialog((current) =>
              current ? { ...current, target } : current,
            )
          }
          onStrategyChange={(strategy) =>
            setRestoreDialog((current) =>
              current ? { ...current, conflictStrategy: strategy } : current,
            )
          }
          onConfirm={() => void restoreTrashedAssets()}
          onCancel={() => setRestoreDialog(null)}
        />
      )}
      {moveDialog && (
        <MoveDialog
          assetIds={moveDialog.assetIds}
          folderIds={moveDialog.folderIds}
          folders={folders}
          targetFolderId={moveDialog.targetFolderId}
          conflictStrategy={moveDialog.conflictStrategy}
          folderOnly={
            moveDialog.folderIds.length > 0 && moveDialog.assetIds.length === 0
          }
          onTargetChange={(folderId) =>
            setMoveDialog((current) =>
              current ? { ...current, targetFolderId: folderId } : current,
            )
          }
          onStrategyChange={(strategy) =>
            setMoveDialog((current) =>
              current ? { ...current, conflictStrategy: strategy } : current,
            )
          }
          onConfirm={() => void moveManagedAssets()}
          onCancel={() => setMoveDialog(null)}
        />
      )}
      <CollectionEditorDialog
        open={collectionEditor !== null}
        description={collectionEditor?.description ?? ""}
        coverAssetId={collectionEditor?.coverAssetId ?? ""}
        assetOptions={visibleAssets.map((asset) => ({
          assetId: asset.assetId,
          displayName: asset.displayName,
        }))}
        onDescriptionChange={(d) =>
          setCollectionEditor((current) =>
            current ? { ...current, description: d } : current,
          )
        }
        onCoverAssetChange={(id) =>
          setCollectionEditor((current) =>
            current ? { ...current, coverAssetId: id } : current,
          )
        }
        onSave={() => void saveCollectionDetails()}
        onCancel={() => setCollectionEditor(null)}
      />
      <AiSmartCollectionDialog
        open={aiSmartSearchOpen}
        planning={aiSmartSearchPlanning}
        plan={aiSmartSearchPlan}
        temporaryCollection={aiSmartTemporaryCollection}
        onClose={() => {
          if (!aiSmartSearchPlanning && !aiSmartTemporaryCollection) {
            setAiSmartSearchOpen(false);
            setAiSmartSearchPlan(null);
          }
        }}
        onSubmit={(request) => void createAiTemporarySmartCollection(request)}
        onKeepTemporary={keepAiTemporarySmartCollection}
        onDiscardTemporary={() => void discardAiTemporarySmartCollection()}
      />
      <AiBatchReviewDialog
        review={aiBatchReview}
        onClose={() => setAiBatchReview(null)}
      />
      <RenameDialog
        open={renameTarget !== null}
        kind={renameTarget?.kind ?? "collection"}
        currentName={renameTarget?.name ?? ""}
        onNameChange={(name) =>
          setRenameTarget((current) =>
            current ? { ...current, name } : current,
          )
        }
        onSave={() => {
          if (!renameTarget) return;
          if (renameTarget.kind === "collection")
            void renameCollection();
          else {
            const target = renameTarget;
            setRenameTarget(null);
            void renameSmartCollection(target.id, target.name);
          }
        }}
        onCancel={() => setRenameTarget(null)}
      />
      <PluginManagerDialog
        libraryId={library?.libraryId}
        onClose={() => setPluginManagerOpen(false)}
        open={pluginManagerOpen}
        pluginApi={(window as RendererWindow).super?.plugins}
        refreshKey={pluginContributionRefreshKey}
      />
      <ConfirmActionDialog
        cancelLabel={t("common.cancel")}
        confirmLabel={t("shell.removeLibraryConfirmAction")}
        danger
        message={t("shell.removeLibraryConfirmMessage", {
          name: library?.displayName ?? t("shell.myLibrary"),
        })}
        onCancel={() => setRemoveLibraryConfirmOpen(false)}
        onConfirm={() => {
          setRemoveLibraryConfirmOpen(false);
          void removeLibrary();
        }}
        open={removeLibraryConfirmOpen}
        title={t("shell.removeLibraryConfirmTitle")}
      />
      <AppSettingsDialog
        onOpenPluginManager={() => {
          setAppSettingsOpen(false);
          setPluginManagerOpen(true);
        }}
        onQuickStart={() => { setAppSettingsOpen(false); quickStart.start(); }}
        activeCategory={appSettingsCategory}
        aiConfigPanel={
          <AiConfigDialog
            open={appSettingsOpen && appSettingsCategory === "ai"}
            variant="embedded"
            apiKey={aiApiKey}
            apiFormat={aiApiFormat}
            model={aiModel}
            baseUrl={aiBaseUrl}
            languages={aiLanguages}
            concurrencyLimit={aiConcurrencyLimit}
            maxAnalysisImageEdgePx={aiMaxAnalysisImageEdgePx}
            hasKey={aiHasKey}
            descriptionEnabled={aiDescriptionEnabled}
            tagsEnabled={aiTagsEnabled}
            ratingEnabled={aiRatingEnabled}
            forceExistingTags={aiForceExistingTags}
            analysisSettings={aiAnalysisSettings}
            disclaimerAccepted={aiDisclaimerAccepted}
            autoAnalyzeEnabled={aiAutoAnalyzeEnabled}
            connectionState={aiConnectionState}
            connectionReason={aiConnectionReason}
            onApiKeyChange={setAiApiKey}
            onApiFormatChange={setAiApiFormat}
            onModelChange={setAiModel}
            onBaseUrlChange={setAiBaseUrl}
            onLanguagesChange={setAiLanguages}
            onConcurrencyLimitChange={commitAiConcurrencyLimit}
            onMaxAnalysisImageEdgePxChange={commitAiMaxAnalysisImageEdgePx}
            onDescriptionEnabledChange={setAiDescriptionEnabled}
            onTagsEnabledChange={setAiTagsEnabled}
            onRatingEnabledChange={setAiRatingEnabled}
            onForceExistingTagsChange={setAiForceExistingTags}
            onAnalysisSettingsChange={setAiAnalysisSettings}
            onCommitAnalysisSettingsPatch={commitAiAnalysisSettingsPatch}
            onDisclaimerAcceptedChange={setAiDisclaimerAccepted}
            onAutoAnalyzeEnabledChange={setAiAutoAnalyzeEnabled}
            saveVerifying={aiSaveVerifying}
            onClose={() => {
              if (aiSaveVerifying) return;
              setAiApiKey("");
              // Keep global connection state for heartbeat / context menu
              // (Super-rsbt); re-sync from stored credentials after draft edits.
              void probeStoredAiConnection();
            }}
            onSave={() => void saveAiConfig()}
            onTestConnection={testAiConnectionFromDialog}
            onFetchModels={fetchAiModelsFromDialog}
          />
        }
        aiUiPrefs={aiUiPrefs}
        autoDetectImageSequences={imageSequencePrefs.autoDetectOnImport}
        rememberWindowState={rememberWindowState}
        canvasPrefs={canvasPrefs}
        onActiveCategoryChange={setAppSettingsCategory}
        onClose={() => {
          setAppSettingsOpen(false);
          setAppSettingsCategory("general");
        }}
        onSetViewMode={(mode) => {
          setCanvasPrefs((p) => ({ ...p, viewMode: mode }));
        }}
        onSetCaptionAlign={(align) => {
          setCanvasPrefs((p) => ({ ...p, captionAlign: align }));
        }}
        onToggleField={(field) => {
          setCanvasPrefs((p) => ({
            ...p,
            fields: { ...p.fields, [field]: !p.fields[field] },
          }));
        }}
        onToggleHoverAudioPlay={() => {
          setCanvasPrefs((p) => ({ ...p, hoverAudioPlay: !p.hoverAudioPlay }));
        }}
        onToggleHoverVideoSound={() => {
          setCanvasPrefs((p) => ({ ...p, hoverVideoSound: !p.hoverVideoSound }));
        }}
        onToggleShowAiBadges={() => {
          setAiUiPrefs((p) => ({ ...p, showAiBadges: !p.showAiBadges }));
        }}
        onToggleAutoDetectImageSequences={() => {
          setImageSequencePrefs((p) => ({
            ...p,
            autoDetectOnImport: !p.autoDetectOnImport,
          }));
        }}
        onToggleRememberWindowState={toggleRememberWindowState}
        onOpenAppLog={openAppLog}
        onOpenExtensionReleases={() => {
          void (window as RendererWindow).super?.shell?.openExternalUrl(
            "https://github.com/aimtowin/Super/releases/latest",
          );
        }}
        pluginApi={(window as RendererWindow).super?.plugins}
        pluginContributionRefreshKey={pluginContributionRefreshKey}
        libraryId={library?.libraryId}
        mcpApi={(window as RendererWindow).super?.mcp}
        open={appSettingsOpen}
        moduleVisibility={moduleVisibility}
        onToggleModule={(key, value) => {
          layoutTransition.pulse();
          setModuleVisible(key, value);
        }}
        syncServerCallbacks={{
          async syncListServers() {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncListServers();
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
          async syncSaveServer(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncSaveServer(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
          async syncDeleteServer(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncDeleteServer(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true };
          },
          async syncProbe(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncProbe(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
        }}
      />
      <LibrarySettingsDialog
        api={api}
        key={`${library?.libraryId ?? "none"}:${librarySettingsOpen ? "open" : "closed"}:${gitignoreContent}`}
        library={library}
        open={librarySettingsOpen}
        gitignoreContent={gitignoreContent}
        onClose={() => {
          setLibrarySettingsOpen(false);
        }}
        onSaveName={async (name) => {
          const owner = metadataSession;
          if (!api || !library || !metadataController.isCurrent(owner)) return;
          const result = await api.rename({ libraryId: library.libraryId, displayName: name });
          if (!metadataController.isCurrent(owner)) return;
          if (!result.ok) {
            setError(messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")));
            return;
          }
          updateMetadataSessionSummary(owner, result.value);
          setNotice(t("toast.librarySettingsSaved"));
        }}
        onSaveGitignore={async (content) => {
          if (!api || !library) return;
          const result = await api.setGitignore({ libraryId: library.libraryId, content });
          if (!result.ok) {
            setError(messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")));
            return;
          }
          setGitignoreContent(result.value.content);
          setNotice(t("toast.librarySettingsSaved"));
          await reloadCurrentContent();
        }}
        syncCallbacks={{
          async syncListServers() {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncListServers();
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
          async syncProbe(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncProbe(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
          async syncPreview(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncPreview(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
          async syncRun(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncRun(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
          async syncSaveBinding(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncSaveBinding(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true };
          },
          async syncGetBinding(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncGetBinding(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
        }}
        syncProgress={syncProgress}
      />
      {batchFolderTarget && api && library && <BatchFoldersDialog api={api} libraryId={library.libraryId} key={library.libraryId}
        parentFolderId={batchFolderTarget.parent} linked={batchFolderTarget.linked}
        onClose={() => setBatchFolderTarget(null)} onDone={() => reloadCurrentContentRef.current()} />}
      <OpenSyncLibraryDialog
        callbacks={{
          async syncListServers() {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncListServers();
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
          async syncListRemoteLibraries(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncListRemoteLibraries(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
          async syncOpenRemoteLibrary(input) {
            if (!api) return { ok: false, message: t("common.unavailable") };
            const result = await api.syncOpenRemoteLibrary(input);
            if (!result.ok) return { ok: false, message: messageForPublicError(result.error, locale, t("toast.librarySettingsSaveFailed")) };
            return { ok: true, value: result.value };
          },
        }}
        onClose={() => setOpenSyncLibraryOpen(false)}
        onOpened={(opened) => {
          void (async () => {
            if (!api) return;
            await runLibraryOpenPipeline(
              "opening",
              () => Promise.resolve({ ok: true, value: opened }),
              t("toast.openRecentFailed"),
            );
          })();
        }}
        open={openSyncLibraryOpen}
      />
      <AppLogDialog
        automationCorrelationId={appLogAutomationCorrelationId}
        entries={appLogEntries}
        errorCode={appLogErrorCode}
        loading={appLogLoading}
        onClose={() => setAppLogOpen(false)}
        onAutomationCorrelationIdChange={setAppLogAutomationCorrelationId}
        onRefresh={() => void refreshAppLog()}
        onReveal={() => {
          const bridge = (window as RendererWindow).super?.shell;
          if (!bridge?.revealAppLog) {
            setError(t("toast.aiRevealLogFailed"));
            return;
          }
          void bridge.revealAppLog().then((result) => {
            if (!result.ok) setError(t("toast.aiRevealLogFailed"));
          });
        }}
        open={appLogOpen}
      />
      {library?.recovery && (
        <LibraryRecoveryDialog
          onClose={() => setLibraryRecoveryDialogOpen(false)}
          onRevealReport={() => void revealRecoveryReport()}
          open={libraryRecoveryDialogOpen}
          recovery={library.recovery}
        />
      )}
      <ScriptSandboxPreviewDialog
        automation={(window as RendererWindow).super?.automation}
        libraryId={library?.libraryId ?? null}
        onClose={() => {
          setScriptSandboxPreviewOpen(false);
        }}
        onExecutionSettled={() => refreshAfterAutomationScript()}
        onOpenExecutionLog={(logId) => {
          setScriptSandboxPreviewOpen(false);
          openAppLog(logId);
        }}
        open={scriptSandboxPreviewOpen}
      />
      <AboutDialog
        open={aboutOpen}
        version={SUPER_VERSION}
        onClose={() => setAboutOpen(false)}
        updateResult={appUpdateResult}
        updateProgress={appUpdateProgress}
        checkingForUpdates={appUpdateChecking}
        downloadingUpdate={appUpdateDownloading}
        onCheckForUpdates={() => void checkForAppUpdates()}
        onDownloadAndInstall={() => void downloadAppUpdate()}
        onCancelDownload={cancelAppUpdateDownload}
      />
      <CreateDialog
        busy={busy}
        open={dialog === "library" && createLibraryPhase !== "start"}
        phase={createLibraryPhase === "start" ? "form" : createLibraryPhase}
        value={dialogValue}
        onValueChange={setDialogValue}
        onBackToStart={() => {
          // 2.5.1 阶段 4：起始页已由资源库索引 / 品牌空页承担，表单返回即关闭。
          if (createLibraryPhase === "eagle") {
            cancelEagleInspectFlow();
            setDialog(null);
            return;
          }
          if (createLibraryPhase === "billfish") {
            cancelBillfishInspectFlow();
            setDialog(null);
            return;
          }
          setDialog(null);
          setCreateLibraryPhase("start");
        }}
        onSubmit={() => {
          if (createLibraryPhase === "eagle") {
            void submitEagleLibraryName();
            return;
          }
          if (createLibraryPhase === "billfish") {
            void submitBillfishLibraryName();
            return;
          }
          setDialog(null);
          const session = libraryIndexSessionRef.current;
          void runLibraryOperation("create").then((opened) => {
            if (opened && libraryIndexSessionRef.current === session) {
              closeLibraryIndex();
            }
          });
        }}
        onCancel={() => {
          if (createLibraryPhase === "eagle") {
            cancelEagleInspectFlow();
          }
          if (createLibraryPhase === "billfish") {
            cancelBillfishInspectFlow();
          }
          setDialog(null);
          setCreateLibraryPhase("start");
        }}
      />
      {conflicts && conflictPhase === "name" && library && (
        <NameConflictDialog
          submitting={importConfirmationSubmitting}
          conflicts={conflicts}
          libraryId={library.libraryId}
          decision={nameDecision}
          remember={rememberNameConflict}
          onDecisionChange={setNameDecision}
          onRememberChange={setRememberNameConflict}
          onCancel={() => void abandonConflicts()}
          onConfirm={() => confirmNameConflictDialog()}
        />
      )}
      {conflicts && conflictPhase === "duplicate" && library && (
        <ContentDuplicateDialog
          submitting={importConfirmationSubmitting}
          conflicts={conflicts}
          libraryId={library.libraryId}
          decision={duplicateDecision}
          remember={rememberDuplicate}
          onDecisionChange={setDuplicateDecision}
          onRememberChange={setRememberDuplicate}
          onCancel={() => void abandonConflicts()}
          onConfirm={() => confirmContentDuplicateDialog()}
        />
      )}
      {exportDialogOpen && (
        <ExportDialog
          open={exportDialogOpen}
          exporting={
            exportProgress !== null &&
            !["complete", "cancelled", "failed"].includes(exportProgress.phase)
          }
          onClose={() => setExportDialogOpen(false)}
          onExportFolder={(includeLinked) =>
            void exportLibrary("folder", includeLinked)
          }
          onExportZip={(includeLinked) =>
            void exportLibrary("zip", includeLinked)
          }
        />
      )}
      <OpenLibraryChooserDialog
        open={openLibraryChooserOpen}
        onCancel={() => setOpenLibraryChooserOpen(false)}
        onOpenSuper={() => {
          setOpenLibraryChooserOpen(false);
          if (library) setDialog(null);
          void runLibraryOperation("open");
        }}
        onOpenSyncLibrary={() => {
          setOpenLibraryChooserOpen(false);
          setAppSettingsOpen(false);
          setOpenSyncLibraryOpen(true);
        }}
        onOpenEagle={() => {
          setOpenLibraryChooserOpen(false);
          void openEagleLibrary();
        }}
        onOpenBillfish={() => {
          setOpenLibraryChooserOpen(false);
          void openBillfishLibrary();
        }}
      />
      <ImportLibraryChooserDialog
        open={importLibraryChooserOpen}
        externalKind={library ? "import" : "open"}
        onCancel={() => setImportLibraryChooserOpen(false)}
        onImportFolder={() => {
          setImportLibraryChooserOpen(false);
          void startImport();
        }}
        onImportZip={() => {
          setImportLibraryChooserOpen(false);
          void startImportZip();
        }}
        onOpenEagle={() => {
          setImportLibraryChooserOpen(false);
          void openEagleLibrary();
        }}
        onImportEagle={() => {
          setImportLibraryChooserOpen(false);
          void importEagleLibrary();
        }}
        onOpenBillfish={() => {
          setImportLibraryChooserOpen(false);
          void openBillfishLibrary();
        }}
        onImportBillfish={() => {
          setImportLibraryChooserOpen(false);
          void importBillfishLibrary();
        }}
      />
      {importValidated && (
        <ImportDialog
          open
          validated={importValidated}
          importing={
            importProgress !== null &&
            !["complete", "cancelled", "failed"].includes(importProgress.phase)
          }
          onClose={() => setImportValidated(null)}
          onImportCopy={() => void completeImportCopy()}
          onImportOpenInPlace={() => void completeImportInPlace()}
          onImportZip={() => {
            setImportValidated(null);
            void startImportZip();
          }}
        />
      )}
      <RelinkPreview
        session={batchRelinkPreview}
        keepMetadata={batchRelinkKeepMetadata}
        onKeepMetadataChange={setBatchRelinkKeepMetadata}
        onApply={() => void applyBatchRelink()}
        onCancel={() => void cancelBatchRelink()}
      />
      <AiConnectionFailureDialog
        failedCount={aiConnectionFailureGate.failedJobIds.length}
        onAbort={onAiConnectionFailureAbort}
        onRetry={handleAiConnectionFailureRetry}
        open={aiConnectionFailureGate.open}
      />
      <FatalAlertDialog
        message={fatalAlertMessage}
        title={fatalDialogTitle}
        onDismiss={dismissFatalAlert}
      />
      <MediaJobsDialog
        historyCutoff={TASK_HISTORY_SESSION_START}
        open={mediaJobsOpen && library !== null}
        mediaJobs={mediaJobs}
        mediaJobsLoading={mediaJobsLoading}
        aiJobs={aiJobs}
        pluginJobs={pluginJobs}
        linkedFolderRemovalJobs={linkedFolderRemovalJobs}
        linkedFolderIndexJobs={linkedFolderIndexJobs}
        onClose={() => setMediaJobsOpen(false)}
        onControlMediaJobs={(action, jobIds) => void controlMediaJobs(action, jobIds)}
        onControlAiJobs={(action, jobIds) => void controlAiJobs(action, jobIds)}
        onControlLinkedFolderRemoval={(action, jobIds) =>
          void controlLinkedFolderRemoval(action, jobIds)
        }
        onControlLinkedFolderIndex={(action, jobIds) =>
          void controlLinkedFolderIndex(action, jobIds)
        }
        onRevealAppLog={() => {
          const shellBridge = (window as RendererWindow).super?.shell;
          if (!shellBridge?.revealAppLog) {
            setError(t("toast.aiRevealLogFailed"));
            return;
          }
          void shellBridge.revealAppLog().then((result) => {
            if (!result.ok) setError(t("toast.aiRevealLogFailed"));
          });
        }}
        onViewAppLog={openAppLog}
      />
      {/* Unified context menu */}
      {api && library && folderCoverTarget?.libraryId === library.libraryId && <FolderCoverDialog
        key={`${library.libraryId}:${folderCoverTarget.folderId}`} api={api} libraryId={library.libraryId}
        folderId={folderCoverTarget.folderId} name={folderCoverTarget.name} onClose={() => setFolderCoverTarget(null)}
        onSaved={() => setFolderBrowseRefreshToken(value => value + 1)} />}
      <AssetContextMenu
        onSetFolderCover={(folderId, name) => { if (library) setFolderCoverTarget({ libraryId: library.libraryId, folderId, name }); }}
        busy={busy}
        libraryId={library?.libraryId}
        pluginBrowseScope={pluginBrowseScope}
        pluginViewerState={pluginViewerState}
        pluginApi={(window as RendererWindow).super?.plugins}
        pluginContributionRefreshKey={pluginContributionRefreshKey}
        tags={tags}
        collections={collections}
        linkedFolders={linkedFolders}
        managedFolders={folders}
        activeCollectionId={activeCollectionId}
        assets={visibleAssets}
        onRenameSmartCollection={(id, name) => setRenameTarget({ kind: "smart", id, name })}
        onUpdateSmartCollection={(id) => { void updateSmartCollectionQuery(id); }}
        onDeleteSmartCollection={(id) => { void deleteSmartCollection(id); }}
        onRenameOrganization={(id, name) => {
          cancelInlineSmartCollectionEdit();
          openInlineCollectionRename(id, name);
        }}
        onCreateSubcollection={(parentId) => {
          cancelInlineSmartCollectionEdit();
          setShowCollectionInput(true);
          setCollectionInputValue("");
          setNewCollectionParentId(parentId);
        }}
        onEditCollectionDetails={(collectionId) => {
          const collection = collections.find((c) => c.collectionId === collectionId);
          if (collection)
            setCollectionEditor({
              collectionId: collection.collectionId,
              description: collection.description ?? "",
              coverAssetId: collection.coverAssetId ?? "",
            });
        }}
        onDeleteOrganization={(id, name) => {
          requestDeleteCollection(id, name);
        }}
        onCreateSubfolder={(folderId) => {
          cancelInlineSmartCollectionEdit();
          openInlineFolderCreate(folderId);
        }}
        onSetIgnore={({ locationKind, linkedFolderId, relativePath, pathKind, ignored, name }) => {
          void setIgnoreState({ locationKind, linkedFolderId, relativePath, pathKind, ignored, name });
        }}
        onRenameFolder={(folderId, currentName) => {
          cancelInlineSmartCollectionEdit();
          openInlineFolderRename(folderId, currentName);
        }}
        onOpenFolderInFileManager={(folderId) => {
          void handleOpenFolderInFileManager(folderId);
        }}
        onCopyFolderPath={(folderId) => {
          void handleCopyFolderPath(folderId);
        }}
        onCopyFolder={(folderId) => {
          void handleCopyFolder(folderId);
        }}
        onPasteIntoFolder={(folderId) => {
          void pasteIntoFolder(folderId);
        }}
        onCloneFolder={(folderId) => {
          void cloneFolder(folderId);
        }}
        onMoveFolder={(folderIds) =>
          setMoveDialog({
            assetIds: [],
            folderIds: [...folderIds],
            targetFolderId: null,
            conflictStrategy: "keep-both",
          })
        }
        onOpenLinkedRules={(folder) => void openLinkedRules(folder)}
        onAddLinkedFolderToCollection={(linkedFolderId, relativePath, name) => {
          setLinkedFolderCollectionDialog({
            linkedFolderId,
            relativePath,
            name,
            collectionId: "",
            recursive: true,
            submitting: false,
          });
        }}
        onTrashManagedFolder={(folderId, name) => {
          requestTrashManagedFolder(folderId, name);
        }}
        onDeleteFolderFromDisk={({ folderId, name, locationKind, linkedRelativePath }) => {
          if (locationKind === "managed") {
            openDiskDelete({ kind: "managed", folderId, name });
            return;
          }
          if (linkedRelativePath) {
            openDiskDelete({
              kind: "linked-child",
              folderId: linkedRevealFolderId(folderId, linkedRelativePath),
              linkedFolderId: folderId,
              relativePath: linkedRelativePath,
              name,
            });
          } else {
            openDiskDelete({
              kind: "linked-child",
              folderId,
              linkedFolderId: folderId,
              relativePath: "",
              name,
            });
          }
        }}
        onRemoveLinkedFolder={(folderId, name) => {
          void removeLinkedFolder(folderId, name);
        }}
        onTrashLinkedFolderSubtree={(linkedFolderId, relativePath, name) => {
          void trashLinkedFolderSubtree(linkedFolderId, relativePath, name);
        }}
        onBatchAssignTag={(tagId, assetIds) => {
          void batchAssignTagToSelection(tagId, assetIds);
        }}
        onBatchRemoveTag={(tagId, assetIds) => {
          void batchRemoveTagFromSelection(tagId, assetIds);
        }}
        onBatchAddToCollection={(collectionId, assetIds) => {
          void batchAddSelectionToCollection(collectionId, assetIds);
        }}
        onBatchRemoveFromCollection={(collectionId, assetIds) => {
          void batchRemoveSelectionFromCollection(collectionId, assetIds);
        }}
        onMoveToFolder={(assetIds, folderIds) =>
          setMoveDialog({
            assetIds: [...assetIds],
            folderIds: [...(folderIds ?? [])],
            targetFolderId: null,
            conflictStrategy: "keep-both",
          })
        }
        onTrash={(assetIds, folderIds) => {
          void trashMixedSelection(assetIds, folderIds ?? []);
        }}
        onDeleteFromDisk={(assetIds, folderIds) => {
          requestSelectionDiskDelete(assetIds, folderIds ?? []);
        }}
        onRestore={(assetIds) => {
          void requestRestoreTrashedAssets(assetIds);
        }}
        onPermanentDelete={(assetIds) => {
          void deletePermanentFromTrash(assetIds);
        }}
        onRelink={(assetId) => { void relinkMissingAsset(assetId); }}
        onAnalyze={(assetId, batchIds) => {
          void handleAnalyzeClick(assetId, batchIds);
        }}
        onAnalyzeFolder={(folderId, name) => { void analyzeUnanalyzedFolder(folderId, name); }}
        onClearAiContent={(assetIds) => { void handleClearAiContent(assetIds); }}
        canAnalyze={
          aiAnalyzeConnectionReady(aiHasKey, aiConnectionState) && !aiAnalyzing
        }
        aiDisconnected={aiAnalyzeShowsDisconnectGlyph(
          aiHasKey,
          aiConnectionState,
        )}
        onCopyToLinked={(folder, assetIds) => { void copyManagedSelectionToLinked(folder, assetIds); }}
        onClearSelection={clearAssetSelection}
        onOpenExternal={(assetId) => { void handleOpenExternal(assetId); }}
        onViewAsset={(assetId) => {
          const asset = visibleAssets.find((item) => item.assetId === assetId);
          if (asset) openAssetPreview(asset);
        }}
        onSetAssetColorSpace={(assetId, colorSpace) => {
          void persistAssetColorSpace(assetId, colorSpace);
        }}
        onCreateImageSequence={(assetIds) =>
          setImageSequenceDialog({
            assetIds: [...assetIds],
            mode: "create",
            fps: DEFAULT_IMAGE_SEQUENCE_FPS,
            submitting: false,
            error: null,
          })
        }
        onSetImageSequenceFps={(sequenceId, frameCount, fps) => {
          setImageSequenceDialog({
            assetIds: [],
            mode: "update",
            sequenceId,
            frameCount,
            fps,
            submitting: false,
            error: null,
          });
        }}
        onDissolveImageSequence={(sequenceId) => {
          void dissolveSelectedImageSequence(sequenceId);
        }}
        onDissolveImageSequences={(sequenceIds) => {
          void dissolveSelectedImageSequences(sequenceIds);
        }}
        onRevealInFolder={(assetId) => { void handleRevealInFolder(assetId); }}
        onCopyFilePath={(assetId) => { void handleCopyFilePath(assetId); }}
        onCopyAssetFiles={(assetIds) => {
          void handleCopyAssetFiles(assetIds);
        }}
        pasteTargetFolderId={browsePasteDestination}
        onRenameAssetFile={(assetId) => { openAssetRename(assetId); }}
        onRemoveFromCurrentCollection={(assetId) => {
          if (activeCollectionId) void removeAssetFromCollection(assetId, activeCollectionId);
        }}
        onRemoveFromCollection={(assetId, collectionId) => { void removeAssetFromCollection(assetId, collectionId); }}
        onAssignTag={(assetId, tagId) => { void assignAssetToTag(assetId, tagId); }}
        onAddToCollection={(assetId, collectionId) => { void addAssetToCollection(assetId, collectionId); }}
        onLoadCollectionMemberships={loadCollectionMemberships}
        trashedAssetCount={trashedAssetCount}
        trashedFolderCount={trashedFolders.length}
        onRestoreTrashedFolder={(tombstoneId, name) => {
          void restoreTrashedManagedFolder(tombstoneId, name);
        }}
        onEmptyTrash={() => {
          void emptyTrash();
        }}
      />
      {/* REQ-SHELL-007 / REQ-SHELL-011 pane resize + edge restore handles. */}
      {leftPaneVisible ? (
        <div
          aria-label={t("shell.resizeNav")}
          aria-orientation="vertical"
          className={`panel-resizer${panelResizing === "nav" ? " is-active" : ""}`}
          data-hover-tip={t("shell.resizeNav")}
          onDoubleClick={() => {
            capturePanelResizeAnchor(false);
            resetPanelWidth("nav");
          }}
          onPointerDown={(event) => {
            event.preventDefault();
            capturePanelResizeAnchor();
            beginPanelResize("nav", event.clientX);
          }}
          onMouseDown={() => capturePanelResizeAnchor()}
          role="separator"
          style={{ left: navPanelWidth - 3 }}
        />
      ) : (
        <div
          aria-label={t("shell.restoreNavEdge")}
          aria-orientation="vertical"
          className={`panel-resizer panel-resizer-edge${panelResizing === "nav" ? " is-active" : ""}`}
          data-hover-tip={t("shell.restoreNavEdge")}
          onPointerDown={(event) => {
            event.preventDefault();
            capturePanelResizeAnchor();
            beginPanelEdgeRestore("nav", event.clientX);
          }}
          onMouseDown={() => capturePanelResizeAnchor()}
          role="separator"
          style={{ left: 0 }}
        />
      )}
      {rightPaneVisible ? (
        <div
          aria-label={t("shell.resizeInspector")}
          aria-orientation="vertical"
          className={`panel-resizer${panelResizing === "inspector" ? " is-active" : ""}`}
          data-hover-tip={t("shell.resizeInspector")}
          onDoubleClick={() => {
            capturePanelResizeAnchor(false);
            resetPanelWidth("inspector");
          }}
          onPointerDown={(event) => {
            event.preventDefault();
            capturePanelResizeAnchor();
            beginPanelResize("inspector", event.clientX);
          }}
          onMouseDown={() => capturePanelResizeAnchor()}
          role="separator"
          style={{ right: inspectorPanelWidth - 3 }}
        />
      ) : (
        <div
          aria-label={t("shell.restoreInspectorEdge")}
          aria-orientation="vertical"
          className={`panel-resizer panel-resizer-edge${panelResizing === "inspector" ? " is-active" : ""}`}
          data-hover-tip={t("shell.restoreInspectorEdge")}
          onPointerDown={(event) => {
            event.preventDefault();
            capturePanelResizeAnchor();
            beginPanelEdgeRestore("inspector", event.clientX);
          }}
          onMouseDown={() => capturePanelResizeAnchor()}
          role="separator"
          style={{ right: 0 }}
        />
      )}
    </main>
    </>
  );
}

export function App() {
  return (
    <ContextMenuProvider>
      <AppInner />
    </ContextMenuProvider>
  );
}

function organizationNoun(kind: OrganizationKind, locale: AppLocale) {
  return translateForLocale(
    locale,
    kind === "collection"
      ? "dialog.rename.nounCollection"
      : "dialog.rename.nounSmartCollection",
  );
}
export function aiSearchPlanToDefinition(
  plan: AiSearchPlan,
  options: { analyzedOnly?: boolean } = {},
): SearchDefinition {
  const positiveTerms = [...new Set([...plan.keywords, ...plan.synonyms])];
  const clauses: SearchQuery["clauses"] = [];
  if (positiveTerms.length > 0)
    clauses.push({ field: null, values: positiveTerms, exclude: false });
  // LibraryService executes exclude-only clauses through a parameterized
  // NOT-IN subquery, so a model exclusion is never silently discarded.
  if (plan.exclusions.length > 0) {
    clauses.push({
      field: null,
      values: [...new Set(plan.exclusions)],
      exclude: true,
    });
  }
  const planFilters = options.analyzedOnly
    ? plan.filters.filter(
        (filter) => !(filter.field === "analysis_status" && "values" in filter),
      ).slice(0, 15)
    : plan.filters;
  const filters: FilterClause[] = options.analyzedOnly
    ? [
        ...planFilters,
        { field: "analysis_status", values: ["analyzed"], exclude: false },
      ]
    : planFilters;
  return {
    ...(clauses.length > 0 ? { search: { clauses } } : {}),
    ...(filters.length > 0 ? { filters } : {}),
    ...(plan.sort ? { sort: plan.sort } : {}),
  };
}
function formatDate(value: string, locale: AppLocale, unknownLabel: string) {
  return formatShortDate(value, locale, unknownLabel);
}
export function formatDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1_000));
  const hours = Math.floor(totalSeconds / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function parseNumericRange(
  minInput: string,
  maxInput: string,
  scale = 1,
  integer = true,
): { min?: number; max?: number } | null {
  const minValue =
    minInput.trim() === "" ? undefined : Number(minInput) * scale;
  const maxValue =
    maxInput.trim() === "" ? undefined : Number(maxInput) * scale;
  if (minValue === undefined && maxValue === undefined) return null;
  if (
    (minValue !== undefined && (!Number.isFinite(minValue) || minValue < 0)) ||
    (maxValue !== undefined && (!Number.isFinite(maxValue) || maxValue < 0)) ||
    (minValue !== undefined && maxValue !== undefined && minValue > maxValue)
  ) {
    return null;
  }
  return {
    ...(minValue !== undefined
      ? { min: integer ? Math.round(minValue) : minValue }
      : {}),
    ...(maxValue !== undefined
      ? { max: integer ? Math.round(maxValue) : maxValue }
      : {}),
  };
}
function highlightSnippet(value: string): ReactNode {
  const segments = value.split(/(<\/?b>)/i);
  let highlighted = false;
  return segments.map((segment, index) => {
    if (/^<b>$/i.test(segment)) {
      highlighted = true;
      return null;
    }
    if (/^<\/b>$/i.test(segment)) {
      highlighted = false;
      return null;
    }
    return highlighted ? (
      <mark key={index}>{segment}</mark>
    ) : (
      <span key={index}>{segment}</span>
    );
  });
}
type OrganizationOperation = "create" | "rename" | "delete" | "removeAsset";

function organizationAction(
  kind: OrganizationKind,
  operation: OrganizationOperation,
  locale: AppLocale,
) {
  const noun = organizationNoun(kind, locale);
  switch (operation) {
    case "create":
      return translateForLocale(locale, "toast.orgCreate", { noun });
    case "rename":
      return translateForLocale(locale, "toast.orgRename", { noun });
    case "delete":
      return translateForLocale(locale, "toast.orgDelete", { noun });
    case "removeAsset":
      return translateForLocale(locale, "toast.orgRemoveAsset");
  }
}

function toOrganizationMessage(
  error: unknown,
  kind: OrganizationKind,
  operation: OrganizationOperation,
  locale: AppLocale,
) {
  const noun = organizationNoun(kind, locale);
  const action = organizationAction(kind, operation, locale);
  if (error instanceof LibraryOperationError) {
    const reason = error.reason
      ? translateForLocale(locale, `error.reason.${error.reason}`)
      : undefined;
    const detail = (() => {
      switch (error.code) {
        case "INVALID_FOLDER_NAME":
          return translateForLocale(locale, "toast.nameEmpty", { noun });
        case "FOLDER_ALREADY_EXISTS":
          return translateForLocale(locale, "toast.nameConflict", { noun });
        case "FOLDER_NOT_FOUND":
          return translateForLocale(locale, "toast.targetGone", { noun });
        case "ASSET_NOT_FOUND":
          return translateForLocale(locale, "toast.assetGone");
        default: {
          if (reason) return reason;
          const codeKey = `error.code.${error.code}`;
          const codeMsg = translateForLocale(locale, codeKey);
          return codeMsg !== codeKey
            ? codeMsg
            : translateForLocale(locale, "toast.opFailedSeeLog");
        }
      }
    })();
    const message = translateForLocale(locale, "toast.opFailedReason", {
      action,
      detail,
    });
    return reason && detail !== reason ? `${message} ${reason}` : message;
  }
  const detail =
    error instanceof Error && error.message
      ? error.message
      : translateForLocale(locale, "toast.unknownError");
  return translateForLocale(locale, "toast.opFailedReason", { action, detail });
}
