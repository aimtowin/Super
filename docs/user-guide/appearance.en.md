# Appearance

> Documentation reviewed for Super Lib v2.5.3 on 2026-12-03 against current source, [2.5.x overview](../releases/2.5.x-overview.md), and [2.5.3 release notes](../releases/v2.5.3.md). Historical screenshots below retain their actual capture versions.

[简体中文](appearance.md) · [User guide](README.en.md)

Open **Appearance** from the top-left brand popover (Settings Center). Changes apply live with a synchronized mini preview card.

## Theme presets, contrast, and 3-color seeds

- **13 dark/light presets (26 modes)**: alongside Super, VS Code, and Soft, v2.5.3 adds Catppuccin, Dracula, Everforest, Gruvbox Material, Monokai, Nord, One Dark Pro, Neon Nightfall, Solarized, and Vesper (45 `--ui-*` tokens each, WCAG AA validated).
- **Global contrast (0–100)**: defaults to 50 (strict identity) in steps of 5 with Soft 25 / Standard 50 / Clear 75 / High 100 presets.
- **3-color seed derivation**: edit Background, Foreground, and Accent `#HEX` seeds to derive surfaces, borders, and text hierarchy automatically; 7 granular overrides remain available in the collapsible advanced section.

![Dark appearance in the same isolated instance](../assets/ui/live-2.3.17/31-dark-theme.png)

![The same instance switched to light mode](../assets/ui/live-2.3.17/settings-appearance.png)

## Background

Expand the application-background section to preview the image and access image selection and opacity controls. If a detailed background makes filenames or toolbar labels difficult to read, reduce its visibility.

![Expanded background settings](../assets/ui/live-2.3.17/32-background.png)

## Text size and depth

- Text-size levels `1`–`6` (default level `4` = 1.2×, max level `6` = 1.4×, expanded in v2.4.5) affect Super Lib text only, not Windows or other applications.
- Elevation controls adjust shadows between panels.
- Scroll down for context-menu acrylic settings, which control menu transparency and blur.

![Text size and depth settings](../assets/ui/live-2.3.17/settings-appearance-details.png)

These captures use independent demo preferences, not a real user's configuration.
