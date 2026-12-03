# Settings Center

**English** | [简体中文](settings-center.md)

The settings center gathers application-wide preferences in one window: a category rail on the left, the active category's content on the right, and every change reflected in the interface immediately. Since 2.5.4 there are exactly eight categories, "Plugins" is a first-class category, and the old collapsible plugin-settings group at the bottom of the rail is gone; the window title still reads "Settings".

## Opening the settings center

**Entry**: click the application icon in the top-left corner to open the brand menu. Its header shows Super Lib and the version number, and the "Settings" group below holds the eight category buttons. The first-run guide's "Settings" entry can also jump straight to a category, and macOS additionally offers "Settings" in the native menu.

**Action**: click any category button and the window opens on that category. In the rail you can click with the mouse, move with ↑ / ↓ / ← / →, or jump to the first and last item with Home / End. Close with the × in the top-right corner.

**Boundary**: 2.5.x removed the always-visible settings gear in the top bar and the old menu-style settings entry, so those paths no longer exist. Preferences are stored in the local user configuration; they are not written into the library and do not sync with a library to other devices.

![Brand menu: the Settings group, plugin manager, and background jobs](../assets/ui/live-2.5.4/2.5.4-brand-menu.png)

## The eight categories at a glance

**Entry**: the category rail on the left of the settings window.

**Action**: find the category you need in the table, click it and edit there; the sections below cover each category in detail.

**Boundary**: there are exactly these eight categories and the rail has no search box, so a setting is found by category. Whether a category's controls are usable depends on runtime state — when the plugin manager is unavailable, for example, the Plugins page says so instead of showing an empty list.

| Category | What you can change | Scope | When it takes effect |
| --- | --- | --- | --- |
| General | Language (follow system / Simplified Chinese / English), remember window size and position, replay the quick-start guide, open diagnostics, browser-extension download and install steps | Global copy and window behavior | Immediately after choosing; window memory carries over to the next launch |
| Assets | Auto-detect image sequences on import, clear "remembered import conflict choices" | Only future imports | Immediately |
| Appearance | Light/dark mode, 13 theme presets, 0–100 contrast, three-colour seeds and advanced overrides, application background, font colour, interface font, six text-size levels, elevation, context-menu acrylic, main-window modules and sidebar card motion | How the whole app looks | Redraws while you drag or click |
| Browse | Browse view (grid / masonry), card fields, caption alignment, preview badges, audio card hover playback, video hover playback with sound, viewer toolbar mode, hide missing linked assets | Asset canvas and viewers | Immediately |
| AI | Provider, base URL, model and API key, test connection, auto-analyse new assets, tag prompt, AI badge in the Inspector | AI requests and Inspector markers | After saving, applies to subsequent requests |
| MCP | Embedded MCP service start/stop, auto-start, port, client credentials and access mode, copy client config, MCP log | A service bound to the loopback address | Start/stop applies immediately; stop the service before changing the port |
| Sync | Add, edit, delete and test global WebDAV servers | Every library bound to that server | After saving the server; file transfer happens inside a library |
| Plugins | Open the plugin manager, list plugins that provide a settings page and edit them inside the settings center | Installed plugins | The list refreshes as plugins are installed and activated |

## General

**Entry**: brand menu → "Settings" → "General".

**Action**: the first card offers "Quick start" with a "Replay guide" button, followed by "Language" with three choices, a "Remember window size and position" switch, the diagnostics entry, and the browser-extension download and install steps.

**Boundary**: the language choice changes Super Lib's interface copy only, not the system language; with window memory off, the app returns to its default position and size after a restart. The browser extension saves web images or videos into the current library; the desktop app itself does not depend on it.

![The General category: category rail on the left, cards on the right](../assets/ui/live-2.5.4/2.5.4-settings-general.png)

## Assets

**Entry**: brand menu → "Settings" → "Assets".

**Action**: turn on "Auto-detect image sequences on import" to recognise consecutively numbered images of identical size as an image sequence. The "Remembered import conflict choices" area lists the decisions you asked the app to remember; click the × on the right to clear one.

**Boundary**: both settings affect future imports only and never rewrite assets already in the library; after clearing a memory, the next name or duplicate conflict asks again.

## Appearance

**Entry**: brand menu → "Settings" → "Appearance"; alternatively the top ribbon's "Window & Modules" tab → "Appearance & Layout" group → "Customize module layout".

**Action**: from top to bottom you get light/dark mode, theme preset, contrast, theme colours, application background, font colour, interface font, text size, elevation, context-menu acrylic, main-window modules and sidebar card motion. Every change redraws immediately and the "Current theme preview" card in the theme section follows along.

**Boundary**: these settings affect Super Lib's own interface only; Windows scaling and other applications are untouched. See [Appearance and themes](appearance.en.md) for details.

## Browse

**Entry**: brand menu → "Settings" → "Browse".

**Action**: choose grid or masonry; tick the caption fields (file name, file size, modified date, dimensions) and preview badges (duration, extension, type, source); set caption alignment; enable "Audio card hover playback" and "Video hover playback with sound"; set the viewer toolbar to appear near the edge, hide when idle, or stay visible; decide whether to hide missing linked assets and folders.

**Boundary**: hiding affects display only — no index entries are deleted and ignore rules are untouched, so turning it back off brings the links back. "Video hover playback with sound" is off by default.

## AI

**Entry**: brand menu → "Settings" → "AI".

**Action**: fill in the provider, base URL, model and API key, then use "Test connection" to confirm it works; enable "Auto-analyse new assets with AI"; edit the tag prompt; decide whether to show the AI badge in the Inspector.

**Boundary**: enabling analysis uploads the selected assets' images or video contact sheets to the chosen third-party provider and may incur charges, so the disclaimer has to be accepted first; the API key stays on this machine. The AI badge appears in the Inspector only; hiding it does not delete descriptions, tags or ratings already written by AI.

## MCP

**Entry**: brand menu → "Settings" → "MCP".

**Action**: turn on "Enable MCP service" or "Auto-start MCP", use "Start" / "Stop" to control it; under "Client connections" add a client for a trusted local agent, pick an access mode, copy it to the agent, or revoke a credential; change the port and config format under "Advanced settings"; open the MCP log when needed.

**Boundary**: the service binds to the loopback address only and never to the LAN; the port accepts 1024–65535 and the service must be stopped before changing it; dangerous operations always need a second confirmation, which full access cannot bypass.

## Sync

**Entry**: brand menu → "Settings" → "Sync".

**Action**: add a WebDAV server (the address may include a sub-path, credentials may be left empty for anonymous access, and self-signed certificates can be allowed for a home NAS) and verify it with "Test connection"; a server entry can be edited or deleted, and deletion needs a second click to confirm.

**Boundary**: this category manages the global server list only. Binding a particular library to a server, naming the remote folder and setting the polling interval are library-level sync settings. See [WebDAV sync](sync.en.md).

## Plugins

**Entry**: brand menu → "Settings" → "Plugins", or "Plugin manager" in the brand menu.

**Action**: the button on the "Plugin manager" card opens the separate plugin manager window, where installing, trusting, enabling, disabling, updating and rolling back happen; below it, "Plugins with settings pages" lists plugins that provide a settings UI — click one to open its settings in the same page, and "Back to plugin list" returns.

**Boundary**: the settings center only provides a host for plugin settings; it does not change a plugin's enabled state or trust decision. When no plugin settings are available, the list points you to the plugin manager to install one.

![The Plugins category: plugin manager entry and plugins with settings pages](../assets/ui/live-2.5.4/2.5.4-settings-plugins.png)

## Accounts, sign-out and reset

**Entry**: any category in the settings center.

**Action**: Super Lib has no account system. There is no sign-in, sign-out or account-switching entry in the settings center, and none is needed to use the app. The only cleanup and reset entries that actually exist are:

| Location | Action | Effect |
| --- | --- | --- |
| Appearance → theme colours | "Clear colours" | Removes custom colour overrides and returns to the current preset |
| Assets → remembered import conflict choices | × on one item | Clears that single memory |
| MCP → client connections | "Delete" / "Revoke" | Withdraws that agent's connection credential |
| Plugins → plugin manager window | Disable, roll back, uninstall | Affects that plugin's runtime on this machine |
| Sync → sync servers | Delete (second click confirms) | Removes it from the global server list; bound libraries need reconfiguring |

**Boundary**: to move to another computer, migrate the library itself or use WebDAV sync — settings-center preferences do not travel with a library.

## Library settings are not here

**Entry**: top ribbon's "Library" tab → "Current library maintenance" group → "Library settings".

**Action**: rename the current library, see where it lives, edit ignore rules and configure that library's sync binding there.

**Boundary**: library settings apply to a single library rather than global preferences, and they use a separate window that does not interfere with the settings center.
