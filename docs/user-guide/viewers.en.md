**English** | [简体中文](viewers.md)

# Viewers

> Applies to 2.5.4 · Screenshots from the 2.5.4 packaged build

Double-click an asset card to open the viewer, or select a card and press `Enter` or Space. The viewer covers images, video, audio, 3D models, PDF, text and HTML; each type shares the same window, toolbar and shortcuts.

## Open, switch and close

**Where to start**

- Double-click a card on the canvas, or select it and press `Enter` / Space.
- The thumbnail strip at the bottom, the previous / next buttons in the toolbar, or the left and right arrow keys.

**What to do**

- The arrow keys step through the **current browse results**, in the same order the search, filters and sorting produced.
- Move the pointer near the action bar or the window edge to show the toolbar; it fades out again when you move away.
- Press `Esc` to close the viewer. In fullscreen the first `Esc` exits fullscreen and the second closes the viewer.

**Limits**

- While a thumbnail is still being generated the viewer shows a placeholder instead of blocking; it is replaced when ready.
- When a format has no built-in preview, the viewer offers to open the source with the system default app; nothing is modified.
- Opening and switching remember the browse position, so closing returns you to the same card.

## Image viewer

**Where to start**

- Double-click an image asset: PNG, JPG, GIF, WebP, AVIF, TIFF, TGA, EXR, PSD, SVG, RAW and similar.

**What to do**

- Zoom with the wheel or trackpad, pan by dragging;
- the toolbar offers zoom in, zoom out, zoom to 100% (actual size), fit window and a zoom slider;
- the Viewer actions menu offers rotate 90° clockwise, rotate counter-clockwise, flip horizontal, flip vertical, copy asset and fullscreen;
- the arrow keys still step to the previous / next asset.

**Limits**

- Rotation and flipping are temporary display transforms and never write to the file. To apply them to the file, use “Write display transform into image”: it asks first and keeps an undoable byte-level backup, and only supports managed static images up to 32 MiB / 16 megapixels; lossy formats such as JPEG are re-encoded.
- SVG renders from the vector source rather than upscaling the thumbnail; EXR can choose a plane or part when the file has several, but it is not a professional channel-grading tool.
- Images other than PNG / JPEG may carry a color space; the viewer prefers the embedded one and lets you switch among available options. Switching only affects display.

![Image viewer: action bar, zoom control and fullscreen entry](../assets/ui/live-2.5.4/2.5.4-viewer-image.png)

## Video and audio viewers

**Where to start**

- Double-click a video or audio asset.

**What to do**

- Video: play / pause, scrub the timeline, mute and volume, fullscreen, and playback rate (0.25×, 0.5×, 0.75×, 1×, 1.25×, 1.5×, 2×, 3×, 4×). `X` slows down, `C` speeds up, and clicking the rate button cycles.
- Audio: a waveform toggle (hiding the waveform keeps the choice), play / pause, seek and volume; stepping to the previous / next asset follows the current browse results.

**Limits**

- When the original video cannot play directly, Super generates a compatible proxy and notes “the original video could not play; a proxy video is playing”. While the proxy is generated, progress is shown.
- Audio prefers embedded cover art and falls back to a generated waveform. A corrupt file or unsupported codec shows a playback failure with the option to open it in the system default app.
- If a linked source file is moved or renamed, playback may stop and the path has to be relinked.

![Video viewer: playback controls and rate](../assets/ui/live-2.5.4/2.5.4-viewer-video.png)

![Audio viewer: waveform and playback controls](../assets/ui/live-2.5.4/2.5.4-viewer-audio.png)

## 3D model viewer

**Where to start**

- Double-click an FBX, OBJ, GLTF, GLB or STL asset.

**What to do**

- Drag to orbit, use the wheel to zoom and drag to pan; “Reset view” returns to the initial camera.
- Adjust the environment light and its intensity, and switch display modes: PBR, PBR wireframe, shaded, shaded wireframe, wireframe.
- Open the stats panel for triangles, vertices, materials, textures and file size.

**Limits**

- A single model is limited to 300 MB; larger files are reported and not loaded.
- FBX is converted to an internal viewable format first; if conversion fails, the viewer falls back to a compatible mode with a notice.
- Missing textures degrade the affected materials; very high triangle counts or oversized textures trigger a warning about reduced responsiveness.
- 3D preview needs hardware acceleration (WebGL); when unavailable, the viewer asks you to enable it and retry.

![3D model viewer: display modes and stats](../assets/ui/live-2.5.4/2.5.4-viewer-model.png)

## PDF, text and other types

**Where to start**

- Double-click the matching asset: PDF, text (TXT / Markdown / JSON / CSV and similar), HTML, fonts, ZIP or an image sequence.

**What to do**

- PDF: pages render individually, the wheel scrolls the page column, `Ctrl`+wheel or trackpad pinch zooms (0.25×–8×, where 1× fits the width), the toolbar offers zoom in / out / fit width, drag pans, and fullscreen is available.
- Text: view directly and write changes back with the toolbar's “Save”; toggle line wrapping; Markdown switches between “Source” and “Rendered preview”.
- HTML: renders the source file in a sandboxed iframe, close to what a browser shows.
- Fonts: load a sample locally, type preview text and adjust the size (12–144 px); nothing is installed into the system.
- ZIP: opens a member browser where you filter by path and preview text, Markdown or image members.
- Image sequences: play as one asset, frame by frame or continuously, and can be dissolved back into single frames.

**Limits**

- PDF zoom is anchored at the pointer and panning follows; large documents render progressively with a loaded / total page count.
- Text in a non-UTF-8 encoding opens read-only until “Back up and convert to UTF-8” is used; the original content remains undoable.
- ZIP is never extracted to disk and members never execute. Encrypted archives, unsafe paths, symlinks, duplicate members, corruption or budget overruns are refused (up to 5000 entries, 1 MiB of text, 8 MiB per image).
- HTML content is not vetted, so only open files from sources you trust.
- Markdown rendering does not execute HTML and never loads remote images implicitly.

![PDF viewer: page zoom and paging](../assets/ui/live-2.5.4/2.5.4-viewer-pdf.png)

## Thumbnail strip (2.5.4)

**Where to start**

- The single-row thumbnail strip at the bottom of the image, video and image-sequence viewers.

**What to do**

- Click a thumbnail or use the arrow keys to switch; the active item scrolls into view.
- When the active item is already fully visible within the strip's 8 px margin, the strip does not scroll at all; otherwise it moves only toward the nearest edge by the minimum distance, never centring the item.

**Limits**

- 2.5.4 fixes the old behaviour where clicking a thumbnail scrolled the whole page and forced the active item to the centre; only `.viewer-thumb-strip` scrolls now.
- Rapid consecutive switches do not queue up smooth scrolls: a new target replaces the previous one. With reduced motion enabled, scrolling jumps immediately.
- The strip order reuses the current browse results (search, filter, sort) and never issues extra library queries; not-yet-generated thumbnails show a placeholder.
- The strip re-measures when thumbnails arrive or the window resizes, and scrolling cannot start a resize loop.

## Floating preview

**Where to start**

- The “Floating preview” button at the right of the image or PDF viewer toolbar.

**What to do**

1. Open an image or a PDF in the viewer.
2. Click “Floating preview”: the floating window appears and the main window minimizes automatically.
3. Drag the top area to move the window; drag edges or corners to resize.
4. Move the pointer into the window to reveal the close button. Click it, or press `Esc` while the window has focus: the floating window closes and the main window is restored.

**Limits**

- Images and PDF only; video, audio and 3D viewers have no such entry.
- One window at a time; opening floating preview again replaces the existing window.
- The window is 960 × 640 by default and can shrink to 320 × 220; it is frameless and always on top, though OS secure surfaces and exclusive-fullscreen apps may cover it.
- The image window uses its own fit view and does not inherit the main viewer's zoom, rotation, flipping or temporary color space. A PDF reloads in the window with independent zoom and scrolling.
- Plugins can add a separate “infinite canvas” window that does not minimize the main window; that is a plugin capability, not the built-in floating preview.

![Floating preview: an always-on-top image window](../assets/ui/live-2.5.4/2.5.4-floating-image.png)

## Viewer settings and missing items

**Where to start**

- App menu (the application icon at the top left) → Settings → Browse.

**What to do**

- “Viewer toolbar” can appear near the window edge, hide when idle, or always show; keyboard and focus interaction can always summon the controls.
- “Hide missing linked assets and folders” is off by default. When on, it only affects display: no index deletion, no ignore-rule change, and turning it off brings the linked assets back.

**Limits**

- The toolbar visibility is a global preference shared by every viewer type.
- Hidden missing items remain recoverable by turning the switch off or relinking the path.

## Related pages

- [Library index](library-index.en.md)——switching libraries and window stacking
- [Search and filters](search-and-filters.en.md)——determines the strip and switching order
- [Basics](basics.en.md)——opening, file operations and the trash