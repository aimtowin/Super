<div align="center">

**English** | [简体中文](README.md)

</div>

# Super Lib v2.6.0

<div align="center">

<img src="docs/assets/ui/super-Logo.png" alt="Super Lib logo" width="160" />

</div>

Super Lib is a free local asset manager for creative work. Keep images, video, audio and models in one workspace, organize them with folders, tags, color filters and collections, and optionally add AI analysis and a custom appearance.

2.5.7–2.5.9 finish the follow-up polish: dark Vesper with Noto Sans SC is the default appearance; Solarized dark uses warm neutral charcoal instead of a ghost-cyan cast; disk changes no longer blank the workspace or close a fullscreen viewer; filter menus open on click; the window adapts to the display work area with a complete ribbon; the top-left menu works after collapsing the ribbon; floating previews support cursor-local wheel zoom, internal drag panning and double-click reset; the left-tree title now returns to the library root like the ribbon root command.

> **[User guide](docs/user-guide/README.en.md)** · **[Interface tour](docs/user-guide/interface.en.md)** · **[Feature map](docs/user-guide/features.en.md)**
> Every UI image is captured from the packaged Windows x64 **2.5.6** build inside an isolated demo library at 2x resolution; 2.5.7–2.5.9 did not change the main layout, and no personal assets or local paths are included.

[Download for Windows](https://github.com/aimtowin/Super/releases/latest/download/SuperSetup.exe) · [Releases and other downloads](https://github.com/aimtowin/Super/releases/latest) · [2.6.0 release notes](docs/releases/v2.6.0.md) · [Quick start](docs/user-guide/quick-start.en.md)

![Super Lib 2.5.6: top ribbon, demo library canvas and inspector](docs/assets/ui/live-2.5.6/2.5.6-workspace.png)

## Start with a local library

1. Download and install `SuperSetup.exe`, then open Super Lib.
2. On the brand page choose **Create library** and pick a location on a local disk. An SSD is recommended; leave room for assets and preview caches.
3. Optionally open the brand menu from the app icon in the top-left corner to configure **Appearance**, **AI** and other categories. Both steps can be skipped.
4. Import assets or link an existing folder, then start browsing, filtering and organizing.

Super Lib itself is free. Optional third-party AI services may charge according to their own pricing.

## Interface at a glance

- **Top ribbon**: 144px tall when expanded — three tabs (Home / Library / Window & Modules) and a command band; 48px collapsed. The command band scrolls horizontally and its scrollbar appears on hover.
- **Brand menu**: opened from the app icon in the top-left corner. Eight settings categories (General, Assets, Appearance, Browse, AI, MCP, Sync, Plugins) plus Plugin manager, Background jobs, About Super Lib, View diagnostics and Check for updates.
- **Library capsule**: the 1:1 square button at the right of the second tier shows the current library initial and sync state; open it to switch between recent libraries.
- **Library index**: a 1:1 floating panel. The left column lists every registered library; a single click expands one directory level, a double click opens the library. The context menu offers copy library ID, rename, move, reveal in File Explorer, remove from list and delete from disk (with confirmation).
- **Settings center**: eight categories on the left, content on the right; the Plugins category hosts the plugin manager entry and the installed plugin list.

![Top ribbon: three tabs, command band and library capsule](docs/assets/ui/live-2.5.6/2.5.6-ribbon-home.png)

## Highlights

- **Asset types**: images, video, audio, 3D models, text and other recognized files; unsupported preview types can still be catalogued and opened externally.
- **Organization and discovery**: folders, tags, ratings, favorites, descriptions, palettes, collections, smart collections, filters, sorting and scoped full-text search.
- **Local first**: managed imports copy assets into the library, linked folders reference an external directory in place. Data stays local and can be synchronized between devices over WebDAV.
- **Browsing and preview**: thumbnails, video previews, inspector, viewers and background derivative work are designed not to block browsing.
- **Viewers**: dedicated views for images, video, audio, 3D, PDF, text and HTML; the thumbnail strip only scrolls itself; images and PDFs can be kept in an always-on-top reference window.
- **One hover-hint location**: control, sidebar and asset-name hints appear in the lower-right bubble as "action + shortcut".
- **Readable filters and icons**: include/exclude modes with condition summaries; Emoji icons for folders, linked folders, collections and smart collections.
- **Automation and extensibility**: plugins (installed from a local folder, GitHub or a server), controlled automation scripts and local MCP connections; write access is bounded by permissions, execution plans and risk confirmation.
- **AI analysis and search**: generate descriptions and tags for supported media, then find analyzed assets in natural language and create temporary smart collections. AI is optional and needs your own provider configuration.
- **Appearance**: 13 theme presets (each with light and dark), a 0–100 global contrast control, three seed colors with live derivation, wallpapers and six application text-size levels.
- **External libraries**: supported external libraries can be opened directly.

## Install and use

The current source version is `v2.6.0`; see the [2.6.0 release notes](docs/releases/v2.6.0.md) for the itemized changes. The update source is reached by server IP (`https://43.142.93.106`); clients on 2.5.0 through 2.5.9 can update incrementally to 2.6.0, other versions fall back to the full package. Download `SuperSetup.exe` for a first installation; 2.3.21 and older must install one build manually. Availability on other platforms depends on the files attached to a release.

Libraries live at the location you choose. Importing copies assets into the library; linking references files at their existing location, which must remain accessible. See [Quick start](docs/user-guide/quick-start.en.md) and [Installation and updates](docs/user-guide/installation.en.md).

## Documentation

| Document | Contents |
| --- | --- |
| [User guide](docs/user-guide/README.en.md) | Every chapter and the recommended reading order |
| [Interface tour](docs/user-guide/interface.en.md) | Ribbon, brand menu, library capsule, library index, settings center, Esc and hover hints |
| [Feature map](docs/user-guide/features.en.md) | All feature areas on one page, each linked to its chapter |
| [Documentation index](docs/README.md) | Full navigation across usage, advanced, release evidence and history |
| [2.6.0 release notes](docs/releases/v2.6.0.md) · [2.5.x announcement](docs/releases/2.5.x-announcement.md) | Changes, verification scope and the 2.5 line |
| [Extension author manual](docs/manual/README.md) | Plugin, script and MCP development guides and API reference |
| [Glossary](docs/glossary.md) | Library, workspace, plugin, automation and sync terms |

Third-party components, media runtimes and asset licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the license files shipped with each component.

Maintainers can run `node scripts/docs/audit-docs.mjs` and `node --test scripts/docs/audit-docs.test.mjs` to check documentation references and image integrity; repository layout and cleanup boundaries are described in the [repository guide](docs/REPOSITORY_GUIDE.md).

[Development story](docs/DEVELOPMENT_STORY.md) · [Open-source credits](docs/DEVELOPMENT_STORY.md#致谢)

## Feedback and license

Report bugs in [GitHub Issues](https://github.com/aimtowin/Super/issues) or through the author's social channels. Include the application version, steps, expected result, actual result and screenshots when useful; see [Troubleshooting](docs/user-guide/troubleshooting.en.md) for the exact format.

Super Lib is free to use. Repository code is under the [MIT LICENSE](LICENSE); third-party components and assets are covered by [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Build locally

Node.js 24 is required (see `.nvmrc`). Native development targets macOS arm64 and Windows x64; do not build inside an SMB/NAS mount.

```bash
npm ci --registry=https://registry.npmjs.org
npm run rebuild:native
npm start
```

Common verification and packaging commands:

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run package
npm run make:inno
```

Packaging precondition: a clean checkout does not contain `docs/internal/skills/super-automation/automation-api.d.ts`, which the packaged-artifact gate requires, and there is no public generator CLI. Without a matching declaration `npm run package` fails the gate; do not skip the check or treat an old local file as a public SDK. See [build readiness gap](docs/reference/known-issues-2.3.18.md#clean-checkout-build-gap).

`npm run make:inno` produces `out/make/inno/SuperSetup.exe` on Windows. Build, delivery and extension boundaries follow the repository scripts and the [extension author manual](docs/manual/README.md).