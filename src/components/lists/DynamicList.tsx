/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs LLC <hello@stalw.art>
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-SEL
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EnterpriseUpsell } from '@/components/common/EnterpriseUpsell';
import { useIsCommunity, usePermissionCheckers } from '@/hooks/usePermissions';
import { useResolvedView } from '@/hooks/useResolvedView';
import { withDestroyContentsNotice } from '@/lib/destroyContents';
import { layoutViewFor } from '@/lib/layout';
import { canAccessView } from '@/lib/permissions';
import { getDisplayProperty } from '@/lib/schemaResolver';
import { useSchemaStore } from '@/stores/schemaStore';
import { useAuthStore } from '@/stores/authStore';
import { resolveAccountId } from '@/services/jmap/client';
import { useSchemaText, useSchemaActionName } from '@/hooks/useSchemaText';
import type { List, Schema } from '@/types/schema';
import type { ResolvedView } from '@/lib/schemaResolver';

import { FilterBar } from './FilterBar';
import { ListTable } from './ListTable';
import { ListError, ListMessage, ListSpinner } from './ListStates';
import { MassActionBar, type RunnableMassAction } from './MassActionBar';
import { Pagination } from './Pagination';
import { RowActions } from './RowActions';
import { SelectionBanner } from './SelectionBanner';
import { itemActionHref, resolveItemActions, resolveMassActions, type ResolvedItemAction } from './listActions';
import { getListFields, itemId, itemLabel } from './listQuery';
import { useDynamicList } from './useDynamicList';
import { useListActions } from './useListActions';
import { useListSelection } from './useListSelection';

interface PendingConfirm {
  scope: string;
  title: string;
  description: string;
  confirmLabel: string;
  destructive: boolean;
  onConfirm: () => Promise<unknown>;
}

interface DynamicListProps {
  viewName: string;
}

export function DynamicList({ viewName }: DynamicListProps) {
  const { t } = useTranslation();
  const schema = useSchemaStore((s) => s.schema);
  const resolved = useResolvedView(viewName);
  const activeAccountId = useAuthStore((s) => s.activeAccountId);
  const accountId = useAuthStore((s) => (resolved ? resolveAccountId(resolved.object.objectName, s) : null));

  if (!schema) return <ListSpinner />;
  if (!resolved) return <ListMessage>{t('errors.viewNotFound', 'View not found')}</ListMessage>;
  if (!resolved.list)
    return <ListMessage>{t('list.noListConfigured', 'This view has no list configured.')}</ListMessage>;

  if (!accountId) return <ListSpinner />;

  // A different account/type/view must never inherit row selection or a dialog.
  return (
    <DynamicListView
      key={JSON.stringify([viewName, resolved.object.objectName, activeAccountId, accountId])}
      viewName={viewName}
      schema={schema}
      resolved={resolved}
      list={resolved.list}
      accountId={accountId}
      activeAccountId={activeAccountId}
    />
  );
}

interface DynamicListViewProps {
  viewName: string;
  schema: Schema;
  resolved: ResolvedView;
  list: List;
  accountId: string;
  activeAccountId: string | null;
}

function DynamicListView({ viewName, schema, resolved, list, accountId, activeAccountId }: DynamicListViewProps) {
  const { t } = useTranslation();
  const display = useSchemaText();
  const actionNameFor = useSchemaActionName();
  const navigate = useNavigate();
  const viewToSection = useSchemaStore((s) => s.viewToSection);
  const checkers = usePermissionCheckers();
  const isCommunity = useIsCommunity();
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);

  const obj = resolved.object;
  const objectName = obj.objectName;
  // A view can have its own list schema (e.g. Account/User vs Account/Group).
  // This key affects only displayed translations, never JMAP object or list identity.
  const listKey = Object.hasOwn(schema.lists, viewName) ? viewName : objectName;
  const title = display(`list/${listKey}/title`, list.title);
  const subtitle = display(`list/${listKey}/subtitle`, list.subtitle);
  const singularName = display(`list/${listKey}/singular`, list.singularName);
  const actionName = actionNameFor(`list/${listKey}/singular`, list.singularName);
  const createCaption = display(`webuiRu.createAction.button/${listKey}`, list.singularName);
  const fields = getListFields(resolved.resolvedSchema);
  const labelProperty = getDisplayProperty(schema, viewName);
  const listState = useDynamicList(objectName, list, accountId, labelProperty in fields ? labelProperty : undefined);
  const actions = useListActions(objectName, accountId, activeAccountId);
  const { items, total, state } = listState;
  const pageIds = (listState.isPlaceholderData ? [] : items).flatMap((item) => {
    const id = itemId(item);
    return id ? [id] : [];
  });
  const selection = useListSelection(listState.stateKey, pageIds);
  // A filter/sort/page change also invalidates an outstanding confirmation.
  if (confirm && confirm.scope !== listState.stateKey) setConfirm(null);

  const section = viewToSection[viewName];

  const isObject = obj.objectType.type === 'object';
  const canCreate = isObject && checkers.hasObjectPermission(obj.permissionPrefix, 'Create');
  const massActions = resolveMassActions(
    list.massActions,
    { isObject, permissionPrefix: obj.permissionPrefix },
    checkers,
    t('list.delete', 'Delete'),
  );
  const itemActions = resolveItemActions(schema, list.itemActions, obj.permissionPrefix, {
    hasObjectPermission: checkers.hasObjectPermission,
    isCommunity,
  });
  const visibleFilters = (list.filters ?? []).filter(
    (f) => f.type !== 'objectId' || canAccessView(schema, f.objectName, 'Get', checkers),
  );

  // Only translate this exact server-provided description for the Logs view.
  // The hook checks the raw JMAP error; all other diagnostics keep the general formatter.
  const listError = listKey === 'x:Log' && listState.webuiRuNoLogTracers
    ? t('webuiRu.logs.noTracersConfigured', 'No log tracers configured on the server')
    : listState.error;

  const busy = listState.isFetching || actions.pending;
  const selectedCount = selection.allMatching ? (total ?? selection.selectedIds.length) : selection.selectedIds.length;
  const pluralName = display(`list/${listKey}/plural`, list.pluralName);
  const nameFor = (count: number) => (count === 1 ? singularName : pluralName);

  const confirmMassAction = (action: RunnableMassAction, actionKey: string) => {
    if (listState.isPlaceholderData) return;
    const displayActionLabel = display(`list/${listKey}/massAction/${actionKey}/label`, action.label);
    const count = selectedCount;
    const name = nameFor(count);
    const allMatching = selection.allMatching;
    const target = {
      ids: [...selection.selectedIds],
      allMatching,
      filter: listState.jmapFilter,
      sort: listState.jmapSort,
    };
    const run = async () => {
      const ok = await actions.runMassAction(action, target);
      if (ok) selection.clear();
    };
    if (action.type === 'delete') {
      setConfirm({
        scope: listState.stateKey,
        title: allMatching
          ? t('list.deleteAllMatchingTitle', 'Delete all matching {{name}}', { name: pluralName })
          : t('list.deleteManyTitle', 'Delete {{count}} {{name}}', { count, name }),
        description: withDestroyContentsNotice(
          allMatching
            ? t(
                'list.deleteAllMatchingDescription',
                'Are you sure you want to delete ALL {{name}} matching the current filters? This action cannot be undone.',
                { name: pluralName },
              )
            : t(
                'list.deleteManyDescription',
                'Are you sure you want to delete {{count}} {{name}}? This action cannot be undone.',
                {
                  count,
                  name,
                },
              ),
          objectName,
        ),
        confirmLabel: t('list.deleteAll', 'Delete all'),
        destructive: true,
        onConfirm: run,
      });
      return;
    }
    setConfirm({
      scope: listState.stateKey,
      title: t('list.confirmTitle', 'Confirm Action'),
      description: t('list.confirmMassDescription', 'Apply "{{action}}" to {{count}} {{name}}?', {
        action: displayActionLabel,
        count,
        name,
      }),
      confirmLabel: displayActionLabel,
      destructive: false,
      onConfirm: run,
    });
  };

  const confirmItemAction = (entry: Extract<ResolvedItemAction, { kind: 'mutation' }>, id: string, label: string) => {
    if (listState.isPlaceholderData) return;
    const { action } = entry;
    const displayActionLabel = display(`list/${listKey}/itemAction/${entry.key}/label`, action.label);
    const run = async () => {
      const ok = await actions.runItemAction(action, id);
      if (ok && action.type === 'delete') selection.deselect(id);
    };
    if (action.type === 'delete') {
      setConfirm({
        scope: listState.stateKey,
        title: t('list.deleteItemTitle', 'Delete {{name}}?', { name: singularName }),
        description: withDestroyContentsNotice(
          t('list.deleteItemDescription', 'Are you sure you want to delete {{label}}? This action cannot be undone.', {
            label,
          }),
          objectName,
        ),
        confirmLabel: t('list.delete', 'Delete'),
        destructive: true,
        onConfirm: run,
      });
      return;
    }
    setConfirm({
      scope: listState.stateKey,
      title: t('list.confirmTitle', 'Confirm Action'),
      description: t('list.confirmItemDescription', 'Apply "{{action}}" to {{label}}?', {
        action: displayActionLabel,
        label,
      }),
      confirmLabel: displayActionLabel,
      destructive: false,
      onConfirm: run,
    });
  };

  const sectionFor = (name: string) => viewToSection[name];
  const viewFor = (name: string) => layoutViewFor(schema, viewToSection, name, viewName);

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-end justify-between gap-4 px-1 pb-1 pt-3">
        <div className="min-w-0">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {canCreate && section && (
          <Button onClick={() => navigate(`/${section}/${viewName}/new`)}>
            <Plus aria-hidden />
            {createCaption !== list.singularName ? createCaption : actionName === null ? t('common.create', 'Create') : t('list.create', 'Create {{name}}', { name: actionName })}
          </Button>
        )}
      </div>

      {listError && <ListError message={listError} onRetry={listState.refetch} />}
      {actions.error && <ListError message={actions.error} onDismiss={actions.clearError} />}

      <section className="tile relative overflow-hidden">
        {visibleFilters.length > 0 && (
          <FilterBar
            listKey={listKey}
            schema={schema}
            filters={visibleFilters}
            applied={state.filters}
            isXPrefixed={objectName.startsWith('x:')}
            disabled={listState.isFetching}
            onApply={listState.applyFilters}
            onReset={listState.resetFilters}
          />
        )}

        {massActions.length > 0 && selection.pageState === 'all' && (
          <SelectionBanner
            allMatching={selection.allMatching}
            pageCount={selection.selectedIds.length}
            total={total}
            pluralName={display(`list/${listKey}/plural`, list.pluralName)}
            onSelectAllMatching={selection.selectAllMatching}
            onClear={selection.clear}
          />
        )}

        <ListTable
          listKey={listKey}
          caption={title}
          columns={list.columns}
          fields={fields}
          items={items}
          schema={schema}
          objectName={objectName}
          sort={state.sort}
          sortable={new Set(list.sort ?? [])}
          onSort={listState.toggleSort}
          selection={massActions.length > 0 && !listState.isPlaceholderData ? selection : null}
          rowHref={(id) => (section ? `/${section}/${viewName}/${id}` : null)}
          rowLabel={(item) => itemLabel(item, labelProperty)}
          renderRowActions={
            itemActions.length > 0 && !listState.isPlaceholderData
              ? (_item, id, label) => (
                  <RowActions
                    listKey={listKey}
                    actions={itemActions}
                    label={label}
                    hrefFor={(action) => itemActionHref(action, id, sectionFor, section, viewFor)}
                    onMutation={(entry) => confirmItemAction(entry, id, label)}
                    onLocked={() => setUpsellOpen(true)}
                    disabled={actions.pending}
                  />
                )
              : null
          }
          loading={listState.isLoading}
          busy={busy}
        />

        {(items.length > 0 || state.anchors.length > 0) && (
          <Pagination
            range={listState.range}
            total={total}
            count={items.length}
            pluralName={list.pluralName}
            disabled={listState.isFetching}
            onPrev={listState.prevPage}
            onNext={listState.nextPage}
          />
        )}

        {busy && items.length > 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-card/50" aria-hidden>
            <Loader2 className="h-6 w-6 animate-spin text-brand-text" />
          </div>
        )}
      </section>

      {massActions.length > 0 && selectedCount > 0 && (
        <MassActionBar
          actions={massActions}
          listKey={listKey}
          count={selectedCount}
          disabled={actions.pending}
          onSelect={confirmMassAction}
          onClear={selection.clear}
        />
      )}

      <ConfirmDialog
        open={confirm !== null && confirm.scope === listState.stateKey}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={confirm?.title ?? ''}
        description={confirm?.description}
        confirmLabel={confirm?.confirmLabel}
        variant={confirm?.destructive ? 'destructive' : 'default'}
        onConfirm={() => confirm?.onConfirm()}
      />

      <EnterpriseUpsell open={upsellOpen} onClose={() => setUpsellOpen(false)} />
    </div>
  );
}
