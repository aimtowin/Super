# Keyboard shortcuts and hover hints

Since 2.5.x, shortcuts are no longer printed on buttons: hover any button, sidebar entry or asset name and the action plus its shortcut appears in the lower-right corner. This page is the full table and the reference for "why did that key do nothing".

> Applies to 2.5.6 · Images are 2.5.6 packaged-build captures
> **English** | [简体中文](keyboard-shortcuts.md) · [User guide](README.en.md) · [Feature map](features.en.md)

## How to read hover hints

**Where**: any button, sidebar folder, collection entry, asset card, tag or sort control.

**What to do**: hover for about 0.4 seconds and a single hint appears in the lower-right corner in the form "action + shortcut"; keyboard focus on the same control shows it too. Moving away, clicking, scrolling, pressing Esc or the window losing focus dismisses it immediately.

**Limits**: the hint is pinned to the lower-right, does not follow the pointer, does not cover the canvas or inspector, and never intercepts clicks. Shortcuts in hints follow the current platform — `Ctrl` on Windows, `⌘` on macOS.

![Lower-right hover hint with the action and its shortcut](../assets/ui/live-2.5.6/2.5.6-hover-tip.png)

## Global

**Where**: anywhere in the main window, except text fields and open overlays.

| Action | Shortcut | Applies when |
| --- | --- | --- |
| Undo / redo | `Ctrl+Z` / `Ctrl+Shift+Z` | There is an undoable or redoable operation |
| Select all / invert / clear selection | `Ctrl+A` / `Ctrl+I` / `Esc` | The canvas has assets and no text field is focused |
| Copy / paste assets | `Ctrl+C` / `Ctrl+V` | A usable asset is selected; pasting needs a target folder |
| Copy file path | `Ctrl+Shift+C` | One usable asset is selected |
| Open with the system app | `Ctrl+O` | One usable asset is selected |
| Reveal in File Explorer | `Ctrl+Shift+S` | One usable asset is selected |
| Focus the search field | `Ctrl+F` | A library is open |
| Re-read the current folder | `F5` | A library is open and no job is saturating the queue |
| Zoom in / out / reset | `Ctrl+=` / `Ctrl+-` / `Ctrl+0` | Viewer scale or browse card size |

**Limits**: select-all covers the whole folder or collection scope, not only the rows already loaded on screen. Delete means something different in the trash and inside a collection — see below. Global chords give way while a text field, dialog or context menu has focus.

## Browsing and organizing

**Where**: left navigation, canvas, tags and collections.

| Action | Shortcut | Notes |
| --- | --- | --- |
| Open the viewer | `Enter` or `Space` | With one asset focused or selected |
| Rename | `F2` | Assets, folders, collections and smart collections each act on their focused target |
| New subfolder / subcollection | `Ctrl+Shift+N` | Acts on the current browse folder or the focused sidebar item |
| Move to trash | `Delete` | In the trash it becomes permanent delete; inside a collection it removes membership first |
| Delete from disk | `Shift+Delete` | Requires a second confirmation and cannot be undone |

**Limits**: folder and collection shortcuts follow focus — if the sidebar owns focus the action targets that item, on the canvas it targets the selection. If F2 does nothing right after a context menu closes, click the asset or folder once to restore focus.

![Ribbon and canvas: shortcuts are no longer printed on buttons](../assets/ui/live-2.5.6/2.5.6-ribbon-home.png)

## Viewer

**Where**: open by double-clicking an asset or pressing `Enter`.

| Action | Shortcut | Viewers |
| --- | --- | --- |
| Close the viewer | `Esc` | All; leaves fullscreen first when in fullscreen |
| Previous / next asset | `←` / `→` | Image, video, audio, 3D, PDF and similar |
| Zoom in / out / reset | `Ctrl+=` / `Ctrl+-` / `Ctrl+0` | Image, video, PDF |
| Fit to window | Numpad `.` | Image, video |
| Copy the current asset | `Ctrl+C` | Every viewer except text (text fields keep native copy) |
| Delete the current asset | `Delete` / `Shift+Delete` | When a usable asset is open |
| Play / pause | `Space` | Video, audio |
| Previous / next frame | `D` / `F` | Video |
| Slower / faster | `X` / `C` | Video, 0.25×–4× |
| Back / forward 2 seconds | `Ctrl+←` / `Ctrl+→` | Video |
| Step / jump to start and end | `←` `→` / `Home` `End` | Audio, with the waveform focused |

**Limits**: the video letter keys `D/F/X/C` also work under a Chinese IME — on Windows the viewer temporarily suspends IME conversion while it is active and restores it when focus enters a text field or the viewer closes. Frame stepping depends on keyframes, so a single press may show no visual change on some codecs; press again.

## Library index

**Where**: ribbon **Library → Library index**, the library capsule menu, or the **Library index** button on the brand page.

| Action | Shortcut | Notes |
| --- | --- | --- |
| Expand / collapse a tree row | `→` / `←` | With focus on the directory tree |
| Reorder libraries | `Alt+↑` / `Alt+↓` | With a row focused |
| Open the context menu | Menu key / `Shift+F10` | With a row focused |
| Close the index / collapse an entry | `Esc` | Collapses the open library first, then closes the index |

**Limits**: `Enter` in the index opens the selected library. Destructive actions always go through a confirmation — shortcuts never skip it.

## Esc priority

**Where**: press `Esc` in the main window.

**What to do**: exactly one layer is consumed, in this order:

1. leave viewer fullscreen;
2. close a floating preview or collapse an expanded menu;
3. close the library index (collapsing an expanded library first);
4. clear the canvas selection.

**Limits**: dialogs, context menus and the viewer handle their own `Esc` before this order; a standalone floating preview window closes only itself on `Esc`. Inside a text field, `Esc` goes to the field first (for example to cancel a rename).

## Limits and common misunderstandings

- Shortcuts follow focus: settings, dialogs, context menus and the index consume keys first. Close them, then retry on the canvas.
- Plugins may declare their own shortcuts, but a chord that collides with a reserved built-in combination is ignored — trust the in-app hint.
- Shortcuts are not system-wide: if another window, a remote desktop or a VM captures the keys, return focus to Super Lib first.
- A combination missing from these tables is not supported; do not guess. The hover hint and actual keyboard support match one-to-one.

## Related pages

- Interface and entry points: [Interface tour](interface.en.md)
- Opening and closing viewers: [Viewers and floating previews](viewers.en.md)
- Library index operations: [Library index](library-index.en.md)