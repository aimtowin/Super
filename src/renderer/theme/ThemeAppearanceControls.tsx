import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

import { COLOR_PRESETS } from '../../shared/color-filter-presets';
import { useT } from '../i18n';
import { Icon } from '../Icons';
import { Select, Slider } from '../ui/primitives';
import { BackgroundImagePanel } from './BackgroundImageControls';
import {
  BACKGROUND_DISPLAY_MODES,
  isSafeBackgroundImageDataUrl,
  type BackgroundDisplayMode,
} from './background-preferences';
import { compressBackgroundImage, formatBackgroundBytes } from './background-image-compression';
import {
  CONTRAST_QUICK_TICKS,
  contrastLevelFor,
  normalizeContrast,
  type ContrastLevel,
} from './contrast-preferences';
import { resolveEffectiveThemeTokens } from './theme-composition';
import { useTheme } from './ThemeProvider';
import {
  THEME_PROFILE_IDS,
  THEME_PROFILE_LABEL_KEYS,
  THEME_PROFILE_PRESETS,
  THEME_PROFILE_SEEDS,
  type ThemeProfileId,
} from './theme-profiles';
import './theme-appearance.css';

const BACKGROUND_MODE_LABELS = {
  cover: 'settings.backgroundModeCover',
  fill: 'settings.backgroundModeFill',
  tile: 'settings.backgroundModeTile',
} as const;

const CONTRAST_LEVEL_LABEL_KEYS: Record<ContrastLevel, string> = {
  soft: 'settings.contrastLevelSoft',
  standard: 'settings.contrastLevelStandard',
  clear: 'settings.contrastLevelClear',
  high: 'settings.contrastLevelHigh',
};

/** Quick-tick labels reuse the four named levels. */
const CONTRAST_TICK_LEVELS: Readonly<Record<(typeof CONTRAST_QUICK_TICKS)[number], ContrastLevel>> = {
  25: 'soft',
  50: 'standard',
  75: 'clear',
  100: 'high',
};

type PreviewTokenMap = Partial<Record<string, string>>;

function previewStyleFromTokens(
  tokens: PreviewTokenMap,
  profile: ThemeProfileId,
  resolved: 'light' | 'dark',
): CSSProperties {
  const fallback = THEME_PROFILE_PRESETS[profile].tokens[resolved];
  return {
    '--theme-preview-canvas': tokens['--ui-surface-canvas'] ?? fallback['--ui-surface-canvas'],
    '--theme-preview-pane': tokens['--ui-surface-pane'] ?? fallback['--ui-surface-pane'],
    '--theme-preview-raised': tokens['--ui-surface-raised'] ?? fallback['--ui-surface-raised'],
    '--theme-preview-accent': tokens['--ui-action-accent'] ?? fallback['--ui-action-accent'],
    '--theme-preview-text': tokens['--ui-content-primary'] ?? fallback['--ui-content-primary'],
    '--theme-preview-secondary':
      tokens['--ui-content-secondary'] ?? fallback['--ui-content-secondary'],
    '--theme-preview-border': tokens['--ui-border-divider'] ?? fallback['--ui-border-divider'],
  } as CSSProperties;
}

/** Three seed dots (background / foreground / accent) used by every row. */
function SeedDots({ profile, resolved }: { profile: ThemeProfileId; resolved: 'light' | 'dark' }): ReactNode {
  const seed = THEME_PROFILE_SEEDS[profile][resolved];
  return (
    <span aria-hidden="true" className="app-settings-theme-preset-dots">
      <span className="app-settings-theme-preset-dot is-background" style={{ background: seed.background }} />
      <span className="app-settings-theme-preset-dot is-foreground" style={{ background: seed.foreground }} />
      <span className="app-settings-theme-preset-dot is-accent" style={{ background: seed.accent }} />
    </span>
  );
}

/**
 * Theme preset picker (2.5.3, Antigravity-style): a dropdown listbox whose
 * rows carry the preset's three seed dots and bilingual name, plus a live
 * miniature preview card of the *effective* theme (preset + custom colours +
 * contrast calibration) so contrast changes are visible immediately.
 */
export function ThemeProfilePicker(): ReactNode {
  const t = useT();
  const { contrast, customTheme, resolved, setThemeProfile, themeProfile } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const effectiveTokens = useMemo(
    () =>
      resolveEffectiveThemeTokens({
        themeProfile,
        customTheme,
        resolved,
        contrast,
      }).tokens,
    [contrast, customTheme, resolved, themeProfile],
  );
  const selectedIndex = Math.max(0, THEME_PROFILE_IDS.indexOf(themeProfile.preset));

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (rootRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const focusIndex = Math.max(0, selectedIndex);
    const option = optionRefs.current[focusIndex] ?? optionRefs.current[0];
    option?.focus();
  }, [open, selectedIndex]);

  function choose(profile: ThemeProfileId) {
    setThemeProfile(profile);
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div className="app-settings-theme-preset" ref={rootRef}>
      <div className="app-settings-theme-preset-control">
        <span className="app-settings-theme-preset-label">
          {t('settings.themePreset')}
        </span>
        <div className="app-settings-theme-preset-select">
          <button
            aria-expanded={open}
            aria-haspopup="listbox"
            aria-label={t('settings.themePreset')}
            className={`app-settings-theme-preset-trigger${open ? ' is-open' : ''}`}
            onClick={() => setOpen((current) => !current)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setOpen(true);
              } else if (event.key === 'Escape') {
                setOpen(false);
              }
            }}
            ref={triggerRef}
            type="button"
          >
            <SeedDots profile={themeProfile.preset} resolved={resolved} />
            <span className="app-settings-theme-preset-trigger-label">
              {t(THEME_PROFILE_LABEL_KEYS[themeProfile.preset])}
            </span>
            <span aria-hidden="true" className={`app-settings-theme-preset-chevron${open ? ' is-open' : ''}`}>
              <Icon name="chevron" size={14} />
            </span>
          </button>
          {open ? (
            <div
              aria-label={t('settings.themePreset')}
              className="app-settings-theme-preset-menu"
              role="listbox"
            >
              {THEME_PROFILE_IDS.map((profile, index) => {
                const selected = profile === themeProfile.preset;
                return (
                  <button
                    aria-selected={selected}
                    className={`app-settings-theme-preset-option${selected ? ' is-active' : ''}`}
                    key={profile}
                    onClick={() => choose(profile)}
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                        event.preventDefault();
                        const delta = event.key === 'ArrowDown' ? 1 : -1;
                        const nextIndex =
                          (index + delta + THEME_PROFILE_IDS.length) % THEME_PROFILE_IDS.length;
                        optionRefs.current[nextIndex]?.focus();
                      } else if (event.key === 'Home') {
                        event.preventDefault();
                        optionRefs.current[0]?.focus();
                      } else if (event.key === 'End') {
                        event.preventDefault();
                        optionRefs.current[THEME_PROFILE_IDS.length - 1]?.focus();
                      } else if (event.key === 'Escape') {
                        event.preventDefault();
                        setOpen(false);
                        triggerRef.current?.focus();
                      } else if (event.key === 'Tab') {
                        setOpen(false);
                      }
                    }}
                    ref={(element) => {
                      optionRefs.current[index] = element;
                    }}
                    role="option"
                    tabIndex={selected ? 0 : -1}
                    type="button"
                  >
                    <SeedDots profile={profile} resolved={resolved} />
                    <span className="app-settings-theme-preset-option-label">
                      {t(THEME_PROFILE_LABEL_KEYS[profile])}
                    </span>
                    {selected ? (
                      <span aria-hidden="true" className="app-settings-theme-preset-option-check">
                        ✓
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
      <div
        aria-label={t('settings.themePresetPreview')}
        className="app-settings-theme-preset-preview"
        role="img"
        style={previewStyleFromTokens(effectiveTokens, themeProfile.preset, resolved)}
      >
        <div className="app-settings-theme-preset-preview-bar">
          <span className="app-settings-theme-preset-preview-dot" />
          <span className="app-settings-theme-preset-preview-dot" />
          <span className="app-settings-theme-preset-preview-dot" />
        </div>
        <div className="app-settings-theme-preset-preview-body">
          <div className="app-settings-theme-preset-preview-rail">
            <span className="app-settings-theme-preset-preview-rail-item is-active" />
            <span className="app-settings-theme-preset-preview-rail-item" />
            <span className="app-settings-theme-preset-preview-rail-item" />
          </div>
          <div className="app-settings-theme-preset-preview-main">
            <span className="app-settings-theme-preset-preview-line is-heading" />
            <span className="app-settings-theme-preset-preview-line" />
            <div className="app-settings-theme-preset-preview-cards">
              <span className="app-settings-theme-preset-preview-card" />
              <span className="app-settings-theme-preset-preview-card" />
              <span className="app-settings-theme-preset-preview-card" />
            </div>
            <span className="app-settings-theme-preset-preview-action" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Light/dark/follow-system mode picker rendered as three round swatches.
 * The actual disc lives inside a larger hit target so the selected ring is
 * never clipped by the button box. Hovering shows the mode name.
 */
export function ThemeModePicker(): ReactNode {
  const t = useT();
  const { preference, setTheme } = useTheme();
  const MODES = [
    { value: 'light', label: t('shell.themeLight'), disc: 'light' },
    { value: 'dark', label: t('shell.themeDark'), disc: 'dark' },
    { value: 'system', label: t('shell.themeSystem'), disc: 'system' },
  ] as const;

  return (
    <div
      aria-label={t('settings.themeMode')}
      className="app-settings-theme-mode"
      role="radiogroup"
    >
      {MODES.map((mode) => (
        <button
          aria-checked={preference === mode.value}
          aria-label={mode.label}
          className={`app-settings-theme-mode-disc is-${mode.disc}${preference === mode.value ? ' is-active' : ''}`}
          key={mode.value}
          onClick={() => setTheme(mode.value)}
          role="radio"
          title={mode.label}
          type="button"
        >
          <span aria-hidden="true" className="app-settings-theme-mode-disc-surface" />
        </button>
      ))}
    </div>
  );
}

/**
 * Contrast slider (2.5.3): 0–100 in steps of five with the four quick stops
 * 柔和 25 / 标准 50 / 清晰 75 / 高对比 100. Changes apply live through the
 * ThemeProvider composition and are reflected by the preset preview card.
 */
export function ThemeContrastControl(): ReactNode {
  const t = useT();
  const { contrast, setContrast } = useTheme();
  const level = contrastLevelFor(contrast);
  const levelLabel = t(CONTRAST_LEVEL_LABEL_KEYS[level]);
  const valueText = t('settings.contrastValue', {
    value: contrast,
    label: levelLabel,
  });

  return (
    <div className="app-settings-theme-contrast">
      <div className="app-settings-theme-contrast-head">
        <div className="app-settings-row-copy">
          <strong>{t('settings.contrastSection')}</strong>
          <span>{t('settings.contrastHint')}</span>
        </div>
        <span
          aria-live="polite"
          className={`app-settings-theme-contrast-value is-${level}`}
        >
          {valueText}
        </span>
      </div>
      <div className="app-settings-theme-contrast-scale">
        <div className="app-settings-theme-contrast-rail">
          <Slider
            aria-label={t('settings.contrastSection')}
            className="app-settings-elevation-slider"
            max={100}
            min={0}
            onValueChange={(value) => setContrast(normalizeContrast(value))}
            step={5}
            value={contrast}
            valueText={valueText}
          />
          <div className="app-settings-theme-contrast-ticks">
            {CONTRAST_QUICK_TICKS.map((tick) => {
              const tickLevel = CONTRAST_TICK_LEVELS[tick];
              const tickLabel = t(CONTRAST_LEVEL_LABEL_KEYS[tickLevel]);
              const active = contrast === tick;
              return (
                <button
                  aria-label={t('settings.contrastQuickTick', {
                    value: tick,
                    label: tickLabel,
                  })}
                  className={`app-settings-theme-contrast-tick${active ? ' is-active' : ''}`}
                  key={tick}
                  onClick={() => setContrast(tick)}
                  style={{ '--contrast-tick-position': `${tick}%` } as CSSProperties}
                  type="button"
                >
                  <span aria-hidden="true" className="app-settings-theme-contrast-tick-mark" />
                  <span className="app-settings-theme-contrast-tick-value">{tick}</span>
                  <span className="app-settings-theme-contrast-tick-label">
                    {tickLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BackgroundSettings(): ReactNode {
  const t = useT();
  const { backgroundPreferences, setBackgroundPreferences } = useTheme();
  const [error, setError] = useState<string | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  function update(next: Partial<typeof backgroundPreferences>) {
    setError(null);
    const saved = setBackgroundPreferences({ ...backgroundPreferences, ...next });
    if (!saved) setError(t('settings.backgroundSaveError'));
  }

  /**
   * Any raster file is accepted; oversized payloads are re-encoded in the
   * browser (downscale + WebP/JPEG ladder) instead of rejecting the file.
   */
  async function handleSelectFile(file: File) {
    setError(null);
    setNotices([]);
    if (!file.type.startsWith('image/')) {
      setError(t('settings.backgroundImageUnsupported'));
      return;
    }
    setBusy(true);
    try {
      const result = await compressBackgroundImage(file);
      if (!isSafeBackgroundImageDataUrl(result.dataUrl)) {
        setError(t('settings.backgroundImageUnsupported'));
        return;
      }
      const saved = setBackgroundPreferences({
        ...backgroundPreferences,
        imageKind: 'custom',
        imageDataUrl: result.dataUrl,
        imageSource: {
          fileName: file.name,
          width: result.width,
          height: result.height,
          originalBytes: result.originalBytes,
          encodedBytes: result.encodedBytes,
        },
      });
      if (!saved) {
        setError(t('settings.backgroundSaveError'));
        return;
      }
      if (result.compressed) {
        const notes = [
          t('settings.backgroundCompressedNote', {
            size: formatBackgroundBytes(result.encodedBytes),
            original: formatBackgroundBytes(result.originalBytes),
          }),
        ];
        if (result.animationLost) notes.push(t('settings.backgroundAnimatedNote'));
        setNotices(notes);
      }
    } catch {
      setError(t('settings.backgroundImageUnsupported'));
    } finally {
      setBusy(false);
    }
  }

  // Reference the real backdrop token set so the stage previews exactly what
  // the app shell renders (single source of truth in tokens.css).
  const previewStyle = {
    backgroundImage: 'var(--ui-backdrop-image, none)',
    backgroundPosition: 'var(--ui-backdrop-position, center)',
    backgroundRepeat: 'var(--ui-backdrop-repeat, no-repeat)',
    backgroundSize: 'var(--ui-backdrop-size, cover)',
  } satisfies CSSProperties;

  return (
    <div className="app-settings-background-settings">
      <BackgroundImagePanel
        busy={busy}
        imageKind={backgroundPreferences.imageKind}
        error={error}
        imageSource={backgroundPreferences.imageSource}
        notices={notices}
        onRemove={() =>
          update({ imageKind: 'none', imageDataUrl: null, imageSource: null })
        }
        onSelectFile={(file) => void handleSelectFile(file)}
        previewStyle={previewStyle}
      />
      <div className="app-settings-background-row">
        <Select
          aria-label={t('settings.backgroundMode')}
          label={t('settings.backgroundMode')}
          onValueChange={(value) => update({ mode: value as BackgroundDisplayMode })}
          options={BACKGROUND_DISPLAY_MODES.map((mode) => ({
            value: mode,
            label: t(BACKGROUND_MODE_LABELS[mode]),
          }))}
          value={backgroundPreferences.mode}
        />
      </div>
      <div className="app-settings-background-opacity">
        <Slider
          aria-label={t('settings.backgroundOpacity')}
          label={t('settings.backgroundOpacity')}
          max={1}
          min={0}
          onValueChange={(value) => update({ imageOpacity: value })}
          showValue
          step={0.05}
          value={backgroundPreferences.imageOpacity}
          valueText={`${Math.round(backgroundPreferences.imageOpacity * 100)}%`}
        />
      </div>
    </div>
  );
}

/**
 * A compact text-ink palette deliberately reuses the same 18 hue families
 * and three neutral buckets as the asset color filter. The saved value is a
 * stable preset id; rendering adapts that swatch to the active light/dark
 * theme in the ThemeProvider.
 */
export function AppFontColorPicker(): ReactNode {
  const t = useT();
  const { fontColorId, setFontColorId } = useTheme();

  return (
    <div className="app-settings-font-color-control">
      <div className="app-settings-row-copy">
        <strong>{t('settings.appFontColorSection')}</strong>
        <span>{t('settings.appFontColorHint')}</span>
      </div>
      <div
        aria-label={t('settings.appFontColorSection')}
        className="app-settings-font-color-palette"
        role="radiogroup"
      >
        <button
          aria-checked={fontColorId === 'auto'}
          aria-label={t('settings.appFontColorAuto')}
          className={`app-settings-font-color-swatch is-auto${fontColorId === 'auto' ? ' is-active' : ''}`}
          onClick={() => setFontColorId('auto')}
          role="radio"
          title={t('settings.appFontColorAuto')}
          type="button"
        >
          A
        </button>
        {COLOR_PRESETS.map((preset) => {
          const selected = fontColorId === preset.id;
          return (
            <button
              aria-checked={selected}
              aria-label={t('settings.appFontColorOption', { color: preset.id })}
              className={`app-settings-font-color-swatch${selected ? ' is-active' : ''}`}
              key={preset.id}
              onClick={() => setFontColorId(preset.id)}
              role="radio"
              style={{ '--app-font-color-swatch': preset.swatch } as CSSProperties}
              title={t('settings.appFontColorOption', { color: preset.id })}
              type="button"
            />
          );
        })}
      </div>
    </div>
  );
}