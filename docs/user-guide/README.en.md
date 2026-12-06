# User Guide

The end-user guide for Super Lib, written against the **2.5.9 release state**; the main layout is unchanged from the 2.5.6 screenshots. Every page covers entry points, steps, screenshots and limits.

> Applies to 2.6.0 · Images are 2x captures of the packaged 2.5.6 build inside an isolated demo library (2.5.7–2.5.9 did not change the main layout)
> **English** | [简体中文](README.md) · [Documentation index](../README.md) · [Feature map](features.en.md) · [Interface tour](interface.en.md)

## Suggested reading order

1. First run: [Quick start](quick-start.en.md) → [Interface tour](interface.en.md) → [Basics](basics.en.md)
2. Daily work: [Search and filters](search-and-filters.en.md) → [Viewers and floating windows](viewers.en.md) → [Library index](library-index.en.md)
3. Going deeper: [Appearance](appearance.en.md) → [Settings center](settings-center.en.md) → [Sync](sync.en.md) / [AI](ai.en.md) / [Plugins](plugins.en.md)

![The workspace the guide describes: top ribbon, demo library canvas and inspector](../assets/ui/live-2.5.6/2.5.6-workspace.png)

## All chapters

### Getting started

| Chapter | Contents |
| --- | --- |
| [Quick start](quick-start.en.md) | Install, create a library, import the first assets, optional setup |
| [Installation and updates](installation.en.md) | Windows install, incremental updates, compatibility and uninstall |
| [Interface tour](interface.en.md) | Three ribbon tabs, brand menu, library capsule, window controls, Esc and hover hints |
| [Settings center](settings-center.en.md) | A quick reference for the eight settings categories |

### Interface and operations

| Chapter | Contents |
| --- | --- |
| [Library index](library-index.en.md) | The 1:1 panel, directory expansion, double-click to open, six context actions, safe delete |
| [Basics](basics.en.md) | Libraries, import and conflicts, folders/tags/collections, browsing and selection, file actions, trash |
| [Search and filters](search-and-filters.en.md) | Query syntax, filter dimensions, include/exclude, condition summary, sorting |
| [Viewers and floating windows](viewers.en.md) | Seven viewer types, thumbnail strip, fullscreen, always-on-top window |
| [Keyboard shortcuts and hover hints](keyboard-shortcuts.en.md) | Shortcut table, hover hints and Esc priority |
| [Background jobs and diagnostics](background-jobs.en.md) | Derivative queues, diagnostic logs, slow-request investigation |

### Features

| Chapter | Contents |
| --- | --- |
| [AI analysis and search](ai.en.md) | Provider setup, manual/automatic analysis, natural-language search, smart collections |
| [WebDAV sync](sync.en.md) | Server setup, library binding, auto-sync, remote libraries, failure diagnosis |
| [Plugins](plugins.en.md) | Three install channels (local / GitHub / server), trust, enable, update and rollback |
| [Automation scripts and MCP](automation.en.md) | Script console, local MCP connections, permissions and execution plans |
| [Appearance and themes](appearance.en.md) | 13 presets, global contrast, seed colors, text size and backgrounds |
| [Appendix: browser extension notes](appendix/browser-extension.en.md) | Rare scenarios; the desktop app does not depend on a browser extension |

## Four things to know while reading

1. **Settings start at the brand menu.** There is no in-window main menu; the eight categories (General, Assets, Appearance, Browse, AI, MCP, Sync, Plugins) all open from the app icon in the top-left corner.
2. **The UI now says "plugin".** Since 2.5.4 the word "extension" no longer appears; older pages and screenshots that say "extension" mean the same feature.
3. **External services are not verified here.** Screenshots show configuration entry points only for AI providers, WebDAV servers, MCP clients and third-party plugins.
4. **There is a single version pointer.** The current version is maintained in the [documentation index](../README.md); individual pages do not declare it.

## When something goes wrong

- For app version, reproduction steps and log locations see [Troubleshooting](troubleshooting.en.md).
- See the [2.6.0 release notes](../releases/v2.6.0.md) for version changes.
- When reporting an issue, include the version, steps, expected and actual results; never attach API keys or private assets.