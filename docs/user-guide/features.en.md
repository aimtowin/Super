# Feature map

Every Super Lib feature area on one page. Each row is one sentence; details, screenshots and limits live in the linked chapter.

> Applies to 2.5.6 · This page has no screenshots; see the topic pages for illustrated details
> **English** | [简体中文](features.md) · [User guide](README.en.md) · [Interface tour](interface.en.md) · [Quick start](quick-start.en.md)

## 1. Install and libraries

| Feature | What it does | Chapter |
| --- | --- | --- |
| Install and update | Windows x64 install, incremental updates, full-package fallback, uninstall | [Installation and updates](installation.en.md) |
| First-run guide | Four-step guide with a five-stop workspace tour; skippable and replayable | [Quick start](quick-start.en.md) |
| Create / open / import library | A local folder is the library; data and caches live inside it | [Quick start](quick-start.en.md) |
| Library index | A 1:1 panel over every registered library, with recent list, directory preview and safe delete | [Library index](library-index.en.md) |
| Library settings and ignore rules | Rename, reveal location, gitignore-style ignore rules, import and export | [Basics](basics.en.md) |
| Remove / delete library | Remove only takes it off the list (confirmed); delete removes the folder (confirmed twice) | [Library index](library-index.en.md) |
| External libraries | Open supported external libraries such as Eagle or Billfish | [Basics](basics.en.md) |

## 2. Import and organize

| Feature | What it does | Chapter |
| --- | --- | --- |
| Import files / folders | Copies into the library and assigns stable asset IDs; drag-and-drop and clipboard paste | [Basics](basics.en.md) |
| Link folders | References an external directory in place; relinkable and convertible to managed | [Basics](basics.en.md) |
| Duplicate and name conflicts | Review conflicts one by one, then continue or cancel the import | [Basics](basics.en.md) |
| Folders and batch create | Hierarchy, rename, copy path, batch creation | [Basics](basics.en.md) |
| Tags | Many-to-many tags, bulk tagging, merge and rename | [Basics](basics.en.md) |
| Collections and smart collections | Plain collections nest and sort manually; smart collections follow conditions | [Basics](basics.en.md) |
| Icons | Emoji, shapes and colors for folders, linked folders and collections | [Basics](basics.en.md) |
| Rating, favorite, description, palette | Curated metadata kept separate from AI-generated content | [Basics](basics.en.md) |

## 3. Browse, search and select

| Feature | What it does | Chapter |
| --- | --- | --- |
| Grid and masonry | Two canvas layouts with configurable card fields and badges | [Basics](basics.en.md) |
| Sorting | A 1:1 icon capsule cycles manual / name ascending / name descending | [Search and filters](search-and-filters.en.md) |
| Search | Searches the current scope with field qualifiers | [Search and filters](search-and-filters.en.md) |
| Filters | Color, tag, shape, rating, AI state, format and more | [Search and filters](search-and-filters.en.md) |
| Include and exclude | Any dimension can be inverted; the condition summary clears in one click | [Search and filters](search-and-filters.en.md) |
| Multi-select | Shift range selection, select all, invert and clear | [Search and filters](search-and-filters.en.md) |
| Inspector | Curated fields, technical metadata and AI results in one place | [Basics](basics.en.md) |

## 4. Viewing and preview

| Feature | What it does | Chapter |
| --- | --- | --- |
| Image / video / audio viewers | Their own controls, zoom and playback | [Viewers and floating windows](viewers.en.md) |
| 3D / PDF / text / HTML | Model orbit, PDF paging, text editing and saving, HTML rendering | [Viewers and floating windows](viewers.en.md) |
| Thumbnail strip | Scrolls only itself and fills the nearest edge, so switching never jumps the page | [Viewers and floating windows](viewers.en.md) |
| Fullscreen and edge toolbar | Fullscreen toggling with a toolbar that follows the nearest edge | [Viewers and floating windows](viewers.en.md) |
| Always-on-top window | Keeps an image or PDF in a movable, resizable reference window | [Viewers and floating windows](viewers.en.md) |
| Hover hints | One lower-right bubble showing the action and its shortcut | [Keyboard shortcuts and hover hints](keyboard-shortcuts.en.md) |

## 5. File actions

| Feature | What it does | Chapter |
| --- | --- | --- |
| Rename, move, copy | Single-entry and bulk commands; restricted actions carry execution plans and confirmations | [Basics](basics.en.md) |
| Trash | Deletions go to trash first, then restore or delete permanently | [Basics](basics.en.md) |
| Undo / redo | Covers common organizing actions | [Basics](basics.en.md) |
| Missing links | Reversibly hide missing items and show them again once the source returns | [Basics](basics.en.md) |

## 6. Smart features

| Feature | What it does | Chapter |
| --- | --- | --- |
| AI analysis | Generates descriptions and tags for supported media, manually or automatically | [AI analysis and search](ai.en.md) |
| Natural-language search | Searches analyzed assets by description | [AI analysis and search](ai.en.md) |
| Smart collections | Saves conditions or query results and keeps membership up to date | [AI analysis and search](ai.en.md) |

## 7. Sync and extensibility

| Feature | What it does | Chapter |
| --- | --- | --- |
| WebDAV sync | Server setup, library binding, auto-sync and remote libraries | [WebDAV sync](sync.en.md) |
| Plugins | Local / GitHub / server installation, trust, enable, update and rollback | [Plugins](plugins.en.md) |
| Automation scripts | Controlled scripts running in an isolated QuickJS process | [Automation scripts and MCP](automation.en.md) |
| MCP local connection | A loopback service for external agents | [Automation scripts and MCP](automation.en.md) |

## 8. Appearance and system

| Feature | What it does | Chapter |
| --- | --- | --- |
| Theme presets | 13 presets, each with a light and a dark variant | [Appearance and themes](appearance.en.md) |
| Global contrast | 0–100; the default 50 keeps presets untouched | [Appearance and themes](appearance.en.md) |
| Seed colors | Background, foreground and accent derive the rest of the palette | [Appearance and themes](appearance.en.md) |
| Text size and background | Six text sizes, wallpapers and opacity, depth, menu acrylic | [Appearance and themes](appearance.en.md) |
| Settings center | One entry point for eight categories | [Settings center](settings-center.en.md) |
| Background jobs and diagnostics | Derivative queues, logs and slow-request investigation | [Background jobs and diagnostics](background-jobs.en.md) |

## Version and limits

- This map follows the 2.5.6 interface; the single current-version pointer lives in the [documentation index](../README.md).
- External AI providers, WebDAV servers, MCP clients and third-party plugins are documented as configuration entry points only; no real service was connected for verification.
- Older interfaces and captures stay in `docs/releases/` as historical records and do not describe the current app.