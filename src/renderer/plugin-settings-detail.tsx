import { useEffect, useMemo, useState, type ReactNode } from 'react';

import type {
  PluginManagerUiDescriptorContribution,
  PluginManagerPackageSummary,
  SuperPluginManagerApi,
} from '../shared/plugin-manager-api';
import type { PluginUiDescriptor } from '../shared/plugin-ui-descriptor';
import { PluginHostSettingsFields } from './plugin-host-settings-fields';
import { usePluginSettingsPages } from './plugin-settings-pages';
import { PluginIframeViewHost } from './plugin-iframe-view-host';
import { useT } from './i18n';
import { SettingsCard } from './ui/patterns';
import './plugin-settings-254.css';

export type PluginSettingsNavEntry = {
  readonly pluginId: string;
  readonly name: string;
};

export function collectPluginSettingsNavEntries(
  packages: readonly PluginManagerPackageSummary[],
  pagePluginIds: readonly string[],
  pageTitlesByPluginId: ReadonlyMap<string, string>,
): PluginSettingsNavEntry[] {
  const byId = new Map<string, string>();
  for (const item of packages) {
    if (item.status !== 'valid') continue;
    if (item.hasSettingsUi || pagePluginIds.includes(item.pluginId)) {
      byId.set(item.pluginId, item.name);
    }
  }
  for (const pluginId of pagePluginIds) {
    if (!byId.has(pluginId)) {
      byId.set(pluginId, pageTitlesByPluginId.get(pluginId) ?? pluginId);
    }
  }
  return [...byId.entries()]
    .map(([pluginId, name]) => ({ pluginId, name }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function usePluginSettingsNavEntries(
  pluginApi: SuperPluginManagerApi | undefined,
  libraryId: string | undefined,
  refreshKey: string | null,
): PluginSettingsNavEntry[] {
  const [packages, setPackages] = useState<PluginManagerPackageSummary[]>([]);
  const shouldLoad = pluginApi !== undefined;
  const pages = usePluginSettingsPages(pluginApi, libraryId, true, refreshKey);

  useEffect(() => {
    if (!shouldLoad || pluginApi === undefined) return;
    let cancelled = false;
    void pluginApi.request({
      type: 'plugin-manager.list',
      ...(libraryId === undefined ? {} : { libraryId }),
    }).then((response) => {
      if (cancelled || !response.ok || !('packages' in response)) return;
      setPackages(response.packages);
    }).catch(() => {
      if (!cancelled) setPackages([]);
    });
    return () => {
      cancelled = true;
    };
  }, [libraryId, pluginApi, refreshKey, shouldLoad]);

  return useMemo(() => {
    const pageTitles = new Map<string, string>();
    for (const page of pages) {
      if (!pageTitles.has(page.pluginId)) pageTitles.set(page.pluginId, page.title);
    }
    return collectPluginSettingsNavEntries(
      shouldLoad ? packages : [],
      pages.map((page) => page.pluginId),
      pageTitles,
    );
  }, [packages, pages, shouldLoad]);
}

/**
 * 2.5.4: 插件设置详情放在设置中心母版内渲染。
 *
 * - 宿主清单设置与插件自定义 iframe 页都使用 SettingsCard / app-settings-card
 *   作为分组容器，字段控件复用 ui-field 与设置页行样式，不再输出脱离母版的
 *   裸列表或独立卡片。
 * - 插件名称由调用方（设置页标题或插件管理窗口标题）负责，本组件不再重复。
 */
export function PluginSettingsDetailPage({
  pluginApi,
  libraryId,
  pluginId,
  refreshKey,
}: {
  pluginApi: SuperPluginManagerApi | undefined;
  libraryId: string | undefined;
  pluginId: string;
  refreshKey: string | null;
}): ReactNode {
  const t = useT();
  const pages = usePluginSettingsPages(pluginApi, libraryId, true, refreshKey)
    .filter((page) => page.pluginId === pluginId);
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const selectedPageId = pages.some((page) => page.id === activePageId) ? activePageId : null;
  const activePage = pages.find((page) => page.id === selectedPageId) ?? pages[0];
  const [scopes, setScopes] = useState<Array<'user' | 'library'>>([]);
  const [uiDescriptor, setUiDescriptor] = useState<PluginUiDescriptor | undefined>();
  const hasPluginApi = pluginApi !== undefined;

  useEffect(() => {
    if (!hasPluginApi || pluginApi === undefined) return;
    let cancelled = false;
    void pluginApi.listPluginContributions({
      ...(libraryId === undefined ? {} : { libraryId }),
      target: 'ui.descriptor',
    }).then((response) => {
      if (cancelled || !('contributions' in response)) return;
      const contribution = response.contributions.find(
        (item): item is PluginManagerUiDescriptorContribution => (
          item.kind === 'ui-descriptor' && item.pluginId === pluginId
        ),
      );
      setUiDescriptor(contribution?.descriptor);
    }).catch(() => {
      if (!cancelled) setUiDescriptor(undefined);
    });
    return () => {
      cancelled = true;
    };
  }, [hasPluginApi, libraryId, pluginApi, pluginId, refreshKey]);

  useEffect(() => {
    if (!hasPluginApi || pluginApi === undefined) return;
    let cancelled = false;
    void pluginApi.request({
      type: 'plugin-manager.list',
      ...(libraryId === undefined ? {} : { libraryId }),
    }).then((response) => {
      if (cancelled || !response.ok || !('packages' in response)) return;
      const found = new Set<'user' | 'library'>();
      for (const item of response.packages) {
        if (item.pluginId === pluginId && item.status === 'valid' && item.hasSettingsUi) {
          found.add(item.scope);
        }
      }
      setScopes([...found]);
    }).catch(() => {
      if (!cancelled) setScopes([]);
    });
    return () => {
      cancelled = true;
    };
  }, [hasPluginApi, pluginApi, libraryId, pluginId, refreshKey]);

  const showEmpty = !hasPluginApi || (scopes.length === 0 && pages.length === 0);

  return (
    <div className="plugin-settings-detail-page">
      {(hasPluginApi ? scopes : []).map((scope) => (
        <SettingsCard
          className="plugin-settings-detail-card"
          key={`${pluginId}:${scope}`}
        >
          <div className="app-settings-row-copy">
            <strong>
              {scope === 'user'
                ? t('settings.pluginScopeUser')
                : t('settings.pluginScopeLibrary')}
            </strong>
            <span>{t('settings.pluginHostSettingsHint')}</span>
          </div>
          <PluginHostSettingsFields
            api={pluginApi}
            libraryId={libraryId}
            pluginId={pluginId}
            scope={scope}
            uiDescriptor={uiDescriptor}
          />
        </SettingsCard>
      ))}
      {pages.length === 0 ? null : (
        <SettingsCard className="plugin-settings-pages-card">
          <div className="app-settings-row-copy">
            <strong>{t('settings.pluginCustomPagesTitle')}</strong>
            <span>{t('settings.pluginCustomPagesHint')}</span>
          </div>
          {pages.length > 1 ? (
            <div
              aria-label={t('settings.pluginCustomPagesTitle')}
              className="plugin-settings-page-tabs"
              role="tablist"
            >
              {pages.map((page) => (
                <button
                  aria-selected={page.id === activePage?.id}
                  className="compact-action"
                  key={page.id}
                  onClick={() => setActivePageId(page.id)}
                  role="tab"
                  type="button"
                >
                  {page.title}
                </button>
              ))}
            </div>
          ) : null}
          {activePage === undefined ? null : (
            <PluginIframeViewHost
              className="plugin-settings-page-frame"
              libraryId={libraryId}
              pluginApi={pluginApi}
              view={activePage}
            />
          )}
        </SettingsCard>
      )}
      {showEmpty ? (
        <SettingsCard className="plugin-settings-detail-empty">
          <p className="app-settings-empty-hint">{t('settings.pluginSettingsEmpty')}</p>
          <p className="app-settings-help-note">
            {t('settings.pluginSettingsEmptyHint')}
          </p>
        </SettingsCard>
      ) : null}
    </div>
  );
}