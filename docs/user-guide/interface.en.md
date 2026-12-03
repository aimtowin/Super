# Interface tour

The Super Lib 2.5.4 main window has three bands: the top ribbon, the tab and search row, and the workspace below it (navigation pane, canvas, inspector).

> Applies to 2.5.4 · Images are 2.5.4 packaged-build captures
> **English** | [简体中文](interface.md) · [User guide](README.en.md) · [Feature map](features.en.md)

## The top ribbon

Expanded, the ribbon is 144px tall and has three layers:

1. **Brand zone** (left, 116px): the app icon button (96px) opens the brand menu.
2. **First tier — tabs** (50px): Home / Library / Window & Modules, with a shared highlight bar under the selected tab.
3. **Second tier — command band** (94px): grouped commands, then the library capsule, the collapse button and the window controls on the right.

![The top ribbon: three tabs, the command band and the library capsule](../assets/ui/live-2.5.4/2.5.4-ribbon-home.png)

The command band scrolls horizontally when crowded. Its scrollbar is transparent until you hover or scroll, then fades out after two seconds of inactivity and hides immediately when the window loses focus. 2.5.4 removed the small group captions; groups remain only as accessible names. The full label and shortcut for any command appear in the lower-right hover hint.

### Home tab

| Group | Commands |
| --- | --- |
| Get started | Create library, Open library, Import library |
| View navigation | All assets, Library root, Tag manager, Plugins, Trash |
| Import | Import files, Import folder, Link folder |
| Folders and directories | New folder, Batch create, Show ignored, Filter tree, Sort (1:1 icon capsule; click cycles manual / name ascending / name descending) |
| Edit and selection | Undo, Redo, Copy, Paste, Select all, Invert selection, Clear selection |
| Smart | AI search (1:1 square icon button) |

### Library tab

| Group | Commands |
| --- | --- |
| Index and sync | Library index, Sync remote library |
| Create and transfer | Create library, Open library, Import library, Export library |
| Current library maintenance | Library settings, Remove library… (asks for confirmation; does not delete files) |

![Library tab: index, sync and current-library maintenance](../assets/ui/live-2.5.4/2.5.4-ribbon-library.png)

### Window & Modules tab

| Group | Commands |
| --- | --- |
| Panel visibility | Navigation pane, Inspector, canvas view switching |
| Appearance and layout | Grid / masonry and other browsing layouts |
| System monitor | Background jobs |

![Window & Modules tab: panel visibility, layout and background jobs](../assets/ui/live-2.5.4/2.5.4-ribbon-window.png)

### Collapsing the ribbon

The collapse button at the right of the second tier shrinks the ribbon to 48px and keeps only the tabs. The icons follow one direction: expand points up, collapse points down. Collapsing does not change the active tab or command state, and the content area gains the freed height.

![Collapsed ribbon keeps only the tabs](../assets/ui/live-2.5.4/2.5.4-ribbon-collapsed.png)

## Brand menu

Open it from the app icon in the top-left corner. The header shows Super Lib and the current version, followed by eight settings categories:

General · Assets · Appearance · Browse · AI · MCP · Sync · Plugins

Below them: Plugin manager, Background jobs, About Super Lib, View diagnostics and Check for updates. Clicking outside or pressing Esc closes the menu.

![Brand menu: eight settings categories and system entries](../assets/ui/live-2.5.4/2.5.4-brand-menu.png)

## Library capsule

The 1:1 square button at the right of the second tier shows the current library initial and a sync status dot. Open it to switch between recent libraries, inspect the current one, or open the library index. When no library is open it shows an unopened state. A green dot means auto-sync is on, gray means off.

![Library capsule: current library and sync state](../assets/ui/live-2.5.4/2.5.4-capsule-menu.png)

## Tab bar and search row

The row above the workspace holds workspace tabs, back/forward buttons and the search field:

- 40px tall; back/forward are 34×34 outlined buttons that keep their border and drop opacity when disabled.
- Multiple workspace tabs can be open, each remembering its own browsing position; closing the last one opens the blank-workspace welcome page.
- On Windows the workspace title shows only the breadcrumb and item count, without repeating the folder name.
- The search field searches the current scope; see [Search and filters](search-and-filters.en.md).

## Hover hints and shortcuts

Every button, sidebar entry and asset name shows its hint in the **lower-right corner** as "action + shortcut". Hints no longer follow the pointer, and shortcuts such as Ctrl+Z are no longer printed on buttons. The full table is in [Keyboard shortcuts and hover hints](keyboard-shortcuts.en.md).

![Lower-right hover hint with the action and its shortcut](../assets/ui/live-2.5.4/2.5.4-hover-tip.png)

## Esc priority

Inside the main window, Esc is handled in this order and consumed once:

1. leave viewer fullscreen;
2. close a floating window or dismiss an open menu;
3. close the library index.

Dialogs, context menus and the viewer handle Esc before this chain; the detached preview window closes only itself on Esc.

## Library index

Open it from **Library → Library index**, the library capsule menu, or the **Library index** button on the brand page. It is a 1:1 panel over the brand page: "My libraries" on the left, four sibling buttons and WebDAV status on the right. Opening it closes the current library first; closing it returns to the brand page. Full details are in [Library index](library-index.en.md).