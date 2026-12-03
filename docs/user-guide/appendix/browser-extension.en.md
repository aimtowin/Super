# Appendix: browser extension notes

A low-frequency appendix. The desktop app does not depend on a browser extension: downloading web assets to your machine and importing them is always the recommended path.

> Applies to 2.5.4 · Images are 2.5.4 packaged-build captures
> **English** | [简体中文](browser-extension.md) · [User guide](../README.en.md) · [Feature map](../features.en.md)

## The desktop app does not need the extension

**Where**: the three commands under **Home → Import assets**, drag and drop, or the system clipboard.

**What to do**: save the file to your machine in the browser first, then place it into the library with **Import files** or **Import folder**. You can also drag a local file or folder straight onto the window, or paste an image from the clipboard. See [Basics](../basics.en.md) for all entry points.

**Limits**: without the extension no local feature is missing — importing, browsing, previews, filtering, sync and AI analysis all live in the app itself. Only save web assets locally when the source site allows it and you have permission to keep the content.

## What the extension does

**Where**: brand menu → **General** (settings category) → **Browser extension** card.

**What to do**: the card explains the purpose and offers a **Go to downloads** button plus four installation steps. Once enabled in Chrome, Edge or Firefox, the extension saves images or videos from web pages into the current library: the browser downloads the media (carrying cookies and the page referer) and uploads it to the local app, which handles hotlink-protected pages better than a manual save.

**Limits**: Super Lib must be running with a library open; the extension only talks to the local loopback address and media never passes through a cloud service; it does not decide copyright or site terms for you.

![The Browser extension card in General settings: description, download entry and install steps](../../assets/ui/live-2.5.4/2.5.4-settings-general.png)

## Installing the extension

**Where**: **General → Browser extension** → **Go to downloads** (opens the latest GitHub release page).

**What to do**:

- Chrome / Edge: unzip the download into a fixed folder (the folder must contain `manifest.json` directly) → open `chrome://extensions` or `edge://extensions` → enable **Developer mode** → **Load unpacked** → pick that folder.
- Firefox: open `about:addons` → gear menu → **Install add-on from file…** → pick the downloaded `.xpi`; it stays installed after restarting Firefox.

**Limits**: the extension is not listed in browser stores and does not self-update; after a new release, download it again and click **Reload** on the extension management page. The in-app copy assumes attachments named `Super-extension-<version>.zip` and `Super-extension-firefox-<version>-signed.xpi`; whether a given release actually ships them depends on its attachment list — without the attachments installation is not possible, and desktop features are unaffected.

## Why this page sits in the appendix

**Where**: old links to `docs/user-guide/browser-extension.md`.

**What to do**: the topic moved to this page; the maintainers remove the old path so no file remains there, and readers arriving from old docs or search should use this page. The old **Main menu → File → Import files** path is now **Home → Import assets**.

**Limits**: pages up to 2.4.2 stated the extension "remains internal and has no installer". 2.5.x General settings now provides a download entry and installation steps, so that conclusion no longer applies — the extension is still an optional helper and does not change what the desktop app can do.

## After assets are saved

**Where**: the library canvas and the right inspector.

**What to do**: assets saved by the extension are treated like any imported asset — tag them, add them to collections, and include them in searches and filters.

**Limits**: the extension only delivers files; it does not organize metadata for you. Check the source site's terms and your authorization before bulk capture.

## Related pages

- Importing and conflicts: [Basics](../basics.en.md)
- Install and update: [Installation and updates](../installation.en.md)
- Settings overview: [Settings center](../settings-center.en.md)