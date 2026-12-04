**English** | [简体中文](basics.md)

# Basics

> Applies to 2.5.6 · Screenshots from the 2.5.6 packaged build

This page covers a library from creation to day-to-day use: create and open, import, organize, browse and file operations. Viewers live in [Viewers](viewers.en.md), the index overlay in [Library index](library-index.en.md).

## Create, open and import a library

**Where to start**

- With no library open: the brand empty page → capsule button “Library index”.
- Ribbon → “Library” tab → “Create library”, “Open library”, “Import library”.
- The 1:1 library capsule on the right of the Ribbon's second tier → menu → “Library index”.

**What to do**

- Create: “Create library” → enter a display name and confirm → pick the storage location in the system folder picker → the library is created and opens when done.
- Open: “Open library” → “Open Super library”; expand “Open external library” to convert an Eagle or Billfish source into a new Super library at a chosen location.
- Import: “Import library” → choose a folder or ZIP; contents merge into the current library, or become a new library when none is open.

**Limits**

- The display name only affects what Super shows; it never renames the folder on disk. A library folder holds managed assets, the database and the `.super/` working directory.
- Opening an external library only converts a copy; the source stays untouched. The first conversion of a large library can take minutes.
- Opening the library index intentionally closes the current library. The remove confirmation is described in [Library index](library-index.en.md).

## Import assets

**Where to start**

- Ribbon “Home” → import group: “Import files” (primary), “Import folder”, “Import linked folder”.
- Drag files, several files or a whole folder onto the canvas; the canvas shows “Release to import”.
- Clipboard: `Ctrl+V` pastes images or files from the system clipboard.

**What to do**

1. Pick an import method, then choose the source files or folder; folders are scanned recursively.
2. Assets are imported into the library's Assets folder (or the current folder); they are not added to the current collection automatically.
3. Cards appear immediately; thumbnails and technical metadata are generated in the background.

![The import commands on the Ribbon Home tab](../assets/ui/live-2.5.6/2.5.6-import-menu.png)

**Limits**

- Importing copies files into the library and assigns a stable asset ID; source files stay where they are.
- Formats without built-in previews (ZIP, EXE) show an extension thumbnail; that does not mean the file is corrupt. ZIP can be opened to browse members read-only.
- When “Detect image sequences on import” is on in Settings → Assets, a group of consecutively numbered images with identical dimensions opens the sequence dialog with an FPS field; with the option off they import as separate images.
- Automatic AI analysis runs only when AI is configured and the matching switch is on; browsing never waits for background jobs.
- Download web media to this machine first (only where you have the right to keep it), then import the local file.

## Name and content conflicts

**Where to start**

- A dialog appears automatically during import when a name collides or the library already holds the same content.

**What to do**

- “Name conflict” and “Content duplicate” are handled separately. Options: skip, import anyway, auto-rename, replace, cancel this import.
- Tick “Remember my choice, don't ask again” to apply the same decision to later conflicts of that kind.

**Limits**

- A remembered choice is not permanent: review it under Settings → Assets → Confirmations and use “Clear this”.
- Replace and auto-rename apply only to the conflicting items in this import.

![The name-conflict dialog shown during import](../assets/ui/live-2.5.6/2.5.6-import-conflicts.png)

## Linked folders and converting to managed

**Where to start**

- Ribbon “Home” → “Import linked folder”; linked folders in the sidebar tree.
- Right-click a linked folder for “Link rules…” and related commands.

**What to do**

- A linked folder references a directory outside the library in place; assets are not copied. Rescanning picks up files added or removed in the source.
- To bring the content into the library, convert the linked folder to managed: filtered content is copied and asset records are kept; the external source directory is never deleted or moved.
- If the source directory is moved or renamed, the folder shows “Linked folder offline, click to relink”; point it at the new path. Individual missing assets can be fixed with batch relink.

**Limits**

- Link rules run top to bottom and the last match wins; only constrained path, filename, extension and folder rules are supported.
- Removing a linked asset releases the library reference; it does not delete the external file. Only an explicit delete on the linked source touches the original directory.
- Adding a linked folder's assets to a collection is a one-time membership snapshot; later source changes do not sync.

![Context menu for a folder or linked folder](../assets/ui/live-2.5.6/2.5.6-folder-actions.png)

## Folders, tags and collections

**Where to start**

- Folders: Ribbon “Home” → folder group: “New folder”, “Batch create”, “Show ignored items”, “Filter tree”; sorting is a 1:1 icon capsule.
- Tags: Ribbon “Home” → view navigation → “Tag management”.
- Collections and smart collections: the “Collections” and “Smart collections” blocks in the left navigation.

**What to do**

- New folders are created inside the current folder by default; click the left tree's section title to move the creation parent back to the root without changing what you are viewing. Since 2.5.6 that section title shows the current library name (falling back to "Folders" when no library is open), ellipsized on one line, with the same click behaviour.
- Batch create: one folder name per line, up to 32 at a time; failed names stay in the box for correction and already-created folders are kept.
- Folders and collections support drag to move, `F2` to rename and `Delete` to move to the trash (with a confirmation when they contain items). Collections support sub-collections and sibling drag-reordering.
- Tag management supports search, rename, delete, batch actions and merging; deleting a tag only removes it from assets.
- Collections are many-to-many, so one asset can belong to several; right-click edits details, cover and icon.
- Smart collections store a query, filters and sorting, and are evaluated live against the current library when opened.

**Limits**

- Removing items from a collection view removes membership only; deleting a collection never deletes its assets.
- Custom icons and covers are stored in the local database; they do not rename anything, change membership, or sync with WebDAV libraries.
- Sidebar filtering keeps the ancestors of matches; natural sort only changes display order.

![Collections and smart collections in the sidebar and canvas](../assets/ui/live-2.5.6/2.5.6-collection.png)

## Browse, select and the inspector

**Where to start**

- Right end of the canvas tool row: refresh disk changes, grid view, masonry view, thumbnail-size slider, and toggles for name / size / modified date / resolution.
- The filter row above the canvas: see [Search and filters](search-and-filters.en.md).
- The inspector on the right.

**What to do**

- Click to select, double-click to open the viewer; drag on empty canvas space to marquee-select.
- On Windows, `Ctrl`+click toggles and `Shift`+click adds; on macOS `⌘`+click toggles and `Ctrl`+click stays reserved for the context menu.
- Ribbon “Edit & select” offers select all, invert, clear selection, copy, paste, undo and redo; a grayed-out button is unavailable in the current scope.
- The inspector shows file information, tags, rating, favorite, description, source link, author, technical metadata, color space and AI content.

**Limits**

- Assets load progressively with paging, so sidebar counts and exact totals can update later; the indeterminate “reading” bar means waiting, not a completion percentage.
- An empty result with filters active only reflects that filtered scope; a read failure shows an error state, never an empty folder.
- Up to 6 workspaces keep their own navigation, filters, selection, preview and scroll. Closing the last workspace opens the empty-workspace welcome page with a “New workspace” button.

![Workspace overview: Ribbon, left navigation, canvas and inspector](../assets/ui/live-2.5.6/2.5.6-workspace.png)

## File operations, trash and undo

**Where to start**

- Right-click menu on assets and folders; Ribbon “Edit & select”; keyboard shortcuts.
- Trash: Ribbon “Home” → view navigation → “Trash”; you can also drop selected assets onto that button.

**What to do**

- Rename with `F2`; move several assets to a folder at once; copying selected assets puts the files on the system clipboard, and `Ctrl+V` imports them into the current scope.
- “Show in file manager”, “Open with default app” and “Copy file path” are in the context menu.
- `Delete` moves to the trash; `Shift+Delete` deletes from disk after a confirmation.
- In the trash, restore (original or chosen location) or delete permanently.
- Undo `Ctrl+Z` and redo `Ctrl+Shift+Z` only cover undoable file operations; inside a text field the native text undo applies.

**Limits**

- Linked assets do not take part in “Delete from disk”; only managed assets support it.
- Deleting a folder that has contents asks first; restoring into a name clash requires keeping both, replacing or skipping.
- Moving never changes an asset ID, tags, collections, manual metadata, AI content or source link, and can be undone once.
- While a metadata field is focused, the undo shortcut belongs to text editing, not file operations.

![File information and metadata in the inspector](../assets/ui/live-2.5.6/2.5.6-inspector.png)

## Related pages

- [Search and filters](search-and-filters.en.md)——search syntax, filter dimensions and sorting
- [Viewers](viewers.en.md)——image, video, audio, 3D, PDF, text and floating preview
- [Library index](library-index.en.md)——multiple libraries, context menu and the WebDAV guide
- [Sync and external libraries](sync.en.md)——WebDAV servers, library binding and automatic sync