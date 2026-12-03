import { useMemo, useRef, useState, type ReactNode } from 'react';

import { useT } from '../i18n';
import { SettingsDisclosure } from '../ui/patterns';
import {
  Button,
  Slider,
  TextField,
} from '../ui/primitives';
import type { CustomThemeColorToken } from './custom-theme';
import { normalizeHexColor } from './theme-color-math';
import { resolveEffectiveThemeTokens } from './theme-composition';
import { useTheme } from './ThemeProvider';

type SeedKey = 'background' | 'foreground' | 'accent';

type SeedField = {
  readonly key: SeedKey;
  readonly token: CustomThemeColorToken;
  readonly labelKey: string;
  readonly hintKey: string;
};

const SEED_FIELDS: readonly SeedField[] = [
  {
    key: 'background',
    token: '--ui-surface-canvas',
    labelKey: 'settings.colorSeedBackground',
    hintKey: 'settings.colorSeedBackgroundHint',
  },
  {
    key: 'foreground',
    token: '--ui-content-primary',
    labelKey: 'settings.colorSeedForeground',
    hintKey: 'settings.colorSeedForegroundHint',
  },
  {
    key: 'accent',
    token: '--ui-action-accent',
    labelKey: 'settings.colorSeedAccent',
    hintKey: 'settings.colorSeedAccentHint',
  },
];

const CUSTOM_THEME_EDITOR_FIELDS: readonly {
  readonly token: CustomThemeColorToken;
  readonly labelKey: string;
}[] = [
  { token: '--ui-action-accent', labelKey: 'settings.customThemeAccent' },
  { token: '--ui-content-secondary', labelKey: 'settings.customThemeSecondary' },
  { token: '--ui-content-primary', labelKey: 'settings.customThemePrimary' },
  { token: '--ui-surface-canvas', labelKey: 'settings.customThemeCanvas' },
  { token: '--ui-surface-pane', labelKey: 'settings.customThemePane' },
  { token: '--ui-surface-raised', labelKey: 'settings.customThemeRaised' },
  { token: '--ui-status-danger', labelKey: 'settings.customThemeDanger' },
];

const HEX_INPUT_PATTERN = /^#[0-9a-f]{6}$/iu;

/** Accept `#rrggbb` or a bare `rrggbb`; returns lowercase or null. */
function parseSeedHexInput(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return HEX_INPUT_PATTERN.test(withHash) ? withHash.toLowerCase() : null;
}

/** Normalise any bounded theme colour to the 6-digit value <input type=color> needs. */
function toColorInputValue(value: string | undefined, fallback: string): string {
  if (value === undefined) return fallback;
  const normalized = normalizeHexColor(value);
  if (HEX_INPUT_PATTERN.test(normalized)) return normalized;
  if (/^#[0-9a-f]{8}$/iu.test(normalized)) return normalized.slice(0, 7);
  return fallback;
}

function toDisplayHex(value: string | undefined, fallback: string): string {
  return toColorInputValue(value, fallback).toUpperCase();
}

export function ThemeColorSettings(): ReactNode {
  const t = useT();
  const {
    contrast,
    customTheme,
    resetCustomTheme,
    resolved,
    setCustomTheme,
    themeProfile,
  } = useTheme();
  const [draft, setDraft] = useState<{ key: SeedKey; value: string } | null>(null);
  const [invalidSeed, setInvalidSeed] = useState<SeedKey | null>(null);
  const editStartValues = useRef<
    Partial<Record<CustomThemeColorToken, string>>
  >({});

  // The seed bars show the *effective* colour after preset → custom → contrast
  // calibration, not the raw stored seed, so what you read is what renders.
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

  function applyCustomColor(token: CustomThemeColorToken, value: string) {
    if (!HEX_INPUT_PATTERN.test(value)) return;
    setCustomTheme({
      ...customTheme,
      [resolved]: {
        ...customTheme[resolved],
        [token]: value,
      },
    });
  }

  function seedDisplayHex(field: SeedField): string {
    if (draft?.key === field.key) return draft.value;
    return toDisplayHex(effectiveTokens[field.token], '#888888');
  }

  function commitSeedInput(field: SeedField, rawValue: string) {
    setDraft({ key: field.key, value: rawValue });
    const parsed = parseSeedHexInput(rawValue);
    if (parsed === null) {
      setInvalidSeed(field.key);
      return;
    }
    setInvalidSeed(null);
    applyCustomColor(field.token, parsed);
  }

  function commitSeedSwatch(field: SeedField, value: string) {
    setDraft(null);
    setInvalidSeed(null);
    applyCustomColor(field.token, value);
  }

  function resetColors() {
    setDraft(null);
    setInvalidSeed(null);
    resetCustomTheme();
  }

  return (
    <>
      {/* Three-colour seed bars stay visible at the top of the appearance
          section: they are the primary colour control, the advanced grid is
          the fallback for individual token tuning. */}
      <div className="app-settings-row-copy">
        <strong>{t('settings.colorSeedsSection')}</strong>
        <span>{t('settings.colorSeedsHint')}</span>
      </div>
      <div className="app-settings-theme-seeds">
        {SEED_FIELDS.map((field) => {
          const displayHex = seedDisplayHex(field);
          const effectiveHex = toDisplayHex(effectiveTokens[field.token], '#888888');
          const invalid = invalidSeed === field.key;
          const inputId = `theme-seed-${field.key}`;
          return (
            <div className="app-settings-theme-seed-row" key={field.key}>
              <div className="app-settings-theme-seed-copy">
                <label className="app-settings-theme-seed-name" htmlFor={inputId}>
                  {t(field.labelKey)}
                </label>
                <span className="app-settings-theme-seed-hint">
                  {t(field.hintKey)}
                </span>
              </div>
              <div className="app-settings-theme-seed-control">
                <input
                  aria-label={t('settings.colorSeedSwatchAria', {
                    color: t(field.labelKey),
                  })}
                  className="app-settings-theme-seed-swatch"
                  onChange={(event) => commitSeedSwatch(field, event.target.value)}
                  type="color"
                  value={toColorInputValue(effectiveHex, '#888888')}
                />
                <input
                  aria-invalid={invalid}
                  aria-label={t('settings.colorSeedHexAria', {
                    color: t(field.labelKey),
                  })}
                  className={`app-settings-theme-seed-hex${invalid ? ' is-invalid' : ''}`}
                  id={inputId}
                  onBlur={() => {
                    setDraft(null);
                    setInvalidSeed(null);
                  }}
                  onChange={(event) => commitSeedInput(field, event.target.value)}
                  onFocus={() => setDraft({ key: field.key, value: effectiveHex })}
                  onKeyDown={(event) => {
                    if (event.key !== 'Escape') return;
                    setDraft(null);
                    setInvalidSeed(null);
                    event.currentTarget.blur();
                  }}
                  spellCheck={false}
                  type="text"
                  value={displayHex}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="app-settings-theme-color-actions">
        <Button
          className="app-settings-theme-reset"
          onClick={resetColors}
          size="sm"
        >
          {t('settings.customThemeReset')}
        </Button>
      </div>
      {/* Advanced per-token overrides keep precedence over the seeds in the
          composition; the disclosure starts expanded so the existing
          appearance e2e (grid visible after expanding 主题色设置) stays valid. */}
      <SettingsDisclosure title={t('settings.customTheme')}>
        <SettingsDisclosure
          defaultOpen
          hint={t('settings.customThemeAdvancedHint')}
          title={t('settings.customThemeAdvanced')}
        >
          <div className="app-settings-theme-advanced">
            <div className="app-settings-custom-theme-grid">
              {CUSTOM_THEME_EDITOR_FIELDS.map((field) => {
                const current = customTheme[resolved][field.token];
                const currentColor = toColorInputValue(
                  current ?? effectiveTokens[field.token],
                  '#888888',
                );
                return (
                  <label className="app-settings-custom-theme-row" key={field.token}>
                    <span className="app-settings-custom-theme-label">
                      {t(field.labelKey)}
                    </span>
                    <input
                      aria-label={t(field.labelKey)}
                      className="app-settings-custom-theme-swatch"
                      onChange={(event) =>
                        applyCustomColor(field.token, event.target.value)
                      }
                      onFocus={() => {
                        editStartValues.current[field.token] = currentColor;
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== 'Escape') return;
                        const original = editStartValues.current[field.token];
                        if (original !== undefined) {
                          applyCustomColor(field.token, original);
                        }
                        event.currentTarget.blur();
                      }}
                      onBlur={() => {
                        delete editStartValues.current[field.token];
                      }}
                      type="color"
                      value={currentColor}
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </SettingsDisclosure>
        <div
          aria-label={t('settings.customThemePreview')}
          className="app-settings-theme-preview"
        >
        <div className="app-settings-theme-preview-heading">
          {t('settings.customThemePreview')}
        </div>
        <div className="theme-preview-inspector-shell">
          <div className="theme-preview-inspector-rail" aria-hidden="true">
            <span className="theme-preview-rail-line is-active" />
            <span className="theme-preview-rail-line" />
          </div>
          <div className="theme-preview-inspector-main">
            <div className="theme-preview-asset-card">
              <div className="theme-preview-asset-placeholder" />
              <div className="theme-preview-asset-caption">
                <strong>{t('settings.themePreviewAssetPlaceholder')}</strong>
                <span>{t('settings.themePreviewAssetMeta')}</span>
              </div>
            </div>
            <div className="theme-preview-inspector-panel">
              <div className="theme-preview-inspector-heading">
                <strong>{t('settings.themePreviewInspector')}</strong>
                <span>{t('settings.themePreviewTextSecondary')}</span>
              </div>
              <div className="theme-preview-inspector-selected">
                {t('settings.themePreviewSelected')}
              </div>
              <div className="theme-preview-inspector-fields">
                <div className="theme-preview-inspector-field">
                  <span className="theme-preview-inspector-field-label">
                    {t('settings.themePreviewDescription')}
                  </span>
                  <span className="theme-preview-inspector-field-value">
                    {t('settings.themePreviewDescriptionValue')}
                  </span>
                </div>
                <div className="theme-preview-inspector-field">
                  <span className="theme-preview-inspector-field-label">
                    {t('settings.themePreviewAuthor')}
                  </span>
                  <span className="theme-preview-inspector-field-value">
                    {t('settings.themePreviewAuthorValue')}
                  </span>
                </div>
                <div className="theme-preview-inspector-field">
                  <span className="theme-preview-inspector-field-label">
                    {t('settings.themePreviewTags')}
                  </span>
                  <span className="theme-preview-inspector-tag">
                    {t('settings.themePreviewTagsValue')}
                  </span>
                </div>
              </div>
              <div className="theme-preview-inspector-actions">
                <Button size="sm" variant="primary">
                  {t('settings.themePreviewPrimary')}
                </Button>
                <Button size="sm" variant="danger">
                  {t('settings.themePreviewDanger')}
                </Button>
              </div>
              <TextField
                aria-label={t('settings.themePreviewInput')}
                label={t('settings.themePreviewInput')}
                onChange={() => undefined}
                readOnly
                value={t('settings.themePreviewInput')}
                wrapperClassName="theme-preview-input"
              />
              <Slider
                aria-label={t('settings.themePreviewSlider')}
                className="theme-preview-slider"
                disabled
                max={100}
                min={0}
                value={60}
              />
            </div>
          </div>
        </div>
      </div>
    </SettingsDisclosure>
    </>
  );
}