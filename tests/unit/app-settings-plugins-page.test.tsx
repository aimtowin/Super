// @vitest-environment happy-dom

import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { APP_SETTINGS_CATEGORIES } from '../../src/renderer/app-settings-sections';
import { AppSettingsNavigation } from '../../src/renderer/AppSettingsNavigation';
import { PluginsSettingsPage } from '../../src/renderer/AppSettingsPages';
import { LocaleProvider } from '../../src/renderer/i18n/LocaleProvider';
import { catalogs } from '../../src/renderer/i18n/catalogs';
import { lookupMessage } from '../../src/renderer/i18n/types';

const storage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

function renderZh(node: ReactNode): string {
  return renderToStaticMarkup(
    createElement(LocaleProvider, {
      children: node,
      initialPreference: 'zh-CN',
      storage,
    }),
  );
}

describe('2.5.4 plugin settings category', () => {
  it('exposes plugins as a first-class settings category', () => {
    const plugins = APP_SETTINGS_CATEGORIES.find((category) => category.id === 'plugins');
    expect(plugins).toBeDefined();
    expect(plugins?.icon).toBe('box');
    expect(plugins?.labelKey).toBe('settings.categoryPlugins');
    expect(APP_SETTINGS_CATEGORIES.at(-1)?.id).toBe('plugins');
    expect(lookupMessage(catalogs['zh-CN'], 'settings.categoryPlugins')).toBe('插件');
    expect(lookupMessage(catalogs['zh-CN'], 'ribbon.extensionsManager')).toBe('插件管理');
  });

  it('renamed every user-facing 拓展 string in the zh-CN catalog to 插件', () => {
    expect(JSON.stringify(catalogs['zh-CN'])).not.toContain('拓展');
  });

  it('renders the plugin category tab and drops the old bottom plugin-settings group', () => {
    const html = renderZh(
      createElement(AppSettingsNavigation, {
        activeCategory: 'plugins',
        onSelectCategory: () => undefined,
      }),
    );
    expect(html).toContain('id="app-settings-tab-plugins"');
    expect(html).toContain('aria-controls="app-settings-page-plugins"');
    expect(html).toContain('插件');
    expect(html).not.toContain('app-settings-nav-plugin-settings-toggle');
    expect(html).not.toContain('app-settings-nav-plugin-settings-item');
  });

  it('shows the empty plugin-settings state with a disabled manager entry when unwired', () => {
    const html = renderZh(
      createElement(PluginsSettingsPage, {
        entries: [],
        onOpenPluginSettings: () => undefined,
      }),
    );
    expect(html).toContain('暂无可用的插件设置');
    expect(html).toContain('打开插件管理');
    expect(html).toContain('disabled');
  });

  it('lists installed plugins that expose settings and enables the manager entry', () => {
    const html = renderZh(
      createElement(PluginsSettingsPage, {
        entries: [
          { pluginId: 'com.example.alpha', name: 'Alpha Plugin' },
          { pluginId: 'com.example.beta', name: 'Beta Plugin' },
        ],
        onOpenPluginManager: () => undefined,
        onOpenPluginSettings: () => undefined,
      }),
    );
    expect(html).toContain('Alpha Plugin');
    expect(html).toContain('com.example.alpha');
    expect(html).toContain('Beta Plugin');
    expect(html).toContain('有设置页的插件');
    expect(html).not.toContain('暂无可用的插件设置');
    expect(html).not.toContain('disabled');
  });
});