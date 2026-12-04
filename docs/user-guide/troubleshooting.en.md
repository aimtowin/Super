# Troubleshooting

Don't reinstall or delete a library right away: Super Lib writes the failure reason to the diagnostic log, and the background-jobs window shows which queue is stuck. This page is organized as "where to look first → common problems → what to include in a report".

> Applies to 2.5.6 · Images are 2.5.6 packaged-build captures
> **English** | [简体中文](troubleshooting.md) · [User guide](README.en.md) · [Feature map](features.en.md)

## Start with these three places

**Where**: brand menu (the app icon at the top left) → **View diagnostic logs**, **Background jobs**, **About Super Lib**.

**What to do**: the diagnostic window lists recent failures from the app, background jobs and AI analysis; the background-jobs window shows the live state of scanning, thumbnails, media derivation, AI and plugin queues; **About Super Lib** confirms the running version.

**Limits**: the diagnostic view only summarizes recent failures — full detail lives in the session log file. Closing the background-jobs window does not stop the jobs; it is an observation window.

![Diagnostic log window: recent failures, filters and technical details](../assets/ui/live-2.5.6/2.5.6-diagnostics.png)

## The app or a library will not open

**Where**: the error shown at startup, or the message when opening a library.

**What to do**: read the cause first, then act:

| Message | Meaning | What to do |
| --- | --- | --- |
| Library was created by a newer Super | The app is older than the library | Install the latest version; do not keep writing with the old app |
| Cannot write to this library | Directory is read-only, locked or permission-denied | Clear read-only, close the other program, or move to a writable location |
| Cannot read the database | Integrity check or migration record failed | Reopen so Super can try a backup, and copy the whole library folder first |
| SQLite engine unavailable | Incomplete app installation, not a damaged library | Reinstall Super; do not restore backups or delete the library |
| Library folder not found | Folder moved, renamed, or disk disconnected | Reconnect the disk, then pick the folder again from **Open library** |
| Library is in use by another Super window | Concurrent access to the same library | Retry after a few seconds; never open one library on two computers |

**Limits**: read-only and migration failures are usually not data loss. A failed migration rolls back and leaves the original files untouched; a library that fails repeatedly opens read-only so you can still export. Do not delete `.super/` or the library database while troubleshooting.

## Import fails

**Where**: the three commands under **Home → Import assets**, or dropping files onto the window.

**What to do**: identify the class of message:

- Drop rejected: drop either one local folder or one or more local files — never a mix.
- Name conflict: use the import-conflict dialog to replace, skip or keep both; nothing is overwritten silently.
- Permissions and disk: confirm the source is readable and the target has space; network shares and read-only locations are refused.
- Linked folders: importing a linked folder only records a reference, so the source must stay reachable.

**Limits**: after a failed import you do not need to re-select items that already succeeded; an interrupted batch is marked in the UI. Thumbnails, proxies and AI temporary artifacts are rebuilt in the background — a successful import does not mean thumbnails exist yet.

## Thumbnails and previews are not generated

**Where**: brand menu → **Background jobs**, or **Window & modules** tab → **System monitoring** → **Background jobs**.

**What to do**: look for queued or failed items under **Library jobs** and use **Retry failed items**. Video and audio first build proxies or waveforms; EXR/TGA and similar formats depend on the image decoders bundled with the installation.

**Limits**: ZIP, EXE and similar formats intentionally show an extension card as their default thumbnail — that is not a fault. When the source is corrupt, the codec is unsupported, or the installation lacks a media component, retrying will not help; the message says so explicitly ("no usable media component", "this build does not support the format").

![Background-jobs window: queues grouped with counters](../assets/ui/live-2.5.6/2.5.6-background-jobs.png)

## Video or audio playback fails

**Where**: the playback area in the viewer.

**What to do**: a failed video reports an error code and notes that the proxy may be damaged — retry that asset's media job in background jobs to regenerate it. For audio, confirm the waveform finished, then check whether the source opens in a system player.

**Limits**: encrypted, incompletely segmented or obscure-codec sources may never play. When the 3D viewer reports an interrupted render, it is usually the GPU driver or memory pressure; close other GPU-heavy programs and reopen the viewer.

## Sync is failing

**Where**: brand menu → **Sync** (settings category), or the sync dot on the library capsule.

**What to do**: start with **Test connection** to confirm address, account and network. Auto sync polls only after local disk changes; the foreground status "Checking disk changes…" displays for at most 90 seconds. Since 2.5.4 the same library never starts overlapping remote probes within one round, and large cold scans are no longer misread as timeouts.

**Limits**: the reason appears in the status and the log: a non-http(s) address, failed authentication, or a password that could not be saved because system secure storage is unavailable all need different fixes. Transfer sync has no wall-clock timeout, so when it stalls, read the log before deciding to interrupt.

## AI requests fail

**Where**: brand menu → **AI** (settings category).

**What to do**: split retryable from configuration problems:

- Network, rate limit, timeout: Super backs off and retries; these usually recover.
- Authentication, permission, quota: update the API key, choose a model you may access, or top up the provider account.
- Not configured: save the API key, pick a model and accept the data-sending notice before analyzing.
- Resource not ready: analysis is not sent until the thumbnail or video contact sheet exists; wait for background jobs, then analyze.

**Limits**: audio, text and formats outside the image/video/model registry do not support AI analysis. To re-run an asset that already has AI content use **AI analysis**, not **Analyze unanalyzed assets**. Enabling analysis sends images or video contact sheets to the third-party provider you chose and may cost money.

## A plugin will not work

**Where**: brand menu → **Plugins**, or **Plugin manager**.

**What to do**: follow the status text:

- "Waiting to be trusted on this device" / "Not trusted on this device": library plugins travel with the library, but every device must trust them separately before they run.
- "Disabled by safe mode": turn off safe mode, or allow that plugin individually.
- "Disabled after repeated crashes": inspect the plugin or its settings, then re-enable it manually.
- When both a user-wide and a library version exist, choose the version this device should use first.
- A new version that requests more permissions, changes its runtime mode or changes source needs one more confirmation.

**Limits**: trust is broad — a plugin in non-restricted mode gets full system capability on this machine, and host CSS can restyle Super outside the plugin iframe. Trust only sources you have verified. "Extension" is old wording; since 2.5.4 the UI says "plugin" everywhere.

## Shortcuts or hover hints do nothing

**Where**: main window or viewer.

**What to do**: check focus first — dialogs, context menus, text fields and the library index consume keys first; close those surfaces and click an asset or the canvas before retrying. Right after a context menu closes, F2 may need one click on an asset to restore focus.

**Limits**: shortcuts are no longer printed on buttons; full labels live in the lower-right hover hint, see [Keyboard shortcuts and hover hints](keyboard-shortcuts.en.md). Plugin shortcuts that collide with reserved built-in chords are ignored; trust the in-app hint.

## Stuck on "Switching layout…" or the thumbnail strip scrolls by itself

**Where**: while resizing the window, switching layouts or flipping quickly through the viewer.

**What to do**: 2.5.4 fixed both: the layout overlay now has an independent expiry timer plus a quiet-period suppression, so it no longer stays on screen; the viewer thumbnail strip scrolls only its own track instead of dragging the page or centring the active item.

**Limits**: if the latest build still reproduces it reliably, note the operation order and window state and attach logs from that moment. These issues are diagnosed from descriptions and logs; clearing caches or reinstalling rarely helps.

## Slow loading after restoring from the tray

**Where**: restoring the window from the tray, switching folders, or opening a large directory for the first time.

**What to do**: check background jobs for queued scans and media work, then read slow requests and timeouts in the diagnostic log. After switching folders the canvas loads first; the left navigation and the right inspector read independently, so they do not have to finish together.

**Limits**: the loading view uses an indeterminate bar, not a measured percentage. Indexing completion does not mean thumbnail or palette extraction has finished. A pending first-page or child-folder query shows a loading state, a failed read shows an error, and the import prompt belongs only to a successfully confirmed empty scope — an empty state does not mean files are gone. If a restart is needed to recover, save the session log first, then report library size, whether linked folders are involved, disk accessibility and reproduction steps; never delete the library database to troubleshoot a delay.

## What to include in an issue

**Where**: [project issues](https://github.com/aimtowin/Super/issues).

**What to do**: use this template — far more useful than "it won't open":

```text
App version:
OS version:
Time of the problem:
Library location type: local / linked folder / network disk
Steps to reproduce:
Expected result:
Actual result and error:
Screenshots and relevant session logs:
```

**Limits**: never attach API keys, full tokens, private assets or unsanitized personal paths. Logs default to `%APPDATA%\Super\logs`, one `super-<timestamp>.log` per launch; a custom user-data directory changes that, so confirm the real location with **Show log file** in the diagnostic window.

## Related pages

- Queue and log details: [Background jobs and diagnostic logs](background-jobs.en.md)
- Install and update failures: [Installation and updates](installation.en.md)
- Sync setup: [WebDAV sync](sync.en.md) · AI setup: [AI analysis and search](ai.en.md) · Plugins: [Plugins](plugins.en.md)
- What changed in 2.5.4 and 2.5.5: [2.5.4 difference list](../releases/v2.5.4.md) · [2.5.5 difference list](../releases/v2.5.5.md)