# Appearance and themes

**English** | [简体中文](appearance.md)

The appearance page controls Super Lib's own colours, text and depth effects. Changes redraw immediately, the "Current theme preview" card in the theme section follows along, and no restart is needed.

## Opening appearance settings

**Entry**: brand menu → "Settings" → "Appearance"; alternatively the top ribbon's "Window & Modules" tab → "Appearance & Layout" group → "Customize module layout".

**Action**: from top to bottom the page offers theme (light/dark mode, theme preset with a "Current theme preview" card, contrast), theme colours, application background, font colour, interface font, text size, elevation, context-menu acrylic, main-window modules and sidebar card motion.

**Boundary**: these settings change Super Lib's own interface only — not Windows scaling, browser zoom or other applications — and they are stored in the local user configuration rather than in the library.

![Appearance page: theme, contrast and theme colours](../assets/ui/live-2.5.6/2.5.6-settings-appearance.png)

## Default appearance (since 2.5.5)

**Entry**: nothing to configure — it applies on first launch.

**Action**: a fresh install (no saved appearance configuration on this machine) starts with **dark mode + the Vesper preset + the Noto Sans SC interface font**. The first frame is already dark, with no white flash.

**Boundary**: the default only applies when nothing has been saved. Users who have stored a light/dark mode, theme preset, contrast, custom colours or font keep their own configuration; an explicit "follow system" choice is not overwritten either. To return manually: choose Dark, pick Vesper and select the Noto Sans SC interface font.

## Light/dark mode and the 13 theme presets

**Entry**: the theme card at the top of the appearance page — "Light/dark mode" first, then the "Theme preset" picker.

**Action**: pick one of three modes (follow system, light, dark), then choose a preset. Every preset ships both a dark and a light form, and the mode decides which one is used.

**Boundary**: there are 13 presets, each defining 45 `--ui-*` semantic colour tokens (surfaces, content, borders, actions, status) validated against WCAG AA. The three original presets (Super, VS Code, Soft) keep their exact colours, so an upgrade does not repaint the app unexpectedly.

| Preset | Character |
| --- | --- |
| Super | Neutral-cool dark and light; the default before 2.5.5 |
| VS Code | Editor-style blue-grey |
| Soft | Low-contrast warm grey |
| Catppuccin | Desaturated pastel |
| Dracula | Saturated purple-pink night palette |
| Everforest | Eye-friendly green-grey |
| Gruvbox Material | Warm brown retro |
| Monokai | Classic high-contrast accents |
| Nord | Minimal cool blue-grey |
| One Dark Pro | Popular editor dark |
| Neon Nightfall | Deep background with neon accents |
| Solarized | Low-contrast paper feel |
| Vesper | Warm black with dim orange |

![Solarized dark workspace: after the 2.5.5 fix the surfaces follow the classic base03/base02 ramp instead of the abnormal blue cast](../assets/ui/live-2.5.6/2.5.6-theme-solarized.png)

**What changed in Solarized dark (2.5.5)**: Solarized dark used to run through the generic seed factory, which blended the accent into interactive surfaces and produced a high-saturation blue that tinted the whole window. It now uses 45 hand-written tokens from the classic Solarized ramp (base03 canvas, base02 pane, base1 warm-grey text); the light form keeps its cream paper feel. The other 12 presets are unchanged token by token.

## Global contrast (0–100)

**Entry**: the "Contrast" slider below the preset picker.

**Action**: drag the slider or click a quick stop — Soft 25, Standard 50, Clear 75, High contrast 100. The step is 5, so the slider can still rest on any multiple of five; the quick stops are jumps, not separate modes.

**Boundary**: the default 50 is strict identity — the composed result matches the preset colour for colour. Below 50 the layer separation softens, above 50 it strengthens. The four names come from value bands: 0–37 Soft, 38–62 Standard, 63–87 Clear, 88–100 High contrast, so dragging to 30 still reads "Soft".

## Three-colour seeds and advanced overrides

**Entry**: the "Three-colour seeds" area below contrast, with "Advanced per-item overrides" in a collapsible section.

**Action**: adjust the background, foreground and accent `#HEX` seeds separately. The background seed derives panels, cards, hover, pressed and dividers; the foreground seed derives secondary, tertiary and disabled text; the accent seed derives selection, focus and accent text. Expand the advanced section to override 7 common tokens one by one: accent, secondary, primary text, canvas, pane, raised card and danger.

**Boundary**: advanced overrides take precedence over seeds, and seeds over the preset. Use "Clear colours" to remove the custom overrides and return to the preset values; when only some overrides are set, everything else still derives from the seeds.

## Application background and opacity

**Entry**: the "Application background" collapsible section on the appearance page.

**Action**: pick an image or drag one into the drop area (PNG, JPEG, WebP, GIF, BMP, AVIF), set "Image fit" to cover, fill or tile, and drag the "Opacity" slider to decide how visible the image is. The image can be replaced or removed at any time.

**Boundary**: oversized images are compressed before saving and the result is reported alongside the original size; animated images keep a static preview only. A busy background hurts the legibility of file names and toolbar labels — lower the opacity in that case. The image sits inside the app shell and never touches the asset files themselves.

## Font colour, interface font and text size

**Entry**: below the background come "Application font colour", "Interface font" and "Application text size".

**Action**: font colour offers 22 options — "Follow theme" plus 21 palette colours (18 hues, black, grey, white). The interface font offers four choices: follow system, Microsoft YaHei, Noto Sans SC, HarmonyOS Sans SC. Text size is a six-stop slider: 1 Smaller, 2 Standard, 3 Larger, 4 Large, 5 Larger still, 6 Largest, and the reference body size is shown next to it at roughly 12 / 13 / 14 / 15.5 / 17 / 18 px.

**Boundary**: font colour changes the primary text colour only and auto-corrects contrast against the current light/dark theme so text never washes out. Level 4 is the default; text size affects text inside Super Lib only and never the system scaling. The interface font applies to text the app manages centrally — documents and font previews keep their own fonts, and monospaced areas are unaffected.

## Elevation and context-menu acrylic

**Entry**: the "Elevation" and "Context-menu acrylic" sliders below the text-size control.

**Action**: elevation takes 0–3 — 0 draws no shadow at all, 1–3 from weak to strong, casting a light shadow under the top bar, side panels and asset previews. Context-menu acrylic also takes 0–3 (none, low, medium, high) and controls transparency plus background blur.

**Boundary**: acrylic applies to the asset, folder, collection and viewer context menus only, not to the main panels or dialogs. Both settings apply immediately and persist across restarts. Defaults are elevation level 2 and context-menu acrylic low (1).

## Main-window modules and sidebar card motion

**Entry**: the "Main window modules" and "Sidebar preview card motion" controls at the bottom of the appearance page.

**Action**: three switches show or hide the left directory tree, the collections and smart collections beneath it, and the right inspector. The motion switch controls the tilt, highlight and press depth of sidebar preview cards on hover.

**Boundary**: hiding a module affects appearance only — data, selection and task state are untouched, and it can be shown again at any time. Card motion applies to sidebar preview cards only, not to grid cards, and still respects the system's reduce-motion setting.

## What the light theme looks like

**Entry**: "Light/dark mode" at the top of the appearance page.

**Action**: choose "Light" to get the result above, or "Follow system" to let the system theme decide which form is used. The image shows the same interface in light mode: layout and control positions are unchanged, only the token palette differs.

**Boundary**: contrast and seed colours still participate in the composition in light mode; if the hierarchy reads weakly, raise contrast first (from 30 toward 75) rather than switching presets. Both forms share the same 45-token structure, so every preset switches in both directions.

![The same interface after switching to the light theme](../assets/ui/live-2.5.6/2.5.6-theme-light.png)

## Restoring the default look

**Entry**: the individual sections of the appearance page.

**Action**: set the preset back to Vesper (the default since 2.5.5), contrast to 50, click "Clear colours" for theme colours, choose "Follow theme" for font colour, select Noto Sans SC as the interface font (the default since 2.5.5), return text size to level 4, set elevation back to level 2 and context-menu acrylic back to low (1), and remove the background image.

**Boundary**: there is no single "reset all appearance" button — restore section by section. Reinstalling or clearing the local user configuration also returns the default look, but it drops every other preference as well.
