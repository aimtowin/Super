# Cloud sync (WebDAV)

**English** | [简体中文](sync.md) · [User guide](README.en.md) · [Feature map](features.en.md)

> Applies to 2.5.6 · Images are 2.5.6 packaged-build captures

Super Lib syncs a library across machines over a WebDAV server. Server settings are global, each library binds to one server and one remote folder, and sync runs both ways: local changes upload, remote changes pull.

> This page covers configuration and entry points only; no real WebDAV service was connected during review. Sync propagates edits and deletions and is not an independent backup. Back up first, and validate both devices with a small test library.

## Configure a WebDAV server

Open the app icon in the top-left corner (brand menu) → Settings → **Sync**. The **Sync servers** section lists every configured server and probes each one automatically, showing Connecting / Connected / Failed / Untested. Saved servers can be edited; deleting requires a second click to confirm.

![Brand menu: the Sync entry among the settings categories](../assets/ui/live-2.5.6/2.5.6-brand-menu.png)

When adding or editing a server:

- **WebDAV address**: the WebDAV root of your NAS or share; it may include a subpath, for example `https://nas.local/dav/share/`. Omitting the scheme adds `http://` automatically, and HTTP does not encrypt traffic — use an explicit `https://` on public networks.
- **Credentials**: username and password; leave both empty for anonymous access. Passwords are encrypted by secure storage in the Main process and are never returned to the UI in clear text; leave the field empty while editing to keep the saved password.
- **Allow self-signed certificate**: only when you trust the server, typical for a self-hosted LAN NAS. It relaxes TLS verification; it does not encrypt HTTP.

Saving probes the connection immediately. The server must support WebDAV operations such as PROPFIND, MKCOL, GET, PUT and DELETE; the probe also checks capabilities such as MOVE. A plain HTTP download address is not a WebDAV server, and a server without upload support is reported as unable to sync.

The WebDAV guide in the library index (the sync-wizard entry in its sync area) splits first-time setup into four steps: connection details → test and save → choose a remote library → first sync and troubleshooting.

![WebDAV guide: the four-step wizard](../assets/ui/live-2.5.6/2.5.6-webdav-guide.png)

## Bind a library

Open the current library's **Library settings → Sync**. This binding answers which server and which remote folder this library uses:

- **Sync status**: not synced / syncing / last synced time.
- **Sync server**: choose a server from the global list; switching re-probes the connection.
- **Sync folder name**: the remote folder name, defaulting to the library name. The final remote location is `server address/folder name/`.
- **Auto sync**: when on, local disk changes upload automatically and remote changes are polled.
- **Poll interval (seconds)**: 5 seconds by default; use a longer interval for large libraries to avoid weighing on network and disk.
- **Save**: persists the binding. With auto sync on, saving triggers one sync immediately instead of waiting for the next poll.

After saving you can also run manual operations:

- **Preview diff**: read-only comparison showing uploads, downloads, conflicts, remote moves, local moves, remote deletes and local recycles. It writes nothing.
- **Sync now**: enabled only while the connection is Connected; progress shows files and bytes, and the run can be cancelled.
- **Cancel**: stops subsequent cancellable steps. Server writes already committed are not rolled back, so check both sides before syncing again.

## Sync behavior and what changed in 2.5.4

- A first sync to an empty remote directory uploads assets, metadata and a manifest. An existing remote directory is compared with local state first and may require downloads or conflict handling. Later syncs transfer changed content.
- If two machines edit the same file, the losing version is saved as a `name (conflict-…)` copy instead of being silently overwritten; the UI reports the conflict count.
- Explicit deletion of managed assets propagates. Linked folder paths and metadata participate in sync, but external linked source bytes are not uploaded; another device needs access to the source folder and must relink.
- Manual sync and auto sync are mutually exclusive; one library never runs two syncs at once.
- **Since 2.5.4** auto-sync polling has whole-pass and per-library mutual exclusion: the 1-second tick and a slow WebDAV probe can no longer stack multiple poll requests for the same library, so slow servers are not misread as duplicated or timed out.
- **Since 2.5.4** the foreground status line for local disk changes has a safety cap of **90 seconds** (raised from 20): large cold scans are no longer cleared as "timed out" at 20 seconds, while completed scans still collapse the notice early. Transfer syncs keep their existing no-wall-clock-timeout policy.
- **Since 2.5.5**, when the window becomes visible again after being hidden for a while the app no longer parks an orphan "waiting for a notice" status line; it runs an actual disk reconciliation and reports "Synced N items" or "Disk content is already up to date", or shows an error. It no longer disappears silently.
- The library capsule on the right side of the ribbon shows a sync dot: green means auto-sync is on, grey means off. The library index also shows server connection state.

![Library capsule menu: current library and the sync status badge](../assets/ui/live-2.5.6/2.5.6-capsule-menu.png)

## Open a remote synced library

Entry: **Library index → Sync remote library**:

1. Choose a configured server.
2. Click **List libraries on server**; the panel identifies synced libraries from their remote manifest.
3. Choose a library and open it. Remote content downloads to this machine, and you can continue syncing from Library settings.

If no server exists yet, the index links to Settings → Sync. Opening a remote library does not modify the remote content; the first pull creates a local copy.

![Library tab: the Library index and Sync remote library entries](../assets/ui/live-2.5.6/2.5.6-ribbon-library.png)

## Troubleshooting failures and conflicts

| Symptom | Check first |
| --- | --- |
| 401 / 403 | Wrong username or password; some NAS devices require a separate app password |
| 404 | Wrong WebDAV path; verify the share and trailing slash |
| Certificate error | Domain/certificate mismatch; allow self-signed certificates only for a trusted server |
| Cannot write | Share permissions and free space |
| Connection timeout | WebDAV enabled on the NAS, port allowed, firewall and proxy |
| Sync conflict | Only one device should write a library at a time; conflict copies need manual merging |
| Status stuck on syncing disk changes | Foreground status is capped at 90 seconds and collapses early on completion; check the diagnostics log for Worker records |

For deeper diagnosis use brand menu → View diagnostics log, and brand menu → Background jobs. When reporting an issue, include the Super version, OS, server type (never the password), reproduction steps and a log excerpt; do not publish private parts of the address or credentials.