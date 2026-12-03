# Plugins

**English** | [简体中文](plugins.md) · [User guide](README.en.md) · [Feature map](features.en.md)

> Applies to 2.5.4 · Images are 2.5.4 packaged-build captures

Plugins add commands, panels, settings pages or workflows to Super. They are not ordinary library assets. After installation a plugin stays disabled until you enable it and confirm trust. 2.5.4 renamed every user-facing "extension" string to "plugin"; installation, updates, permissions and storage are unchanged.

> This page covers configuration and entry points only; no real service was connected during review. GitHub, the server catalog and third-party sources are external; verify the source before installing.

## Entry points and the settings category

There are three common entries:

1. App icon in the top-left corner (brand menu) → **Plugin manager**: opens the stand-alone plugin manager window.
2. Brand menu → Settings → **Plugins**: the plugin category in the settings center.
3. Ribbon **Home** tab → **Plugins**: opens the plugin manager.

![Brand menu: the Plugins settings category and the plugin manager entry](../assets/ui/live-2.5.4/2.5.4-brand-menu.png)

![Ribbon Home tab: the Plugins command](../assets/ui/live-2.5.4/2.5.4-ribbon-home.png)

Settings → Plugins uses the settings-center template:

- A **Plugin manager** card with a one-line description and an **Open plugin manager** button.
- A **Plugins with a settings page** list containing installed plugins that expose a settings UI. Selecting an entry opens its settings detail with the plugin name as the title and a **Back to plugin list** action.
- An empty state explaining that you can install plugins first, or open the plugin manager.

## Install a plugin

In the plugin manager window, click **Install plugin**, choose an **install scope**, then a channel:

- **User-wide plugin**: installed in the current user profile, available in every library, and not synced with libraries.
- **Library plugin**: installed into the current library directory and synced with the library. Every device must still trust it before it runs. Without an open library you cannot install or manage library plugins.

Three channels:

| Channel | Action | Boundaries |
| --- | --- | --- |
| Local install | Pick a plugin folder or ZIP archive on this computer | The package is verified first; a failed check reports why and the plugin never runs |
| Install from GitHub | Paste an HTTPS GitHub repository URL, `owner/repository`, or a Release link | External source; downloads can be paused, resumed or stopped; network and repository availability belong to GitHub |
| Install from server | Read the Super server plugin catalog | Only plugins compatible with the current Super version and platform are listed, with minimum-version and platform labels |

After installation the plugin appears in the list but is **disabled by default**. Installing does not enable or trust it.

## Enabling, trust and permission boundaries

Turn on the **Enable plugin** switch. The first enable opens a confirmation dialog listing the runtime mode and requested permissions; cancel if the source or permissions are unclear.

When a library plugin is enabled for the first time on another device, a **New library plugins** trust prompt lists each plugin's name, version, runtime mode and permissions, with **Trust and enable**, **Later**, and **View in settings**. Trust applies to this device only; untrusted plugins do not run.

The two runtime modes define the sandbox boundary:

- **Restricted (standard)**: the plugin runs in a sandbox in a separate process and can only call Gateway commands you authorized. It has no direct Node.js capability.
- **Unrestricted (full access)**: the plugin has full Node.js capability and can read and write this computer. Enable it only for a fully trusted source; the UI shows an extra warning. Plugins with theme capability may also inject CSS into the host UI, with the usual layout and accessibility risk.

Plugins can contribute commands, toolbar buttons, sidebar views, asset context menus, inspector sections, viewer actions and overlays, workspace views, custom pages, and host-rendered settings fields. A plugin that declares no permissions is labeled **No permissions declared**.

Other states and actions:

- If both user-wide and library versions exist, choose **Use global version** or **Use library version**.
- A version that crashes repeatedly is disabled automatically and labeled **Disabled after repeated crashes**; it can be re-enabled after a fix.
- **Safe mode** at the top of the plugin manager temporarily disables only unrestricted plugins. Restricted plugins keep running; nothing is uninstalled or deleted.
- **Reload plugin** applies settings changes without restarting Super.

## Update, roll back and uninstall

- **Auto-update plugins** (top of the plugin manager): opening plugin settings checks the server catalog and installs newer versions automatically, independent of app updates, keeping enabled and trusted state. You can turn it off and use **Check for updates** or **Update all** manually.
- **Auto-update for GitHub plugins**: off by default. When enabled, settings refreshes download and replace local plugin code, which may introduce malicious or incompatible changes. Permission, runtime-mode or source changes still require confirmation and are never silently enabled. A failed network operation keeps the current version.
- **Update**: entries with a newer version show it; confirm to update. More permissions, a changed runtime mode or a changed source require a new confirmation.
- **Roll back to previous version**: pins the previous verified package on this device until you explicitly choose a newer version. Useful as a temporary measure when a new version misbehaves.
- **Uninstall**: does not delete personal settings the plugin may have saved. Reinstalling the same plugin later keeps them; if the plugin provides its own cleanup action, prefer that.

## Relationship to MCP and automation

A plugin may declare some of its commands for MCP exposure, but this requires you to enable **Expose plugin commands to MCP** in that plugin's settings. It is off by default and stored only on this machine. See [Automation and MCP](automation.en.md) for the MCP connection itself.

Plugins cannot call the desktop automation script API directly, and scripts have no MCP, network or arbitrary file permissions. Both can only touch a library through their own approved capabilities.

## When a plugin does not work

Check in order:

1. Whether it was installed into the intended scope (user-wide / current library).
2. Whether it is enabled, and whether a library plugin has been trusted **on this device**.
3. Whether the status is **Disabled by safe mode** or **Disabled after repeated crashes**.
4. Whether the plugin's minimum Super version is higher than the current app version; incompatible versions are not listed by the server catalog.
5. Reopen settings or click **Reload plugin**, then try again.

If it still fails, contact the maintainer with the Super version, OS, plugin name and a diagnostics-log excerpt. Never submit API keys, passwords or private assets. Plugin authors should read the [plugin development manual](../manual/plugins/development.md).