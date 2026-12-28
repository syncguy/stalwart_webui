/* SPDX-License-Identifier: AGPL-3.0-only */
/* Calendar-link action regression: production TS/TSX with synthetic state, JSX
 * and JMAP transport. Offline only; not a DOM, real ACL or server URL test. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { gunzipSync } from 'node:zlib';
import ts from 'typescript';
import './lib/offline-guard.mjs';

const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const plain = value => JSON.parse(JSON.stringify(value));
const fatal = () => { throw new Error('Unexpected operation in offline fixture'); };
const locales = { en: json('src/i18n/en.json'), ru: json('src/i18n/ru.json') };
const catalogue = json('src/i18n/schema/webuiRu-current.json');
const manifest = json('scripts/data/webuiRu-1.4.0-schema-manifest.json');

function load(file, imports = {}) {
  const compiled = ts.transpileModule(read(file), { fileName: file, reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } });
  assert.deepEqual((compiled.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error), [], file);
  const exports = {};
  vm.runInNewContext(compiled.outputText, { exports, DOMException, Error, URL, require(name) {
    assert.ok(Object.hasOwn(imports, name), file + ': unexpected import ' + name);
    return imports[name];
  } }, { filename: file, timeout: 5000 });
  return exports;
}

let language = 'en', schema, hash, list, resolved, response, transportError;
let states, cursor, requests, toasts, invalidations;
const id = 'i1', objectName = 'x:CalendarLink', label = 'Fixture calendar';
const item = { id, name: label };
const auth = { activeAccountId: 'A', bookingAccountId: null, maxObjectsInSet: 10 };
const useAuthStore = Object.assign(s => s(auth), { getState: () => auth });
const useSchemaStore = s => s({ schema, schemaHash: hash, viewToSection: { [objectName]: 'Scheduling' } });
const stores = { useAuthStore };
const schemaStore = { useSchemaStore };
const client = {
  resolveAccountId: () => auth.activeAccountId,
  getAccountId: () => auth.activeAccountId,
  jmapQueryAll: fatal,
  async jmapSet(object, params, options) {
    requests.push({ object, params: plain(params), options: plain(options) });
    if (transportError) throw transportError;
    return response;
  },
};
const tr = (key, fallback, args = {}) => {
  const value = key.split('.').reduce((obj, part) => obj?.[part], locales[language]);
  return (value ?? fallback).replace(/{{\s*([^{}]+?)\s*}}/g, (match, part) => String(args[part] ?? match));
};
const i18n = { get language() { return language; }, get resolvedLanguage() { return language; }, t: tr };
const translation = { useTranslation: () => ({ t: tr, i18n }) };
const react = {
  Suspense: 'Suspense', useCallback: fn => fn,
  useState(initial) {
    const index = cursor++;
    if (!Object.hasOwn(states, index)) states[index] = initial;
    return [states[index], next => { states[index] = next; }];
  },
};
const element = (type, props, key) => ({ type, props: props ?? {}, key });
const jsx = { jsx: element, jsxs: element, Fragment: 'Fragment' };
const errors = load('src/services/errors.ts');
const jmapErrors = load('src/lib/jmapErrors.ts', {
  '@/services/errors': errors, '@/i18n': { __esModule: true, default: i18n },
});
const keys = load('src/data/keys.ts');
const fakeQuery = {
  removeQueries: () => {},
  invalidateQueries: async query => { invalidations.push(plain(query.queryKey)); },
};
const mutationLib = {
  useQueryClient: () => fakeQuery,
  useMutation: options => ({ isPending: false, async mutateAsync(variables) {
    try { return await options.mutationFn(variables); }
    finally { await options.onSettled?.(); }
  } }),
};
const mutations = load('src/data/mutations.ts', {
  '@tanstack/react-query': mutationLib, '@/data/keys': keys, '@/extensions/queries': { dependentQueryKeys: () => [] },
  '@/services/jmap/client': client, '@/lib/jmapErrors': jmapErrors, '@/services/errors': errors, '@/stores/authStore': stores,
});
const queryClient = load('src/data/queryClient.ts', {
  '@tanstack/react-query': { QueryClient: class { constructor(options) { this.options = options; } } },
  '@/services/jmap/client': client, '@/services/errors': errors, '@/stores/authStore': stores, '@/data/keys': keys,
});
assert.equal(queryClient.queryClient.options.defaultOptions.mutations.retry, false, 'Mutation retries must remain disabled');
const toast = { toast: notice => toasts.push(plain(notice)) };
const actions = load('src/components/lists/useListActions.ts', {
  react, 'react-i18next': translation, '@/data/mutations': mutations,
  '@/hooks/use-toast': toast, '@/services/jmap/client': client, '@/stores/authStore': stores, '@/lib/jmapErrors': jmapErrors,
});
const resolver = load('src/i18n/webuiRuFlatResolver.ts');
const current = load('src/i18n/webuiRuCurrentText.ts', {
  './schema/webuiRu-current.json': catalogue, './webuiRuFlatResolver': resolver,
});
const schemaText = load('src/hooks/useSchemaText.ts', {
  react, 'react-i18next': translation, '@/i18n/webuiRuCurrentText': current, '@/stores/schemaStore': schemaStore,
});
const recordRights = { recordRights: () => ({ mayUpdate: true, mayDestroy: true, mayReply: false }) };
const extensions = {
  itemActionIsReply: () => false, itemActionVisible: () => true,
  itemActionDialog: () => null, itemActionPrompt: () => null,
};
const schemaResolver = { resolveObject: () => null, getDisplayProperty: () => 'name' };
const listActions = load('src/components/lists/listActions.ts', {
  '@/lib/recordRights': recordRights, '@/extensions/itemActions': extensions,
  '@/lib/schemaResolver': schemaResolver, './listUrlState': { filteredListSearch: fatal },
});
const rowActions = load('src/components/lists/RowActions.tsx', {
  'react/jsx-runtime': jsx, 'react-router-dom': { Link: 'Link' }, 'react-i18next': translation,
  'lucide-react': { Lock: 'Lock', MoreHorizontal: 'MoreHorizontal' },
  '@/components/ui/button': { Button: 'Button' },
  '@/components/ui/dropdown-menu': Object.fromEntries(['DropdownMenu','DropdownMenuContent','DropdownMenuItem','DropdownMenuSeparator','DropdownMenuTrigger'].map(n => [n,n])),
  '@/hooks/useSchemaText': schemaText,
});
const dynamicList = load('src/components/lists/DynamicList.tsx', {
  'react/jsx-runtime': jsx, react, 'react-router-dom': { useNavigate: fatal, useSearchParams: fatal },
  'react-i18next': translation, 'lucide-react': { Loader2: 'Loader2', Plus: 'Plus', Table2: 'Table2' },
  '@/components/ui/button': { Button: 'Button' },
  '@/components/common/ConfirmDialog': { ConfirmDialog: 'ConfirmDialog' },
  '@/components/common/EnterpriseUpsell': { EnterpriseUpsell: 'EnterpriseUpsell' },
  '@/hooks/usePermissions': { useIsCommunity: () => false, usePermissionCheckers: () => ({ hasObjectPermission: () => true }) },
  '@/hooks/useResolvedView': { useResolvedView: () => resolved },
  '@/lib/destroyContents': { withDestroyContentsNotice: s => s }, '@/lib/layout': { layoutViewFor: fatal },
  '@/lib/permissions': { canAccessView: () => true }, '@/lib/schemaResolver': schemaResolver,
  '@/stores/schemaStore': schemaStore, '@/stores/authStore': stores, '@/services/jmap/client': client,
  '@/hooks/useSchemaText': schemaText, '@/extensions/itemActions': extensions,
  '@/extensions/listCells': { hasSeveralOwners: () => false, ownerColumnFor: () => null },
  '@/extensions/listViews': { listViewsFor: () => [], TABLE_VIEW: 'table', DELEGATED_ACCOUNT_PICKER: null },
  '@/features/booking/accountObjects': { BOOKING_ACCOUNT_OBJECTS: new Set() }, '@/lib/utils': { cn: fatal },
  '@/lib/recordRights': recordRights, './FilterBar': { FilterBar: 'FilterBar' }, './ListTable': { ListTable: 'ListTable' },
  './ListStates': { ListError: 'ListError', ListMessage: 'ListMessage', ListSpinner: 'ListSpinner' },
  './DelegationRefusal': { DelegationRefusal: 'DelegationRefusal' }, './refusal': { RefusalReporter: 'RefusalReporter' },
  './MassActionBar': { MassActionBar: 'MassActionBar' }, './Pagination': { Pagination: 'Pagination' },
  './RowActions': rowActions, './SelectionBanner': { SelectionBanner: 'SelectionBanner' },
  './listActions': listActions, './listQuery': { getListFields: () => ({ name: {} }), itemId: row => row.id, itemLabel: row => row.name, sortOptions: () => [] },
  './listUrlState': { hasTableState: fatal, VIEW_PARAM: 'view' },
  './useDynamicList': { useDynamicList: () => ({ items: [item], total: 1, stateKey: 'fixture-list',
    state: { sort: [], anchors: [], filters: [] }, isPlaceholderData: false, isLoading: false, isFetching: false, error: null }) },
  './useListActions': actions,
  './useListSelection': { useListSelection: () => ({ selectedIds: [], pageState: 'none', allMatching: false, deselect: fatal }) },
  '@/hooks/useAccountId': { useDelegatedAccountName: () => null, useFallbackAccountName: () => null },
});

function find(node, predicate) {
  if (Array.isArray(node)) {
    for (const child of node) { const result = find(child, predicate); if (result) return result; }
  } else if (node && typeof node === 'object') {
    if (predicate(node)) return node;
    return find(node.props?.children, predicate);
  }
  return undefined;
}
function reset(reply, error = null) {
  response = reply; transportError = error; states = []; cursor = 0;
  requests = []; toasts = []; invalidations = [];
}
function render() {
  cursor = 0;
  const outer = dynamicList.DynamicList({ viewName: objectName });
  const inner = outer.type(outer.props);
  return inner.type(inner.props);
}
function assertRequest() {
  assert.deepEqual(requests, [{ object: objectName, params: { update: { i1: { regenerate: true } } }, options: { accountId: 'A' } }]);
  assert.ok(invalidations.some(key => JSON.stringify(key) === JSON.stringify(['jmap', objectName, 'list'])), 'List invalidation remains enabled');
}
function assertOutcome(success, failureExpected) {
  const view = render();
  const error = find(view, e => e.type === 'ListError')?.props.message;
  if (success) {
    assert.equal(error, undefined);
    assert.equal(toasts.filter(t => t.variant === 'success').length, 1);
    assert.equal(toasts.find(t => t.variant === 'success').title, tr('list.bulkSuccessUpdate_one','',{ count: 1 }));
  } else {
    assert.ok(error, 'Expected visible error');
    assert.equal(toasts.filter(t => t.variant === 'success').length, 0);
    if (failureExpected) assert.equal(error, failureExpected);
  }
}
let cases = 0;
const passed = [];
const rejected = { type: 'forbidden' };
for (const pin of manifest.schemas) {
  schema = JSON.parse(gunzipSync(Buffer.from(read(pin.fixture).trim(), 'base64')).toString('utf8'));
  hash = pin.schemaHash;
  assert.equal(hash, catalogue.hashes[pin.edition === 'enterprise' ? 'ee' : 'oss']);
  list = schema.lists[objectName];
  assert.ok(list, 'CalendarLink list in ' + pin.edition);
  resolved = { object: { objectName, objectType: { type: 'object' }, permissionPrefix: 'calendarLink' }, list, resolvedSchema: {} };
  const raw = list.itemActions.find(a => a.type === 'setProperty' && a.properties.regenerate === true);
  assert.equal(raw.label, 'Replace Address');
  assert.deepEqual(raw.properties, { regenerate: true });
  const actionKey = 'setProperty:Replace Address';
  const slot = 'list/' + objectName + '/itemAction/' + actionKey + '/label';
  for (const lang of ['en','ru']) {
    language = lang;
    const shown = current.schemaText(hash, lang, slot, raw.label);
    assert.equal(lang === 'en' ? shown : shown !== raw.label, lang === 'en' ? 'Replace Address' : true);
    const forbidden = tr('list.actionFailed', '', { action: shown, reason: tr('jmapErrors.forbidden','') });
    const uncertain = tr('webuiRu.actions.updateNotConfirmed','',{ action: shown });
    const warning = tr('webuiRu.actions.replaceCalendarAddressWarning','');
    assert.ok(warning && uncertain && warning !== uncertain);
    const scenarios = [
      ['confirmed-null', { updated: { i1: null } }, true],
      ['confirmed-object', { updated: { i1: { regenerate: true } } }, true],
      ['confirmed-target-with-extra-id', { updated: { i1: null, i2: null } }, true],
      ['missing-map', {}, false, uncertain],
      ['null-map', { updated: null }, false, uncertain],
      ['empty-map', { updated: {} }, false, uncertain],
      ['other-id', { updated: { i2: null } }, false, uncertain],
      ['inherited-id', { updated: Object.create({ i1: null }) }, false, uncertain],
      ['forbidden', { notUpdated: { i1: rejected } }, false, forbidden],
      ['conflicting-success-and-error', { updated: { i1: null }, notUpdated: { i1: rejected } }, false, forbidden],
      ['malformed-conflict', { updated: { i1: null }, notUpdated: { i1: null } }, false, uncertain],
    ];
    for (const [name, reply, success, expected] of scenarios) {
      reset(reply);
      // Follow the real list -> row menu -> confirmation callback; synthetic JSX
      // structures are inspected without mounting a real DOM.
      const view = render();
      const table = find(view, e => e.type === 'ListTable');
      assert.ok(table?.props.renderRowActions);
      const row = table.props.renderRowActions(item, id, label);
      const rawEntry = row.props.actions.find(a => a.key === actionKey);
      assert.ok(rawEntry);
      assert.equal(rawEntry.action.label, raw.label, 'Raw identity remains unchanged');
      const menu = row.type(row.props);
      const menuItem = find(menu, e => e.type === 'DropdownMenuItem' && e.props.children === shown);
      assert.ok(menuItem, 'Localized action menu label');
      menuItem.props.onSelect();
      assert.equal(requests.length, 0, 'No mutation before confirmation');
      const dialog = find(render(), e => e.type === 'ConfirmDialog');
      assert.equal(dialog.props.open,true);
      assert.equal(dialog.props.confirmLabel,shown);
      assert.ok(dialog.props.description.includes(label) && dialog.props.description.includes(warning), 'Warning and item context');
      await dialog.props.onConfirm();
      assertRequest();
      assertOutcome(success,expected);
      // Assert the Boolean outcome directly as well (UI confirmation handler has
      // no return contract, and an absent error alone would miss false success).
      reset(reply);
      const result = await actions.useListActions(objectName).runItemAction(raw,id,shown);
      assert.equal(result,success, pin.edition + '/' + lang + '/' + name);
      assertRequest();
      assert.equal(toasts.filter(t => t.variant === 'success').length, success ? 1 : 0);
      passed.push({ edition: pin.edition, language: lang, scenario: name });
      cases++;
    }
    reset({}, new Error('Fixture transport failure'));
    assert.equal(await actions.useListActions(objectName).runItemAction(raw,id,shown), false);
    assertRequest();
    assert.equal(toasts.length,0);
    passed.push({ edition: pin.edition, language: lang, scenario: 'transport-failure' });
    cases++;
  }
}
// Preserve accepted Poll reminder notice, successful update outcome, deletion and
// mass-action behavior separately from calendar address regeneration.
language = 'en';
const poll = { type:'setProperty',label:'Remind',properties:{remind:true} };
reset({notUpdated:{i1:{type:'pollAllAnswered'}}});
assert.equal(await actions.useListActions('x:Poll').runItemAction(poll,id,'Remind',undefined,()=>'No reminders needed'),true);
assert.deepEqual(toasts,[{title:'No reminders needed',variant:'destructive'}]);
reset({updated:{i1:{remindedCount:2}}});
assert.equal(await actions.useListActions('x:Poll').runItemAction(poll,id,'Remind',v=>'Reminded '+v.remindedCount),true);
assert.deepEqual(toasts,[{title:'Reminded 2',variant:'success'}]);
reset({destroyed:[id]});
assert.equal(await actions.useListActions(objectName).runItemAction({type:'delete',label:'Delete'},id,'Delete'),true);
assert.equal(toasts[0].variant,'success');
reset({updated:{i1:null}});
assert.equal(await actions.useListActions(objectName).runMassAction({type:'setProperty',properties:{foo:true},label:'Update'}, {ids:[id],allMatching:false,filter:undefined,sort:undefined}),true);
assert.deepEqual(requests,[{object:objectName,params:{update:{i1:{foo:true}}},options:{accountId:'A'}}]);
assert.equal(toasts[0].variant,'success');
assert.equal(cases, passed.length);
const evidence = { status:'CALENDAR_LINK_ACTIONS_OFFLINE_PASS', cases, passed,
  previousControls:['poll-notice','poll-outcome','delete','mass-update'],
  limitations:'Synthetic JSX/state and JMAP transport; DOM, real ACL, URL readback and server behavior NOT TESTED.' };
fs.mkdirSync('.artifacts/webuiRu-current-migration',{recursive:true});
fs.writeFileSync('.artifacts/webuiRu-current-migration/calendar-link-summary.json',JSON.stringify(evidence,null,2)+String.fromCharCode(10));
console.log('PASS 1.4.0 calendar-link '+cases+' EE/OSS × RU/EN cases; actual production menu/confirmation/action code, synthetic JMAP and JSX. Preserved poll notice/outcome, delete and mass update. DOM, real ACL, URL readback and server behavior NOT TESTED.');
