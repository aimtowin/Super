# Installation and updates

Super Lib is free, and the published build targets Windows x64. This page covers three things: install once, let in-app updates keep it current, and uninstall cleanly when needed.

> Applies to 2.5.9 · Images are 2.5.6 packaged-build captures (main layout unchanged)
> **English** | [简体中文](installation.md) · [User guide](README.en.md) · [Feature map](features.en.md)

## Requirements

**Where**: check before installing.

**What to do**: a 64-bit Windows 10 or Windows 11 system. The installer is about 190.67 MB and belongs on a local disk; the library, thumbnails and preview caches need additional space, so prefer an SSD for large libraries.

**Limits**: the installer is per-machine — it defaults to `Program Files` and asks for administrator rights as soon as it starts. It shows a language choice (简体中文 / English) and an install-path page before copying files. The desktop icon is unchecked by default; tick it during setup if you want one.

## Download and install

**Where**: [Super Releases](https://github.com/aimtowin/Super/releases/latest).

**What to do**: download `SuperSetup.exe`, run it and follow the prompts. The full update ZIP, delta ZIPs and SHA-256 files on the release page are update and verification attachments — a first installation does not need each one. If files are in use, the installer asks you to close the running copy of Super first.

**Limits**: unsigned development builds may trigger Windows SmartScreen; verify the source, then choose **More info → Run anyway**. Never bypass a security prompt for a package of unknown origin. The install directory holds the program only — never your library.

## First launch

**Where**: start Super Lib from the Start menu or the desktop icon after installation.

**What to do**: the first launch opens a four-step guide: create or open a library, get to know the workspace, add assets, continue adjusting. The workspace step highlights the ribbon, the left navigation pane, the canvas, the inspector and the search field — five spots in turn. With no library open you land on the brand page; start from **Create library**.

**Limits**: the guide can be skipped at any time and reopened later from brand menu → **General** → replay the quick start guide. Skipping it changes nothing. See [Quick start](quick-start.en.md) for the full walkthrough.

![The four-step first-run guide, skippable at any time](../assets/ui/live-2.5.6/2.5.6-quickstart.png)

## Check for and install updates

**Where**: brand menu → **Check for updates**, or brand menu → **About Super Lib** → **Check for updates**.

**What to do**: after checking, the UI moves through "Checking for updates…" and "Version x.y.z is available". Nothing downloads until you confirm **Download update**; when the download finishes the dialog shows "Update ready", then **Finish update and restart** or **Later**. A separate updater window shows real progress; on success it briefly shows completion, launches Super Lib automatically and closes.

**Limits**: automatic checks never download or quit the app on their own — updates happen only after your confirmation. The update source is the server IP endpoint `https://43.142.93.106/downloads/super/latest.json`; the client still verifies over HTTPS and checks SHA-256. 2.5.9 was released on 2026-12-06.

![About Super Lib with the update entry](../assets/ui/live-2.5.6/2.5.6-about-update.png)

## Delta and full packages

**Where**: chosen automatically by the update flow.

**What to do**: 2.5.9 provides a direct delta for each version from 2.5.0 through 2.5.8, roughly 2.0–4.4 MB; upgrading from those versions downloads only the delta. Every other version falls back to the full package.

**Limits**: a delta is matched exactly to "from version → to version". Skipping versions or crossing major versions legitimately downloads the full package — that is not a failure. SHA-256 guards the download; if the check fails, download again.

## Upgrading from 2.3.21 or earlier

**Where**: the in-app update prompt, or a manual download of the installer.

**What to do**: those versions still point their auto-update source at a retired domain and cannot discover new releases. **Download the current package and install it over the existing copy once**. Overwriting does not delete libraries, assets or settings, and in-app updates work afterwards.

**Limits**: replacing the program leaves your library folders untouched; if a library folder has been moved, reopen it via **Open library** instead of expecting it to reappear.

## Overwrite install and downgrade

**Where**: run a newer `SuperSetup.exe`, or install an older package to go back.

**What to do**: overwrite installation is the supported upgrade path — the installer removes the app archive left by older versions before writing new files. Before downgrading, fully quit the app and back up the whole library folder; point the older app at a pre-upgrade copy, never at your only upgraded library.

**Limits**: 2.5.9 does not change the database schema, so upgrading needs no migration — but that is not a promise about future releases. After a cross-version downgrade, an older app may be unable to read a newer library; the pre-upgrade backup is then your only path.

## Uninstall and what is kept

**Where**: Windows **Settings → Apps → Installed apps** → uninstall Super Lib, or run the uninstaller in the install directory.

**What to do**: uninstalling removes the program, its Start-menu entry and the uninstall record only. Your library folders (assets, database, preview cache) live where you chose them, and user configuration plus logs live in `%APPDATA%\Super`; both are kept, so a reinstall can open the same library.

**Limits**: uninstalling deletes no assets. To remove everything, delete the library folders and `%APPDATA%\Super` yourself — check first that no library you want is inside, and consider keeping the session logs under `%APPDATA%\Super\logs` as evidence. See [Background jobs and diagnostic logs](background-jobs.en.md).

## Other platforms

**Where**: the attachment list on the [release page](https://github.com/aimtowin/Super/releases/latest).

**What to do**: the current published attachments provide a Windows x64 installer. Check the actual release attachments for availability on other platforms.

**Limits**: the source stays MIT-licensed, but having source code is not the same as having an installable build for a platform. Third-party AI providers bill separately.

## Related pages

- First use: [Quick start](quick-start.en.md) · interface: [Interface tour](interface.en.md)
- Won't open or update fails: [Troubleshooting](troubleshooting.en.md)
- Background jobs and log locations: [Background jobs and diagnostic logs](background-jobs.en.md)