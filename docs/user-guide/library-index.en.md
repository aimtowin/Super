**English** | [简体中文](library-index.md)

# Library index

> Applies to 2.5.4 · Screenshots from the 2.5.4 packaged build

The library index is a 1:1 overlay covering the workspace: the left column manages libraries this machine has seen, the right column offers create, open, import and sync entries. It replaces the old “Main menu → Library” path.

## Open and close the index

**Where to start**

- Ribbon → “Library” tab → “Library index”.
- The 1:1 library capsule on the right of the Ribbon's second tier → menu → “Library index”.
- With no library open, the brand empty page → capsule button “Library index”.

**What to do**

- After any of these entries the overlay covers the workspace, with the brand empty page behind it.
- The close button at the top right, `Esc`, or opening a library from the index all dismiss it.

**Limits**

- Since 2.5.4, opening the index **closes the current library first**, so the backdrop is the no-library state. This is intentional: closing the index returns to the brand empty page and does not reopen the previous library.
- `Esc` follows one priority order: exit fullscreen, then close an overlay or menu, then close the library index. With a dialog open, the key is left alone.
- A WebDAV probe still in flight when the index closes is invalidated and will not write back afterwards.

## Left column: My libraries

**Where to start**

- The “My libraries” column on the left; the library count sits next to the heading.

**What to do**

- Single-click a row to expand its folders. Since 2.5.4 the first expansion shows the root and level-one folders only; deeper levels appear when you click a level-one folder's arrow.
- Double-click a row to open that library.
- The status mark at the left of a row reports accessible storage, an inaccessible path, or not checked yet; the open library carries a “Current” marker.
- Drag rows to reorder the list, or focus a row and press `Alt+Up` / `Alt+Down`.

**Limits**

- Folder data comes from a read-only Worker preview: no migration, no folder watcher. A read failure shows the error plus “Retry reading folders”.
- Collapsed state is kept per library, and parents at depth ≥ 1 start collapsed so the whole tree is never laid out at once.
- An inaccessible path only means the directory cannot be found right now; remove it from the list and reopen later. No disk file is deleted.

![The index panel and the "My libraries" column (empty state before any library is registered)](../assets/ui/live-2.5.4/2.5.4-index-empty.png)

## The six context-menu items and safe deletion

**Where to start**

- Right-click any library row in the left column.

**What to do**

From top to bottom:

1. Copy repository ID
2. Rename repository…
3. Move repository… (enters reorder mode; drag or `Alt+Up` / `Alt+Down`, `Esc` to leave)
4. Show repository folder in file manager
5. Remove from repository list
6. Delete library from disk…

**Limits**

- “Rename repository…” changes only the label shown in the index, never the folder name on disk.
- The open library is protected and cannot be removed from the list; close it first.
- “Delete library from disk…” is permanently styled as dangerous in 2.5.4: the first click expands an irreversible warning plus “Click again to confirm deletion”, and after that the native OS danger confirmation still runs before backup, media drain and deletion.
- “Copy repository ID” is unavailable until the record has a library ID, which is recorded the next time the library opens.

## Right column: create, open, import and sync

**Where to start**

- Four primary buttons on the right: Create library, Open library, Import library, Sync remote repository.

**What to do**

- Create library: enter a name → choose the storage location → create and open.
- Open library: open a Super library, open an external library (Eagle / Billfish), or pull from a configured sync server.
- Import library: import from a library folder or ZIP and merge.
- Sync remote repository: open the sync wizard and pick a remote library on a WebDAV server.

**Limits**

- A line under the buttons reports the WebDAV probe state: not probed yet, connecting, no server configured, connected, or cannot connect. The index probes once per open, with no polling afterwards.
- Only one device should write a given library at a time; concurrent writes produce conflict copies.

![The four-step WebDAV setup guide](../assets/ui/live-2.5.4/2.5.4-webdav-guide.png)

## WebDAV setup guide

**Where to start**

- “WebDAV setup guide” in the right column of the index.

**What to do**

1. Connection details: enter the WebDAV root URL, account and password; self-signed certificates must be allowed explicitly.
2. Test and save: testing reads the remote directory listing; save the server once it succeeds.
3. Choose a remote library: pick a library on the connected server; the first pull copies it locally.
4. First sync and troubleshooting: validate with a small batch before syncing large libraries.

**Limits**

- Configuration stays on this machine and is never uploaded elsewhere.
- Common failures: 401 / 403 means wrong account or app password; 404 means wrong path or a missing trailing slash; certificate errors need a matching host and certificate; write failures need share permissions and free space; timeouts need the NAS WebDAV switch, port and firewall checked.

## Footer and language

**Where to start**

- The index footer: version on the left, interface-language select on the right.

**What to do**

- Language offers 简体中文, English and System; the change applies immediately and is stored as a local preference.

**Limits**

- The footer shows the version number only; it is not a “current version” statement. The authoritative version comes from the package metadata and release notes.

## After closing, and the remove-library confirmation

**Where to start**

- Closing the index returns to the brand empty page, whose “Library index” capsule reopens it.
- Ribbon → “Library” tab → “Remove library”; or removing a recent library from the library capsule menu.

**What to do**

- “Remove library” first opens a confirmation dialog explaining that the library will be closed and dropped from the recents list, that no files on disk are deleted, and that it can be reopened later with “Open library”. Cancelling keeps the library open.

**Limits**

- Removing only clears the recent-list entry and the current session; library files on disk are untouched.
- This differs from “Delete library from disk…” in the context menu, which really deletes files and needs both the in-menu second click and the native OS confirmation.

![The brand empty page shown after closing the index](../assets/ui/live-2.5.4/2.5.4-brand-empty.png)

## Related pages

- [Basics](basics.en.md)——creating, opening and importing libraries
- [Sync and external libraries](sync.en.md)——WebDAV servers, library binding and automatic sync
- [Viewers](viewers.en.md)——preview, fullscreen and window stacking