/**
 * Small, dependency-free colour math shared by the theme profile factory, the
 * contrast calibration and the seed-driven custom-colour derivation.
 *
 * Everything is pure and deterministic: the same inputs always produce the
 * same hex output, which is what makes the WCAG-oriented theme tests cheap.
 * Only bounded CSS colours (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`) are
 * understood; the semantic theme contract already restricts persistence to
 * that format, and callers skip anything unparsable instead of guessing.
 */

export type RgbColor = {
  readonly r: number;
  readonly g: number;
  readonly b: number;
};

const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/iu;

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function parseHexColor(value: string): RgbColor | null {
  const trimmed = value.trim();
  if (!HEX_COLOR_PATTERN.test(trimmed)) return null;
  const hex = trimmed.slice(1).toLowerCase();
  if (hex.length === 3 || hex.length === 4) {
    return {
      r: parseInt(`${hex[0]}${hex[0]}`, 16),
      g: parseInt(`${hex[1]}${hex[1]}`, 16),
      b: parseInt(`${hex[2]}${hex[2]}`, 16),
    };
  }
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

export function isHexColor(value: string): boolean {
  return HEX_COLOR_PATTERN.test(value.trim());
}

export function rgbToHex(color: RgbColor): string {
  const channel = (value: number) => clampChannel(value).toString(16).padStart(2, '0');
  return `#${channel(color.r)}${channel(color.g)}${channel(color.b)}`;
}

/** Normalise an arbitrary bounded colour to lowercase `#rrggbb`. */
export function normalizeHexColor(value: string): string {
  const rgb = parseHexColor(value);
  return rgb ? rgbToHex(rgb) : value.trim().toLowerCase();
}

/**
 * Mix `blend` into `base` by `weight` (0 = base, 1 = blend). Unparsable
 * inputs fall back to the base value so a custom `transparent` override never
 * breaks a derivation pass.
 */
export function mixHexColors(base: string, blend: string, weight: number): string {
  const from = parseHexColor(base);
  const to = parseHexColor(blend);
  if (!from) return base.trim();
  if (!to) return base.trim();
  const ratio = Math.max(0, Math.min(1, weight));
  return rgbToHex({
    r: from.r + (to.r - from.r) * ratio,
    g: from.g + (to.g - from.g) * ratio,
    b: from.b + (to.b - from.b) * ratio,
  });
}

/** Append an alpha byte to a bounded hex colour (`#rrggbbaa`). */
export function hexWithAlpha(value: string, alphaHex: string): string {
  const rgb = parseHexColor(value);
  if (!rgb) return value.trim();
  return `${rgbToHex(rgb)}${alphaHex}`;
}

/** WCAG relative luminance (0 = black, 1 = white). */
export function relativeLuminance(value: string): number {
  const rgb = parseHexColor(value);
  if (!rgb) return 0;
  const channel = (component: number) => {
    const scaled = component / 255;
    return scaled <= 0.03928
      ? scaled / 12.92
      : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b)
  );
}

/** WCAG contrast ratio, bounded to 1..21. Unparsable colours count as black. */
export function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

/** The ink that can reach high contrast against `background`. */
export function contrastDirection(background: string): '#ffffff' | '#000000' {
  return relativeLuminance(background) >= 0.4 ? '#000000' : '#ffffff';
}

/**
 * Nudge `color` toward the contrast direction of `background` until it meets
 * `minRatio`. Returns the best reachable colour when the target is
 * unreachable (e.g. two identical light surfaces).
 */
export function ensureContrast(
  color: string,
  background: string,
  minRatio: number,
): string {
  const source = parseHexColor(color);
  if (!source) return color.trim();
  if (contrastRatio(color, background) >= minRatio) {
    return rgbToHex(source);
  }
  const target = contrastDirection(background);
  const steps = 24;
  let best = rgbToHex(source);
  let bestRatio = contrastRatio(best, background);
  for (let step = 1; step <= steps; step += 1) {
    const candidate = mixHexColors(color, target, step / steps);
    const ratio = contrastRatio(candidate, background);
    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
    if (ratio >= minRatio) return candidate;
  }
  return best;
}

/**
 * Soften a foreground toward its background while keeping the result legible:
 * the mix weight is reduced until `minRatio` still holds. Used by the
 * low-contrast calibration so "less harsh" never means "unreadable".
 */
export function softenToward(
  color: string,
  background: string,
  weight: number,
  minRatio: number,
): string {
  const amount = Math.max(0, Math.min(1, weight));
  let candidate = mixHexColors(color, background, amount);
  if (contrastRatio(candidate, background) >= minRatio) return candidate;
  let low = 0;
  let high = amount;
  for (let step = 0; step < 12; step += 1) {
    const middle = (low + high) / 2;
    candidate = mixHexColors(color, background, middle);
    if (contrastRatio(candidate, background) >= minRatio) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return mixHexColors(color, background, low);
}

/**
 * Push `color` toward `direction` until it reaches `minRatio` against
 * `reference`. Unlike {@link ensureContrast} the direction is explicit, so a
 * raised light surface is pushed toward white (not into the darkening
 * direction the plain luminance heuristic would pick).
 */
export function separateUntil(
  color: string,
  reference: string,
  minRatio: number,
  direction: string,
): string {
  if (contrastRatio(color, reference) >= minRatio) return normalizeHexColor(color);
  const target = isHexColor(direction) ? normalizeHexColor(direction) : contrastDirection(reference);
  const steps = 24;
  let candidate = normalizeHexColor(color);
  for (let step = 1; step <= steps; step += 1) {
    candidate = mixHexColors(color, target, step / steps);
    if (contrastRatio(candidate, reference) >= minRatio) return candidate;
  }
  return candidate;
}