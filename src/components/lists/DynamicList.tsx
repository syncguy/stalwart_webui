/*
 * SPDX-FileCopyrightText: 2020 Stalwart Labs LLC <hello@stalw.art>
 *
 * SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-SEL
 */

import { Suspense, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loader2, Plus, Table2 } from 'lucide-react';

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
import { itemActionDialog, itemActionPrompt } from '@/extensions/itemActions';
import { hasSeveralOwners, ownerColumnFor } from '@/extensions/listCells';
import { DELEGATED_ACCOUNT_PICKER, listViewsFor, TABLE_VIEW } from '@/extensions/listViews';
import { BOOKING_ACCOUNT_OBJECTS } from '@/features/booking/accountObjects';
import { cn } from '@/lib/utils';
import { recordRights } from '@/lib/recordRights';
import type { ItemActionDialog, ListViewDefinition } from '@/extensions/types';
import type { List, Schema } from '@/types/schema';
import type { ResolvedView } from '@/lib/schemaResolver';

import { FilterBar } from './FilterBar';
import { ListTable } from './ListTable';
import { ListError, ListMessage, ListSpinner } from './ListStates';
import { DelegationRefusal } from './DelegationRefusal';
import { RefusalReporter } from './refusal';
import { MassActionBar, type RunnableMassAction } from './MassActionBar';
import { Pagination } from './Pagination';
import { RowActions } from './RowActions';
import { SelectionBanner } from './SelectionBanner';
import {
  actionTargets,
  itemActionHref,
  resolveItemActions,
  resolveMassActions,
  visibleItemActions,
  type ResolvedItemAction,
} from './listActions';
import { getListFields, itemId, itemLabel, sortOptions } from './listQuery';
import { hasTableState, VIEW_PARAM } from './listUrlState';
import { useDynamicList } from './useDynamicList';
import { useListActions } from './useListActions';
import { useListSelection } from './useListSelection';
import { useDelegatedAccountName, useFallbackAccountName } from '@/hooks/useAccountId';

interface PendingConfirm {
  scope: string;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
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
  const activeAccountId = useAuthStore((state) => state.activeAccountId);
  const bookingAccountId = useAuthStore((state) => state.bookingAccountId);
  const accountId = useAuthStore((state) => resolved ? resolveAccountId(resolved.object.objectName, state) : null);

  if (!schema) return <ListSpinner />;
  if (!resolved) return <ListMessage>{t('errors.viewNotFound', 'View not found')}</ListMessage>;
  if (!resolved.list)
    return <ListMessage>{t('list.noListConfigured', 'This view has no list configured.')}</ListMessage>;

  if (!accountId) return <ListSpinner />;
  return <AccountScopedList key={JSON.stringify([viewName, resolved.object.objectName, activeAccountId, bookingAccountId, accountId])} viewName={viewName} schema={schema} resolved={resolved} list={resolved.list} accountId={accountId} />;
}

interface AccountContext {
  ownAccount: string | null;
}

function AccountScopedList(props: Omit<DynamicListViewProps, 'account'>) {
  const ownAccount = useFallbackAccountName(props.resolved.object.objectName);
  const account = { ownAccount };
  const views = listViewsFor(props.viewName, props.resolved.object.objectName);
  if (views.length === 0) return <DynamicListView {...props} account={account} />;
  return <SwitchableList {...props} account={account} views={views} />;
}

interface DynamicListViewProps {
  viewName: string;
  schema: Schema;
  resolved: ResolvedView;
  list: List;
  account: AccountContext;
  accountId: string;
  switcher?: ReactNode;
}

function SwitchableList({ views, ...props }: DynamicListViewProps & { views: ListViewDefinition[] }) {
  const [params, setParams] = useSearchParams();
  const [refused, setRefused] = useState(false);
  const requested = params.get(VIEW_PARAM);
  const current =
    requested === TABLE_VIEW || (requested === null && hasTableState(params))
      ? null
      : (views.find((view) => view.key === requested) ?? views[0] ?? null);
  const select = (key: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set(VIEW_PARAM, key);
      return next;
    });
  const switcher = <ListViewSwitcher views={views} current={current?.key ?? TABLE_VIEW} onSelect={select} />;
  if (!current) return <DynamicListView {...props} switcher={switcher} />;
  const View = current.component;
  return (
    <div className="space-y-3.5">
      <ListHeader
        viewName={props.viewName}
        resolved={props.resolved}
        list={props.list}
        account={props.account}
        extra={switcher}
        createBlocked={refused}
      />
      <RefusalReporter value={setRefused}>
        <Suspense fallback={<ListSpinner />}>
          <View viewName={props.viewName} schema={props.schema} resolved={props.resolved} list={props.list} />
        </Suspense>
      </RefusalReporter>
    </div>
  );
}

function ListViewSwitcher({
  views,
  current,
  onSelect,
}: {
  views: ListViewDefinition[];
  current: string;
  onSelect: (key: string) => void;
}) {
  const { t } = useTranslation();
  const entries = [
    ...views.map((view) => ({ key: view.key, label: view.label(t), Icon: view.icon })),
    { key: TABLE_VIEW, label: t('list.viewTable', 'Table'), Icon: Table2 },
  ];
  return (
    <div
      role="group"
      aria-label={t('list.viewSwitcher', 'View')}
      className="inline-flex gap-0.5 rounded-full bg-muted p-1"
    >
      {entries.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          aria-pressed={current === key}
          onClick={() => onSelect(key)}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
            current === key && 'bg-card text-foreground shadow-tile',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}

function fullyManaged(item: Readonly<Record<string, unknown>>): boolean {
  const rights = recordRights(item);
  return rights.mayUpdate && rights.mayDestroy;
}

function OwnAccountNote({ name }: { name: string }) {
  const { t } = useTranslation();
  return (
    <p className="mt-1 text-sm text-muted-foreground" role="note" data-slot="own-account-note">
      {t(
        'list.ownAccountNote',
        'The selected account does not share these settings with you, so this page shows your own account ({{name}}).',
        { name },
      )}
    </p>
  );
}

function ListHeader({
  viewName,
  resolved,
  list,
  account,
  extra,
  createBlocked = false,
}: {
  viewName: string;
  resolved: ResolvedView;
  list: List;
  account: AccountContext;
  extra?: ReactNode;
  createBlocked?: boolean;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const viewToSection = useSchemaStore((s) => s.viewToSection);
  const checkers = usePermissionCheckers();
  const section = viewToSection[viewName];
  const obj = resolved.object;
  const { ownAccount } = account;
  const schema = useSchemaStore((state) => state.schema);
  const display = useSchemaText();
  const actionNameFor = useSchemaActionName();
  const listKey = schema && Object.hasOwn(schema.lists, viewName) ? viewName : obj.objectName;
  const title = display(`list/${listKey}/title`, list.title);
  const subtitle = display(`list/${listKey}/subtitle`, list.subtitle);
  const actionName = actionNameFor(`list/${listKey}/singular`, list.singularName);
  const createCaption = display(`webuiRu.createAction.button/${listKey}`, list.singularName);
  const AccountPicker = BOOKING_ACCOUNT_OBJECTS.has(obj.objectName) ? DELEGATED_ACCOUNT_PICKER : null;
  const canCreate =
    !createBlocked && obj.objectType.type === 'object' && checkers.hasObjectPermission(obj.permissionPrefix, 'Create');
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 px-1 pb-1 pt-3">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        {ownAccount && <OwnAccountNote name={ownAccount} />}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {AccountPicker && (
          <Suspense fallback={null}>
            <AccountPicker />
          </Suspense>
        )}
        {extra}
        {canCreate && section && (
          <Button onClick={() => navigate(`/${section}/${viewName}/new`)}>
            <Plus aria-hidden />
            {createCaption !== list.singularName ? createCaption : actionName === null ? t('common.create', 'Create') : t('list.create', 'Create {{name}}', { name: actionName })}
          </Button>
        )}
      </div>
    </div>
  );
}

function DynamicListView({ viewName, schema, resolved, list, account, accountId, switcher }: DynamicListViewProps) {
  const { t } = useTranslation();
  const display = useSchemaText();
  const delegatedName = useDelegatedAccountName(resolved.object.objectName);
  const viewToSection = useSchemaStore((s) => s.viewToSection);
  const checkers = usePermissionCheckers();
  const isCommunity = useIsCommunity();
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const [actionDialog, setActionDialog] = useState<{
    scope: string;
    dialog: ItemActionDialog;
    row: Readonly<Record<string, unknown>>;
  } | null>(null);

  const obj = resolved.object;
  const objectName = obj.objectName;
  const listKey = Object.hasOwn(schema.lists, viewName) ? viewName : objectName;
  const title = display(`list/${listKey}/title`, list.title);
  const singularName = display(`list/${listKey}/singular`, list.singularName);
  const pluralName = display(`list/${listKey}/plural`, list.pluralName);
  const fields = getListFields(resolved.resolvedSchema);
  const labelProperty = getDisplayProperty(schema, viewName);
  const listState = useDynamicList(objectName, list, labelProperty in fields ? labelProperty : undefined, accountId);
  const actions = useListActions(objectName);
  const { items, total, state } = listState;
  const pageIds = (listState.isPlaceholderData ? [] : items).flatMap((item) => {
    const id = itemId(item);
    return id && fullyManaged(item) ? [id] : [];
  });
  const restricted = items.some((item) => !fullyManaged(item));
  const selection = useListSelection(listState.stateKey, pageIds);
  if (confirm && confirm.scope !== listState.stateKey) setConfirm(null);
  if (actionDialog && actionDialog.scope !== listState.stateKey) setActionDialog(null);
  const owner = ownerColumnFor(schema, objectName);
  const columns =
    owner && hasSeveralOwners(owner, items) && !list.columns.some((col) => col.name === owner.property)
      ? [...list.columns, { name: owner.property, label: owner.label(t) }]
      : list.columns;

  const section = viewToSection[viewName];

  const isObject = obj.objectType.type === 'object';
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

  const busy = listState.isFetching || actions.pending;
  const selectedCount = selection.allMatching ? (total ?? selection.selectedIds.length) : selection.selectedIds.length;
  const nameFor = (count: number) => (count === 1 ? singularName : pluralName);
  const listError = listKey === 'x:Log' && listState.webuiRuNoLogTracers
    ? t('webuiRu.logs.noTracersConfigured', 'No log tracers configured on the server') : listState.error;

  const confirmMassAction = (action: RunnableMassAction, actionKey: string) => {
    if (listState.isPlaceholderData || !selectedCount || (selection.allMatching && restricted)) return;
    const displayActionLabel = display(`list/${listKey}/massAction/${actionKey}/label`, action.label);
    const count = selectedCount;
    const name = nameFor(count);
    const allMatching = selection.allMatching;
    const target = {
      ids: [...selection.selectedIds], allMatching, filter: listState.jmapFilter, sort: listState.jmapSort,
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
      const ok = await actions.runItemAction(action, id, displayActionLabel);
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
    const prompt = itemActionPrompt(objectName, actionTargets(entry));
    setConfirm({
        scope: listState.stateKey,
      title: prompt ? prompt.title(t) : t('list.confirmTitle', 'Confirm Action'),
      cancelLabel: prompt ? t('list.goBack', 'Go back') : undefined,
      description: prompt
        ? prompt.describe(t)
        : t('list.confirmItemDescription', 'Apply "{{action}}" to {{label}}?', { action: displayActionLabel, label }) +
          (objectName === 'x:CalendarLink' && action.properties.regenerate === true
            ? ' ' + t(
              'webuiRu.actions.replaceCalendarAddressWarning',
              'The old calendar address will stop working. Anyone using it must use the new address.',
            )
            : ''),
      confirmLabel: displayActionLabel,
      destructive: false,
      onConfirm: async () => {
        await actions.runItemAction(
          action,
          id,
          displayActionLabel,
          prompt ? (updated) => prompt.outcome(updated, t) : undefined,
          prompt?.notice ? (failure) => prompt.notice?.(failure, t) ?? null : undefined,
        );
      },
    });
  };

  const sectionFor = (name: string) => viewToSection[name];
  const viewFor = (name: string) => layoutViewFor(schema, viewToSection, name, viewName);

  return (
    <div className="space-y-3.5">
      <ListHeader
        viewName={viewName}
        resolved={resolved}
        list={list}
        account={account}
        extra={switcher}
        createBlocked={listState.refused}
      />

      {listError &&
        (delegatedName && listState.refused ? (
          <DelegationRefusal name={delegatedName} />
        ) : (
          <ListError message={listError} onRetry={listState.refetch} />
        ))}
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

        {massActions.length > 0 && selection.pageState === 'all' && !restricted && (
          <SelectionBanner
            allMatching={selection.allMatching}
            pageCount={selection.selectedIds.length}
            total={total}
            pluralName={pluralName}
            onSelectAllMatching={selection.selectAllMatching}
            onClear={selection.clear}
          />
        )}

        <ListTable
          listKey={listKey}
          caption={title}
          columns={columns}
          fields={fields}
          items={items}
          schema={schema}
          objectName={objectName}
          sort={state.sort}
          sortable={new Set(list.sort ?? [])}
          sortOptions={sortOptions(list.sort ?? [], columns, schema.forms[objectName]).map((option) => ({ ...option, label: columns.some((column) => column.name === option.field) ? display(`list/${listKey}/column/${option.field}`, option.label) : option.label }))}
          onSort={listState.toggleSort}
          onSortChange={listState.setSort}
          selection={massActions.length > 0 && !listState.isPlaceholderData ? selection : null}
          rowSelectable={fullyManaged}
          rowHref={(id) => (section ? `/${section}/${viewName}/${id}` : null)}
          rowLabel={(item) => itemLabel(item, labelProperty)}
          renderRowActions={
            itemActions.length > 0 && !listState.isPlaceholderData
              ? (item, id, label) => {
                  const rowActions = visibleItemActions(itemActions, objectName, item);
                  if (rowActions.length === 0) return null;
                  return (
                    <RowActions
                      listKey={listKey}
                      actions={rowActions}
                      label={label}
                      hrefFor={(action) => itemActionHref(action, id, sectionFor, section, viewFor)}
                      onMutation={(entry) => {
                        const dialog = itemActionDialog(objectName, actionTargets(entry));
                        if (dialog) setActionDialog({ scope: listState.stateKey, dialog, row: item });
                        else confirmItemAction(entry, id, label);
                      }}
                      onLocked={() => setUpsellOpen(true)}
                      disabled={actions.pending}
                    />
                  );
                }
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
            pluralName={pluralName}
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
          listKey={listKey}
          actions={massActions}
          count={selectedCount}
          disabled={actions.pending}
          onSelect={confirmMassAction}
          onClear={selection.clear}
        />
      )}

      <ConfirmDialog
        open={confirm !== null && confirm.scope === listState.stateKey && !listState.isPlaceholderData}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={confirm?.title ?? ''}
        description={confirm?.description}
        confirmLabel={confirm?.confirmLabel}
        cancelLabel={confirm?.cancelLabel}
        cancelVariant={confirm?.cancelLabel ? 'ghost' : undefined}
        variant={confirm?.destructive ? 'destructive' : 'default'}
        onConfirm={() => confirm?.scope === listState.stateKey && !listState.isPlaceholderData ? confirm.onConfirm() : undefined}
      />

      {actionDialog && actionDialog.scope === listState.stateKey && !listState.isPlaceholderData && <actionDialog.dialog.component row={actionDialog.row} onClose={() => setActionDialog(null)} />}

      <EnterpriseUpsell open={upsellOpen} onClose={() => setUpsellOpen(false)} />
    </div>
  );
}
