export const LIBRARY_REQUEST_CHANNEL = 'super:library:request' as const;
/** Renderer → Main: start an OS file drag during dragstart. */
export const ASSET_NATIVE_DRAG_CHANNEL = 'super:asset:native-drag' as const;
export const LIBRARY_LIFECYCLE_CHANNEL = 'super:library:lifecycle' as const;
export const ASSET_CHANGE_CHANNEL = 'super:asset:changed' as const;
export const LIBRARY_CHANGED_CHANNEL = 'super:library:changed' as const;
export const THUMBNAIL_CHANNEL = 'super:thumbnail' as const;
export const PROGRESS_CHANNEL = 'super:progress' as const;
export const AI_PROGRESS_CHANNEL = 'super:ai:progress' as const;
export const AI_COMPLETED_CHANNEL = 'super:ai:completed' as const;
export const AI_CLEARED_CHANNEL = 'super:ai:cleared' as const;

export const EXTENSION_SAVE_COMPLETED_CHANNEL =
  'super:extension:save-completed' as const;
export const ACTIVE_CONTEXT_CHANNEL = 'super:active-context' as const;
/** Renderer → Main: effective UI locale for native dialogs (Super-bwb). */
export const APP_LOCALE_CHANNEL = 'super:app-locale' as const;
export const OPEN_EXTERNAL_URL_CHANNEL = 'super:shell:open-external-url' as const;
/** Renderer → Main: inspect the latest public GitHub Release for Super. */
export const APP_UPDATE_CHECK_CHANNEL = 'super:app-update:check' as const;
/** Renderer → Main: download and stage a verified update after user approval. */
export const APP_UPDATE_INSTALL_CHANNEL = 'super:app-update:install' as const;
/** Renderer → Main: install an already downloaded and verified update. */
export const APP_UPDATE_RESTART_CHANNEL = 'super:app-update:restart' as const;
/** Renderer → Main: cancel an in-flight update download. */
export const APP_UPDATE_CANCEL_CHANNEL = 'super:app-update:cancel' as const;
/** Main → Renderer: update download/install progress for the About dialog. */
export const APP_UPDATE_PROGRESS_CHANNEL = 'super:app-update:progress' as const;
/** Main → Renderer: a verified automatic update is ready for user approval. */
export const APP_UPDATE_READY_CHANNEL = 'super:app-update:ready' as const;
/** Renderer → Main: consume the one-time notice created by a successful deferred update. */
export const APP_UPDATE_COMPLETED_CHANNEL = 'super:app-update:completed' as const;
/** Main → Renderer: a new update is available but has not been downloaded. */
export const APP_UPDATE_AVAILABLE_CHANNEL = 'super:app-update:available' as const;
/** Main → Renderer: script/MCP/plugin user-visible toast or blocking dialog. */
export const SHELL_NOTIFY_CHANNEL = 'super:shell:notify' as const;
/**
 * Main → Renderer: an automation (MCP) command finished executing with a
 * structured result (Super-fmbr); the renderer shows the same toast as the
 * equivalent manual operation. Read-only and failed commands are not emitted.
 */
export const COMMAND_COMPLETED_CHANNEL = 'super:command:completed' as const;
export const REVEAL_APP_LOG_CHANNEL = 'super:shell:reveal-app-log' as const;
/** Renderer → Main: 在系统文件管理器中定位一个已存在资源库目录（不把路径回传给 Renderer）。 */
export const REVEAL_LIBRARY_PATH_CHANNEL = 'super:shell:reveal-library-path' as const;
export const READ_APP_LOG_CHANNEL = 'super:shell:read-app-log' as const;
export const SHOW_EDIT_CONTEXT_MENU_CHANNEL =
  'super:shell:show-edit-context-menu' as const;
export const SHELL_SWIPE_CHANNEL = 'super:shell:swipe' as const;
export const WINDOW_CONTROL_CHANNEL = 'super:shell:window-control' as const;
/** Renderer ↔ Main: main-window placement restore preference. */
export const WINDOW_STATE_REQUEST_CHANNEL =
  'super:shell:window-state-request' as const;
/** Main → Renderer: trigger invert selection (macOS Edit menu, Super-te8p). */
export const INVERT_SELECTION_CHANNEL = 'super:shell:invert-selection' as const;
/** Main → Renderer: Edit Copy (⌘C) — file copy when assets selected (Super-166q). */
export const COPY_SELECTION_CHANNEL = 'super:shell:copy-selection' as const;
/** Main → Renderer: dispatch a native menu command through the app menu model. */
export const APPLICATION_MENU_COMMAND_CHANNEL =
  'super:shell:application-menu-command' as const;
/** Renderer → Main: sync a native menu item's enabled state (Super-q0b1). */
export const APPLICATION_MENU_ITEM_STATE_CHANNEL =
  'super:shell:application-menu-item-state' as const;
/** Renderer → Main: fall back to Chromium text copy when no asset file copy. */
export const NATIVE_EDIT_COPY_CHANNEL = 'super:shell:native-edit-copy' as const;
export const WINDOW_MAXIMIZED_CHANNEL =
  'super:shell:window-maximized' as const;
/** Main → Renderer: the user has begun a native BrowserWindow move. */
export const WINDOW_MOVE_STARTED_CHANNEL =
  'super:shell:window-move-started' as const;
/** Main → Renderer: BrowserWindow focus state (macOS traffic lights / shell chrome). */
export const WINDOW_FOCUS_CHANNEL = 'super:shell:window-focus' as const;
/** Renderer → Main: enable Main before-input capture for video letter keys. */
export const VIEWER_VIDEO_SHORTCUTS_ACTIVE_CHANNEL =
  'super:viewer:video-shortcuts-active' as const;
/** Main → Renderer: video letter shortcut (D/F/X/C) after before-input. */
export const VIEWER_VIDEO_SHORTCUT_CHANNEL =
  'super:viewer:video-shortcut' as const;
/** Main → Renderer: Windows F2 / Delete / Shift+Delete (Super-g8u9). */
export const BROWSE_SHORTCUT_CHANNEL =
  'super:shell:browse-shortcut' as const;
/** Renderer → Main: disable hidden F2/Delete accelerators in text fields. */
export const BROWSE_SHORTCUT_MENU_ENABLED_CHANNEL =
  'super:shell:browse-shortcut-menu-enabled' as const;

/** Renderer Desktop Console → Main-owned Automation Execution/Gateway bridge. */
export const AUTOMATION_SCRIPT_OPEN_CHANNEL = 'super:automation:script-open' as const;
export const AUTOMATION_SCRIPT_SAVE_CHANNEL = 'super:automation:script-save' as const;
export const AUTOMATION_SCRIPT_START_CHANNEL = 'super:automation:script-start' as const;
/** Renderer Desktop Console → Main: run an already Main-authorized execution. */
export const AUTOMATION_SCRIPT_EXECUTE_CHANNEL = 'super:automation:script-execute' as const;
export const AUTOMATION_SCRIPT_COMMAND_CHANNEL = 'super:automation:script-command' as const;
export const AUTOMATION_SCRIPT_COMPLETE_CHANNEL = 'super:automation:script-complete' as const;
export const AUTOMATION_SCRIPT_CANCEL_CHANNEL = 'super:automation:script-cancel' as const;
export const AUTOMATION_SCRIPT_HISTORY_CHANNEL = 'super:automation:script-history' as const;
export const AUTOMATION_SCRIPT_UNDO_CHANNEL = 'super:automation:script-undo' as const;
export const AUTOMATION_SCRIPT_RECENT_LIST_CHANNEL = 'super:automation:script-recent-list' as const;
export const AUTOMATION_SCRIPT_RECENT_OPEN_CHANNEL = 'super:automation:script-recent-open' as const;
/** Renderer ↔ Main: device-level embedded MCP service settings. */
export const MCP_SETTINGS_REQUEST_CHANNEL = 'super:mcp:settings-request' as const;
export const MCP_SETTINGS_EVENT_CHANNEL = 'super:mcp:settings-event' as const;
/** Critical confirmation child window: the preload exposes only these two calls. */
export const CRITICAL_CONFIRMATION_GET_CHANNEL = 'super:critical-confirmation:get' as const;
export const CRITICAL_CONFIRMATION_DECIDE_CHANNEL = 'super:critical-confirmation:decide' as const;
/** Renderer plugin manager → Main. File paths remain Main-owned. */
export const PLUGIN_MANAGER_CHANNEL = 'super:plugin-manager:request' as const;
/** Main → Renderer: progress and terminal state for a GitHub plugin install. */
export const PLUGIN_INSTALL_PROGRESS_CHANNEL = 'super:plugin:install-progress' as const;
/** Main → Renderer: plugin contributions changed after install/enable/refresh. */
export const PLUGIN_CONTRIBUTIONS_CHANGED_CHANNEL =
  'super:plugin:contributions-changed' as const;
/** Main → Renderer: active plugin input capture sessions for fan-in gating. */
export const PLUGIN_INPUT_CAPTURE_SESSIONS_CHANNEL =
  'super:plugin:input-capture-sessions' as const;
/** Renderer → Main: DOM input capture fan-in event. */
export const PLUGIN_INPUT_CAPTURE_EVENT_CHANNEL =
  'super:plugin:input-capture-event' as const;
/** Renderer → Main: system modal pause seam (dialogs outrank plugins). */
export const PLUGIN_INPUT_CAPTURE_SYSTEM_MODAL_CHANNEL =
  'super:plugin:input-capture-system-modal' as const;

/**
 * Offscreen model-thumbnail renderer channels (slice E, Super-hnmg).
 * Main → offscreen window: a render job (payload = model-thumbnail.render-request).
 * Offscreen window → Main: the rendered frame (payload = model-thumbnail.render-response).
 */
export const OFFSCREEN_THUMBNAIL_RENDER_CHANNEL =
  'super:offscreen-thumbnail:render' as const;
export const OFFSCREEN_THUMBNAIL_FRAME_CHANNEL =
  'super:offscreen-thumbnail:frame' as const;

/** Dedicated, capability-minimal image floating-preview child window. */
export const FLOATING_PREVIEW_GET_STATE_CHANNEL =
  'super:floating-preview:get-state' as const;
export const FLOATING_PREVIEW_CLOSE_CHANNEL =
  'super:floating-preview:close' as const;

export const WORKER_READY_MESSAGE_TYPE = 'worker.ready' as const;
export const WORKER_SHUTDOWN_MESSAGE_TYPE = 'worker.shutdown' as const;
export const WORKER_SHUTDOWN_ACK_MESSAGE_TYPE = 'worker.shutdown.ack' as const;
/** Main tells the long-lived Worker whether the application is in tray standby. */
export const WORKER_BACKGROUND_MODE_MESSAGE_TYPE = 'worker.background-mode' as const;
