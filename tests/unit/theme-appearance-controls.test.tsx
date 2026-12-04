// @vitest-environment happy-dom
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { LocaleProvider } from '../../src/renderer/i18n';
import {
  AppFontColorPicker,
  ThemeContrastControl,
  ThemeProfilePicker,
} from '../../src/renderer/theme/ThemeAppearanceControls';
import { ThemeColorSettings } from '../../src/renderer/theme/ThemeColorSettings';
import { ThemeProvider } from '../../src/renderer/theme/ThemeProvider';
import {
  CONTRAST_PREFERENCES_KEY,
} from '../../src/renderer/theme/contrast-preferences';
import {
  CUSTOM_THEME_PREF_KEY,
} from '../../src/renderer/theme/custom-theme';
import {
  THEME_PROFILE_PREF_KEY,
} from '../../src/renderer/theme/theme-profiles';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function memoryStorage() {
  const memory = new Map<string, string>();
  return {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
    memory,
  };
}

function click(element: Element | null) {
  if (!element) throw new Error('element not found');
  element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

function setInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('theme appearance controls (2.5.3)', () => {
  let host: HTMLDivElement;
  let root: Root;
  let storage: ReturnType<typeof memoryStorage>;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    storage = memoryStorage();
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  function render(children: ReactNode) {
    act(() => {
      root.render(
        <LocaleProvider initialPreference="zh-CN">
          <ThemeProvider initialPreference="dark" storage={storage}>
            {children}
          </ThemeProvider>
        </LocaleProvider>,
      );
    });
  }

  it('renders a 13-preset dropdown with seed dots and a live preview card', () => {
    render(
      <>
        <ThemeProfilePicker />
        <AppFontColorPicker />
      </>,
    );

    const trigger = host.querySelector<HTMLButtonElement>('.app-settings-theme-preset-trigger');
    // 2.5.5 default preset is Vesper (暮星); no saved profile exists yet.
    expect(trigger?.textContent).toContain('Vesper（暮星）');
    expect(trigger?.querySelectorAll('.app-settings-theme-preset-dot')).toHaveLength(3);
    expect(host.querySelector('.app-settings-theme-preset-preview')).not.toBeNull();

    act(() => click(trigger));
    const options = host.querySelectorAll('.app-settings-theme-preset-option');
    expect(options).toHaveLength(13);
    expect(host.textContent).toContain('Vesper（暮星）');
    expect(
      host.querySelectorAll('.app-settings-theme-preset-option .app-settings-theme-preset-dot'),
    ).toHaveLength(39);

    const superOption = [...options].find((option) =>
      option.textContent?.includes('Super'),
    );
    act(() => click(superOption ?? null));
    expect(host.querySelector('.app-settings-theme-preset-trigger')?.textContent).toContain(
      'Super',
    );
    expect(storage.memory.get(THEME_PROFILE_PREF_KEY)).toContain('"preset":"super"');
  });

  it('contrast control exposes value/level, four quick ticks and persists changes', () => {
    render(<ThemeContrastControl />);

    const value = host.querySelector('.app-settings-theme-contrast-value');
    expect(value?.textContent).toBe('对比度 50 · 标准');

    const ticks = host.querySelectorAll<HTMLButtonElement>('.app-settings-theme-contrast-tick');
    expect(ticks).toHaveLength(4);
    expect([...ticks].map((tick) => tick.textContent)).toEqual([
      '25柔和',
      '50标准',
      '75清晰',
      '100高对比',
    ]);

    act(() => click(ticks[2] ?? null));
    expect(storage.memory.get(CONTRAST_PREFERENCES_KEY)).toBe(
      JSON.stringify({ version: 1, contrast: 75 }),
    );
    expect(host.querySelector('.app-settings-theme-contrast-value')?.textContent).toBe(
      '对比度 75 · 清晰',
    );

    const slider = host.querySelector<HTMLInputElement>('.app-settings-elevation-slider');
    expect(slider?.value).toBe('75');
    act(() => {
      if (!slider) return;
      setInputValue(slider, '20');
    });
    expect(storage.memory.get(CONTRAST_PREFERENCES_KEY)).toBe(
      JSON.stringify({ version: 1, contrast: 20 }),
    );
  });

  it('colour settings expose three seed bars, a folded advanced grid and reset', () => {
    render(<ThemeColorSettings />);

    const disclosure = [...host.querySelectorAll('button')].find(
      (button) => button.textContent === '主题色设置',
    );
    // The three seed bars are the primary colour control and stay visible;
    // the advanced per-token grid lives inside the collapsed section.
    expect(host.querySelectorAll('.app-settings-theme-seed-row')).toHaveLength(3);
    expect(disclosure?.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('.app-settings-custom-theme-grid')).toBeNull();

    act(() => click(disclosure ?? null));
    expect(host.querySelectorAll('.app-settings-theme-seed-row')).toHaveLength(3);
    expect(host.querySelectorAll('.app-settings-custom-theme-row')).toHaveLength(7);
    expect(host.querySelector('.app-settings-theme-seed-hex')?.getAttribute('value')).toMatch(
      /^#[0-9A-F]{6}$/u,
    );

    const backgroundHex = host.querySelector<HTMLInputElement>(
      '.app-settings-theme-seed-row .app-settings-theme-seed-hex',
    );
    // Vesper dark is the 2.5.5 default, so its background is the seed root.
    expect(backgroundHex?.value).toBe('#101010');
    act(() => {
      if (backgroundHex) setInputValue(backgroundHex, '#101820');
    });
    expect(storage.memory.get(CUSTOM_THEME_PREF_KEY)).toContain('"#101820"');

    // The foreground seed feeds the primary ink slot and stays editable too.
    const seedInputs = host.querySelectorAll<HTMLInputElement>(
      '.app-settings-theme-seed-hex',
    );
    act(() => {
      if (seedInputs[1]) setInputValue(seedInputs[1], '#E0E0E0');
    });
    expect(storage.memory.get(CUSTOM_THEME_PREF_KEY)).toContain('"#e0e0e0"');

    const reset = [...host.querySelectorAll('button')].find(
      (button) => button.textContent === '清除颜色',
    );
    act(() => click(reset ?? null));
    expect(storage.memory.has(CUSTOM_THEME_PREF_KEY)).toBe(false);
  });
});