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
  const source = read(file).replaceAll('import.meta.env.DEV', 'false').replaceAll('import.meta.env.VITE_ACCESS_TOKEN', 'undefined');
  const compiled = ts.transpileModule(source, { fileName: file, reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } });
  assert.deepEqual((compiled.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error), [], file);
  const exports = {};
  vm.runInNewContext(compiled.outputText, { exports, DOMException, Error, URL, performance, require(name) {
    assert.ok(Object.hasOwn(imports, name), file + ': unexpected import ' + name);
    return imports[name];
  } }, { filename: file, timeout: 5000 });
  return exports;
}

let language = 'en', edition, schema, hash, list, resolved, response, transportError, responseEnvelope, gate;
let states, cursor, requests, toasts, invalidations, stateWrites, granted, item;
const id = 'i1', objectName = 'x:CalendarLink', label = 'Fixture calendar';
const accountRecords = { A: { name:'Fixture A', isPersonal:true, hasManagement:true }, B: { name:'Fixture B', isPersonal:true, hasManagement:true } };
// Execute production auth transitions, with an isolated in-memory store instead
// of browser persistence. Actual source resolves management and booking accounts.
const stores = load('src/stores/authStore.ts', {
  zustand: { create: () => initialize => {
    let state;
    const get = () => state;
    const set = patch => { state = { ...state, ...patch }; };
    state = initialize(set,get);
    return Object.assign(selector => selector(state), { getState:get });
  } },
  'zustand/middleware': { persist: initialize => initialize },
});
const { useAuthStore } = stores;
const getSchemaState = () => ({ schema, schemaHash: hash, viewToSection: { [objectName]: 'Scheduling' } });
const useSchemaStore = Object.assign(selector => selector(getSchemaState()), { getState:getSchemaState });
const schemaStore = { useSchemaStore };
const schemaResolver = load('src/lib/schemaResolver.ts');
const permissions = load('src/lib/permissions.ts', { '@/lib/schemaResolver':schemaResolver });
const permissionHooks = load('src/hooks/usePermissions.ts', {
  '@/stores/accountStore': { useAccountStore: selector => selector({permissions:granted}), selectIsCommunity: () => edition === 'oss' },
  '@/stores/schemaStore':schemaStore, '@/stores/authStore':stores, '@/lib/permissions':permissions,
});
const bookingObjects = load('src/features/booking/accountObjects.ts');
const api = { apiFetch:fatal, getApiBaseUrl:fatal, async apiFetchJson(url, options) {
  assert.equal(url,'/jmap');
  assert.equal(options.method,'POST');
  const request = JSON.parse(options.body);
  assert.ok(request.using.includes('urn:stalwart:jmap'));
  requests.push(...request.methodCalls);
  if (gate) await gate.promise;
  if (transportError) throw transportError;
  if (responseEnvelope) return { methodResponses:responseEnvelope };
  assert.equal(request.methodCalls.length,1);
  const [method,,callId] = request.methodCalls[0];
  return { methodResponses:[[method,response,callId]] };
} };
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
    const ownedState = states;
    return [ownedState[index], next => { ownedState[index] = next; stateWrites.push({index,next}); }];
  },
};
const element = (type, props, key) => ({ type, props: props ?? {}, key });
const jsx = { jsx: element, jsxs: element, Fragment: 'Fragment' };
const errors = load('src/services/errors.ts');
const client = load('src/services/jmap/client.ts', {
  '@/lib/schemaResolver':schemaResolver, '@/features/booking/accountObjects':bookingObjects,
  '@/stores/schemaStore':schemaStore, '@/stores/authStore':stores, '@/services/api':api,
  '@/i18n/schemaIdentity':load('src/i18n/schemaIdentity.ts'), '@/services/errors':errors, '@/lib/debug':{logJmapExchange:()=>{}},
});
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
const embeddedSchema = load('src/lib/embeddedSchema.ts', {'@/lib/jmapUtils':load('src/lib/jmapUtils.ts')});
const recordRights = load('src/lib/recordRights.ts', {'@/lib/embeddedSchema':embeddedSchema,'@/lib/schemaResolver':schemaResolver});
const extensions = {
  itemActionIsReply: () => false, itemActionVisible: () => true,
  itemActionDialog: () => null, itemActionPrompt: () => null,
};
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
  '@/hooks/usePermissions': permissionHooks,
  '@/hooks/useResolvedView': { useResolvedView: () => resolved },
  '@/lib/destroyContents': { withDestroyContentsNotice: s => s }, '@/lib/layout': { layoutViewFor: fatal },
  '@/lib/permissions': permissions, '@/lib/schemaResolver': schemaResolver,
  '@/stores/schemaStore': schemaStore, '@/stores/authStore': stores, '@/services/jmap/client': client,
  '@/hooks/useSchemaText': schemaText, '@/extensions/itemActions': extensions,
  '@/extensions/listCells': { hasSeveralOwners: () => false, ownerColumnFor: () => null },
  '@/extensions/listViews': { listViewsFor: () => [], TABLE_VIEW: 'table', DELEGATED_ACCOUNT_PICKER: null },
  '@/features/booking/accountObjects': bookingObjects, '@/lib/utils': { cn: fatal },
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
function reset(reply, error = null, envelope = null) {
  response = reply; transportError = error; responseEnvelope = envelope; gate = null; states = []; cursor = 0;
  requests = []; toasts = []; invalidations = []; stateWrites = [];
  useAuthStore.getState().setSession(accountRecords,'A','/jmap',500,10);
  useAuthStore.getState().switchAccount('A');
  useAuthStore.getState().setBookingAccount(null);
  const prefix = resolved.object.permissionPrefix;
  granted = ['Get','Query','Create','Update','Destroy'].map(action=>prefix+action);
  item = {id,name:label};
}
function deferAnswer() {
  let release;
  const promise = new Promise(resolve => { release=resolve; });
  gate = {promise,release};
}
function switchToB() {
  useAuthStore.getState().switchAccount('B');
  // Model the account-scoped list remount without mounting a real DOM.
  states=[];
}
function render() {
  cursor = 0;
  const outer = dynamicList.DynamicList({ viewName: objectName });
  const inner = outer.type(outer.props);
  return inner.type(inner.props);
}
function assertRequest() {
  assert.deepEqual(requests, [['x:CalendarLink/set',{accountId:'A',update:{i1:{regenerate:true}}},'set']]);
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
function openConfirm(actionKey, raw, shown, warning) {
  const view = render();
  const table = find(view, e => e.type === 'ListTable');
  assert.ok(table?.props.renderRowActions);
  const row = table.props.renderRowActions(item,id,label);
  const rawEntry = row.props.actions.find(a => a.key === actionKey);
  assert.ok(rawEntry);
  assert.equal(rawEntry.action.label,raw.label,'Raw identity remains unchanged');
  const menu = row.type(row.props);
  const menuItem = find(menu,e=>e.type==='DropdownMenuItem' && e.props.children===shown);
  assert.ok(menuItem,'Localized action menu label');
  menuItem.props.onSelect();
  assert.equal(requests.length,0,'No mutation before confirmation');
  const dialog = find(render(),e=>e.type==='ConfirmDialog');
  assert.equal(dialog.props.open,true);
  assert.equal(dialog.props.confirmLabel,shown);
  assert.ok(dialog.props.description.includes(label) && dialog.props.description.includes(warning),'Warning and item context');
  return dialog;
}
function assertNoPublication(writeCount) {
  assert.equal(stateWrites.length,writeCount,'Stale response must not change error state');
  assert.equal(toasts.length,0,'Stale response must not notify current account');
  assert.equal(find(render(),e=>e.type==='ListError'),undefined);
}
function assertNoRegenerate(actionKey) {
  const table = find(render(),e=>e.type==='ListTable');
  const row = table.props.renderRowActions?.(item,id,label);
  assert.ok(!row || !row.props.actions.some(a=>a.key===actionKey),'Regenerate must not be available');
  assert.equal(requests.length,0);
}
let cases=0;
const passed=[];
const expectedScenarios=[
  'confirmed-null','confirmed-object','confirmed-target-with-extra-id','missing-map','null-map','empty-map','other-id',
  'inherited-id','forbidden','conflicting-success-and-error','malformed-conflict','transport-failure',
  'account-match','wrong-account','null-account','wrong-method','missing-call','method-error','implicit-before-exact',
  'implicit-after-exact','nonobject-response','denied-update','denied-row-update','changed-before-confirm',
  'stale-success','stale-rejection','stale-transport','stale-method-error',
];
const expectedTriples=['enterprise','oss'].flatMap(edition=>['en','ru'].flatMap(language=>expectedScenarios.map(scenario=>({edition,language,scenario}))));
function pass(scenario) { passed.push({edition,language,scenario}); cases++; }
const rejected = { type: 'forbidden' };
for (const pin of manifest.schemas) {
  schema = JSON.parse(gunzipSync(Buffer.from(read(pin.fixture).trim(), 'base64')).toString('utf8'));
  edition=pin.edition;
  hash = pin.schemaHash;
  assert.equal(hash, catalogue.hashes[pin.edition === 'enterprise' ? 'ee' : 'oss']);
  list = schema.lists[objectName];
  assert.ok(list, 'CalendarLink list in ' + pin.edition);
  resolved=schemaResolver.resolveView(schema,objectName);
  assert.equal(resolved.object.permissionPrefix,'sysCalendarLink');
  assert.ok(schema.enums.Permission.some(permission=>permission.name==='sysCalendarLinkUpdate'),'Actual schema Update permission');
  assert.equal(resolved.list,list);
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
      ['account-match',{accountId:'A',updated:{i1:null}},true],
      ['wrong-account',{accountId:'B',updated:{i1:null}},false,'JMAP response for x:CalendarLink/set (call set) has a mismatched accountId'],
      ['null-account',{accountId:null,updated:{i1:null}},false,'JMAP response for x:CalendarLink/set (call set) has a mismatched accountId'],
      ['wrong-method',{},false,'JMAP response for x:CalendarLink/set (call set) has an unexpected method name',[['x:Calendar/set',{accountId:'A',updated:{i1:null}},'set']]],
      ['missing-call',{},false,'JMAP response for x:CalendarLink/set (call set) is missing',[['x:CalendarLink/set',{accountId:'A',updated:{i1:null}},'wrong']]],
      ['method-error',{},false,tr('jmapErrors.forbidden',''),[['error',{type:'forbidden'},'set']]],
      ['implicit-before-exact',{},true,undefined,[['x:Calendar/set',{accountId:'A',updated:{i2:null}},'set'],['x:CalendarLink/set',{accountId:'A',updated:{i1:null}},'set']]],
      ['implicit-after-exact',{},true,undefined,[['x:CalendarLink/set',{accountId:'A',updated:{i1:null}},'set'],['x:Calendar/set',{accountId:'A',updated:{i2:null}},'set']]],
      ['nonobject-response',null,false,'JMAP response for x:CalendarLink/set (call set) is not an object'],
    ];
    for (const [name,reply,success,expected,envelope] of scenarios) {
      reset(reply,null,envelope);
      const dialog=openConfirm(actionKey,raw,shown,warning);
      await dialog.props.onConfirm();
      assertRequest();
      assertOutcome(success,expected);
      reset(reply,null,envelope);
      const result=await actions.useListActions(objectName).runItemAction(raw,id,shown);
      assert.equal(result,success,edition+'/'+lang+'/'+name);
      assertRequest();
      assert.equal(toasts.filter(t=>t.variant==='success').length,success?1:0);
      pass(name);
    }
    reset({},new Error('Fixture transport failure'));
    assert.equal(await actions.useListActions(objectName).runItemAction(raw,id,shown),false);
    assertRequest(); assert.equal(toasts.length,0); pass('transport-failure');

    reset({});
    granted=granted.filter(permission=>permission!=='sysCalendarLinkUpdate');
    assertNoRegenerate(actionKey); pass('denied-update');
    reset({});
    item={...item,myRights:{mayUpdate:false,mayDestroy:true}};
    assertNoRegenerate(actionKey); pass('denied-row-update');

    reset({updated:{i1:null}});
    const before=openConfirm(actionKey,raw,shown,warning);
    switchToB();
    const beforeWrites=stateWrites.length;
    await before.props.onConfirm();
    assert.equal(requests.length,0);
    assertNoPublication(beforeWrites); pass('changed-before-confirm');

    for(const [name,reply,error,envelope] of [
      ['stale-success',{updated:{i1:null}},null,null],
      ['stale-rejection',{notUpdated:{i1:rejected}},null,null],
      ['stale-transport',{},new Error('Fixture transport failure'),null],
      ['stale-method-error',{},null,[['error',{type:'forbidden'},'set']]],
    ]) {
      reset(reply,error,envelope);
      const dialog=openConfirm(actionKey,raw,shown,warning);
      deferAnswer();
      const pending=dialog.props.onConfirm();
      assert.equal(requests.length,1,'Original A request is in flight');
      switchToB();
      const writeCount=stateWrites.length;
      gate.release();
      await pending;
      assertRequest(); assertNoPublication(writeCount);

      reset(reply,error,envelope);
      deferAnswer();
      const direct=actions.useListActions(objectName).runItemAction(raw,id,shown);
      assert.equal(requests.length,1);
      switchToB();
      const directWrites=stateWrites.length;
      gate.release();
      assert.equal(await direct,false,'Stale action returns false');
      assertRequest(); assertNoPublication(directWrites); pass(name);
    }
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
assert.deepEqual(requests,[['x:CalendarLink/set',{accountId:'A',update:{i1:{foo:true}}},'set']]);
assert.equal(toasts[0].variant,'success');
const controls=['poll-notice','poll-outcome','delete','mass-update'];
let staleCallbacks=0;
// Direct shared-hook controls: delayed Poll notice/outcome, delete and mass
// results must not reach the newly selected account either.
for (const [name,reply,run] of [
  ['stale-poll-notice',{notUpdated:{i1:{type:'pollAllAnswered'}}},()=>actions.useListActions('x:Poll').runItemAction(poll,id,'Remind',undefined,()=>{staleCallbacks++; return 'Stale notice';})],
  ['stale-poll-outcome',{updated:{i1:{remindedCount:2}}},()=>actions.useListActions('x:Poll').runItemAction(poll,id,'Remind',()=>{staleCallbacks++; return 'Stale outcome';})],
  ['stale-delete',{destroyed:[id]},()=>actions.useListActions(objectName).runItemAction({type:'delete',label:'Delete'},id,'Delete')],
  ['stale-mass',{updated:{i1:null}},()=>actions.useListActions(objectName).runMassAction({type:'setProperty',properties:{foo:true},label:'Update'},{ids:[id],allMatching:false,filter:undefined,sort:undefined})],
]) {
  reset(reply); deferAnswer(); const pending=run();
  for(let step=0;step<10&&requests.length===0;step++) await Promise.resolve();
  assert.equal(requests.length,1,name+' original request in flight');
  switchToB(); const writeCount=stateWrites.length; gate.release();
  assert.equal(await pending,false,name); assert.equal(requests.length,1,name);
  assert.equal(requests[0][1].accountId,'A',name);
  assert.ok(invalidations.length>0,name+' cache invalidation');
  assertNoPublication(writeCount); assert.equal(staleCallbacks,0,'No stale callback'); controls.push(name);
}
// Verify protocol error types and ordinary method errors without relying on a
// translated message or hook Boolean, including no retry of the mutation.
for (const [name,envelope,errorType] of [
  ['wrong-method-type',[['x:Calendar/set',{updated:{i1:null}},'set']],errors.JmapProtocolError],
  ['wrong-account-type',[['x:CalendarLink/set',{accountId:'B',updated:{i1:null}},'set']],errors.JmapProtocolError],
  ['method-error-type',[['error',{type:'forbidden'},'set']],errors.JmapMethodError],
]) {
  reset({},null,envelope);
  await assert.rejects(client.jmapSet(objectName,{update:{i1:{regenerate:true}}},{accountId:'A'}),errorType);
  assert.equal(requests.length,1);
  controls.push(name);
}
const key = tuple=>JSON.stringify([tuple.edition,tuple.language,tuple.scenario]);
const actualKeys=passed.map(key),expectedKeys=expectedTriples.map(key);
assert.equal(cases,expectedTriples.length,'Exact independent case count');
assert.equal(new Set(actualKeys).size,actualKeys.length,'Duplicate scenario triple');
assert.deepEqual(actualKeys.sort(),expectedKeys.sort(),'Exact independent EE/OSS × RU/EN tuples');
const evidence = { status:'CALENDAR_LINK_ACTIONS_OFFLINE_PASS', cases, passed,
  previousControls:controls.slice(0,4), additionalControls:controls.slice(4),
  limitations:'Synthetic JSX/state and JMAP transport; DOM, real ACL, URL readback and server behavior NOT TESTED.' };
fs.mkdirSync('.artifacts/webuiRu-current-migration',{recursive:true});
fs.writeFileSync('.artifacts/webuiRu-current-migration/calendar-link-summary.json',JSON.stringify(evidence,null,2)+String.fromCharCode(10));
console.log('PASS 1.4.0 calendar-link '+cases+' unique EE/OSS × RU/EN cases; '+controls.length+' shared/protocol controls, actual production menu/confirmation/action/JMAP/permissions; synthetic transport and JSX. DOM, real ACL, URL readback and server behavior NOT TESTED.');
