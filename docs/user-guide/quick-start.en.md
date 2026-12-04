# Quick start

Super Lib is free. Create one local library and you can start managing assets; AI and appearance settings can wait.

> Applies to 2.5.6 · Images are 2.5.6 packaged-build captures
> **English** | [简体中文](quick-start.md) · [User guide](README.en.md) · [Interface tour](interface.en.md) · [Latest release](https://github.com/aimtowin/Super/releases/latest)

## 1. Download and install

Download `SuperSetup.exe` from the [GitHub Release](https://github.com/aimtowin/Super/releases/latest) and run the installer. The published build targets Windows x64; the full update ZIP, delta ZIPs and SHA-256 files on the release page are update and verification attachments, not files you need to download.

The first launch opens a four-step guide: create or open a library, get to know the workspace, add assets, continue adjusting. The workspace step highlights the ribbon, the navigation pane, the canvas, the inspector and the search field in turn. You can skip the guide at any time and reopen it later from the brand menu under **General → Show the guide again**.

![The four-step first-run guide, skippable at any time](../assets/ui/live-2.5.6/2.5.6-quickstart.png)

## 2. Create your first library

On the brand page choose **Create library**, enter a display name and pick a location on a local disk.

- An SSD is recommended, especially for large libraries.
- Leave room for assets, thumbnails and preview caches.
- Remember the folder: library data, the database and preview caches live there, and backup is per library.

You can also create, open or import libraries from the brand menu; opened libraries appear in the **Library index** and in the library capsule menu.

## 3. Add your first assets

| Method | When to use it | Where files live |
| --- | --- | --- |
| Import files / Import folder | You want Super Lib to keep its own copy | Copied into the library folder |
| Link folder | You want to keep using an existing directory | Stays in place and is referenced |

Import from the three commands under **Home → Import**, or drag files and folders into the window; an image in the clipboard can be pasted directly. A linked directory must stay accessible — moving or deleting the originals breaks the link.

![The import group on the Home tab](../assets/ui/live-2.5.6/2.5.6-ribbon-home.png)

## 4. Understand the workspace

The main window has three parts: the left navigation pane for folders and collections, the canvas for browsing assets, and the inspector for the selected asset.

![The main workspace: ribbon, navigation pane, canvas and inspector](../assets/ui/live-2.5.6/2.5.6-workspace.png)

- Double-click an asset to open the viewer; right-click for more actions.
- The search field searches the current scope; combine it with color, tag and format filters to narrow results.
- Hints and shortcuts for every control appear in the lower-right corner.
- For tabs, menus and entry points see the [interface tour](interface.en.md).

## 5. Optional setup

Both steps can be skipped and done later:

1. **Appearance**: brand menu → Appearance. Choose a color mode and theme preset, then adjust contrast, seed colors, background and text size. See [Appearance and themes](appearance.en.md).
2. **AI**: brand menu → AI. Enter the provider endpoint, model and API key, test the connection and save. Browsing, filtering and organizing work without it. See [AI analysis and search](ai.en.md).

You choose the AI provider and third parties may charge for it; enabling analysis sends images or previews to that provider.

## Next steps

- Organize assets: [Basics](basics.en.md) · [Search and filters](search-and-filters.en.md)
- Multi-device sync: [WebDAV sync](sync.en.md)
- Extend the app: [Plugins](plugins.en.md) · [Automation scripts and MCP](automation.en.md)
- Troubleshooting: [Troubleshooting](troubleshooting.en.md)