// Astra 018-01 regression: execute production handlers with a synthetic JMAP transport.
// No actual server, browser, auth credentials, or data mutation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as React from 'react';
import * as jsx from 'react/jsx-runtime';
import './lib/offline-guard.mjs';

const fatal = () => { throw new Error('Unexpected external operation'); };
const auth = {activeAccountId:'A',primaryAccountId:'P',accounts:{A:{hasManagement:false},B:{hasManagement:false},M:{hasManagement:true},P:{hasManagement:true}},maxObjectsInSet:1,apiUrl:'/jmap'};
const store = {useAuthStore:Object.assign(f=>f(auth),{getState:()=>auth})};
function load(file, imports={}) {
  const raw = fs.readFileSync(file,'utf8').replaceAll('import.meta.env.DEV','false');
  const code = ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  const exports = {};
  vm.runInNewContext(code,{exports,URL,performance,DOMException,Error,require:n=>{
    assert.ok(Object.hasOwn(imports,n),file+': '+n);
    return imports[n];
  }},{filename:file,timeout:5000});
  return exports;
}
const plain = value => JSON.parse(JSON.stringify(value));
const errors = load('src/services/errors.ts');
const keys = load('src/data/keys.ts');
let calls, switchAfter, failedId, controller, abortDuring, queryEmpty, queryPages;
function reset(active='A',primary='P') {
  auth.activeAccountId=active;auth.primaryAccountId=primary;
  calls=[];switchAfter='never';failedId=null;controller=null;abortDuring=0;queryEmpty=false;queryPages=false;
}
reset();
const transport = async (_url, options) => {
  const body=JSON.parse(options.body);
  calls.push(...body.methodCalls);
  const responses=body.methodCalls.map(([name,args,id])=>{
    if(name.endsWith('/query')) {
      if(queryEmpty)return [name,{ids:[]},id];
      if(queryPages)return [name,args.anchor?{ids:['two']}:{ids:['one'],limit:1},id];
      return [name,{ids:['one','two']},id];
    }
    if(name.endsWith('/get'))return [name,{list:[{id:'one',name:args.accountId},{id:'two',name:args.accountId}]},id];
    const ids=args.destroy??Object.keys(args.update??{});
    const ok=ids.filter(x=>x!==failedId);
    const failed=ids.includes(failedId)?{[failedId]:{type:'forbidden'}}:{};
    return [name,args.destroy?{destroyed:ok,notDestroyed:failed}:{updated:Object.fromEntries(ok.map(id=>[id,null])),notUpdated:failed},id];
  });
  const sets=calls.filter(x=>x[0].endsWith('/set')).length;
  if((switchAfter==='first-set'&&sets===1)||(switchAfter==='query'&&body.methodCalls[0][0].endsWith('/query')))auth.activeAccountId='B';
  if(abortDuring&&sets===abortDuring){controller.abort();controller.signal.throwIfAborted();}
  return {methodResponses:responses};
};
const client=load('src/services/jmap/client.ts',{
  '@/stores/authStore':store,'@/services/api':{apiFetch:fatal,apiFetchJson:transport,getApiBaseUrl:fatal},
  '@/i18n/schemaText':{extractSchemaHash:fatal},'@/services/errors':errors,'@/lib/debug':{logJmapExchange:()=>{}},
});
const translation={t:(_k,f)=>f};
const formatter=load('src/lib/jmapErrors.ts',{'@/services/errors':errors,'@/i18n':translation});
const trq={useMutation:({mutationFn})=>({mutateAsync:mutationFn,isPending:false}),useQueryClient:()=>({})};
const mutation=load('src/data/mutations.ts',{
  '@tanstack/react-query':trq,'@/data/keys':keys,
  '@/services/jmap/client':client,'@/lib/jmapErrors':formatter,'@/services/errors':errors,'@/stores/authStore':store,
});
const flags={Mailbox:'onDestroyRemoveEmails',Calendar:'onDestroyRemoveEvents',AddressBook:'onDestroyRemoveContents'};
const query={filter:{name:'synthetic'},sort:[{property:'name',isAscending:true}]};
const ids=['one','two'];
const patch={name:'raw/update',isEnabled:false};
const patches={one:{position:1},two:{position:2}};
const vars=(action,target,explicit)=>({
  action,...(action==='updateEach'?{patches}:target==='selected'?{ids}:{query}),
  ...(action==='update'?{patch}:{}),...(explicit?{accountId:'A'}:{})
});
let matrix=0;
for(const object of [...Object.keys(flags),'x:Mailbox','x:Calendar','x:AddressBook','x:Account','Email'])
for(const active of ['A','M'])
for(const action of ['destroy','update','updateEach'])
for(const target of action==='updateEach'?['selected']:['selected','allMatching'])
for(const explicit of [false,true])
for(const change of ['first-set','query']) {
  reset(active);switchAfter=change;queryPages=true;
  const input=vars(action,target,explicit);
  const before=JSON.stringify(input);
  const expected=explicit?'A':object.startsWith('x:')&&active==='A'?'P':active;
  const outcome=await mutation.runBulkSet(object,input);
  assert.deepEqual(plain(outcome),{succeeded:ids,failed:{}});
  assert.equal(JSON.stringify(input),before);
  assert.ok(calls.every(([name,args])=>name.startsWith(object+'/')&&args.accountId===expected));
  const queries=calls.filter(x=>x[0].endsWith('/query'));
  assert.equal(queries.length,target==='allMatching'?2:0);
  for(const [,args] of queries){assert.deepEqual(args.filter,query.filter);assert.deepEqual(args.sort,query.sort);}
  if(queries.length===2){assert.equal(queries[1][1].anchor,'one');assert.equal(queries[1][1].anchorOffset,1);}
  const sets=calls.filter(x=>x[0].endsWith('/set'));
  assert.equal(sets.length,2);
  for(let i=0;i<sets.length;i++){
    const expectedPayload={accountId:expected,...(action==='destroy'?{destroy:[ids[i]]}:{update:{[ids[i]]:action==='update'?patch:patches[ids[i]]}})};
    if(action==='destroy'&&flags[object])expectedPayload[flags[object]]=true;
    assert.deepEqual(sets[i][1],expectedPayload);
  }
  matrix++;
}
// Account is resolved before the first await, including selected IDs.
reset();
const operation=mutation.runBulkSet('Mailbox',{action:'destroy',ids});
auth.activeAccountId='B';
await operation;
assert.deepEqual(calls.map(x=>x[1].accountId),['A','A']);

// Explicit empty IDs/patches remain no-request; missing required account fails before API.
for(const object of ['Mailbox','x:Account']){
  reset(null,null);
  for(const v of [{action:'destroy',ids:[]},{action:'update',ids:[],patch},{action:'updateEach',patches:{}}])
    assert.deepEqual(plain(await mutation.runBulkSet(object,v)),{succeeded:[],failed:{}});
  for(const v of [{action:'destroy',ids},{action:'update',query,patch},{action:'updateEach',patches},{action:'destroy',ids,accountId:''}])
    await assert.rejects(mutation.runBulkSet(object,v),/No account ID/);
  assert.equal(calls.length,0);
}
reset(null,null);
await mutation.runBulkSet('Mailbox',{action:'destroy',ids,accountId:'A'});
assert.deepEqual(calls.map(x=>x[1].accountId),['A','A']);
reset();
await mutation.runBulkSet('Mailbox',{action:'destroy',query:{...query,accountId:'B'},accountId:'A'});
assert.ok(calls.every(x=>x[1].accountId==='A'),'explicit account takes precedence over extraneous query field');
reset();queryEmpty=true;
assert.deepEqual(plain(await mutation.runBulkSet('Mailbox',{action:'destroy',query})),{succeeded:[],failed:{}});
assert.equal(calls.length,1);
for(const action of ['destroy','update','updateEach']){
  reset();failedId='two';switchAfter='first-set';
  const outcome=await mutation.runBulkSet('Mailbox',vars(action,'selected',false));
  assert.deepEqual(plain(outcome),{succeeded:['one'],failed:{two:{type:'forbidden'}}});
  assert.ok(calls.every(x=>x[1].accountId==='A'));
}
reset();controller=new AbortController();controller.abort();
await assert.rejects(mutation.runBulkSet('Mailbox',{action:'destroy',ids},controller.signal),{name:'AbortError'});
await assert.rejects(mutation.runBulkSet('Mailbox',{action:'destroy',query},controller.signal),{name:'AbortError'});
assert.equal(calls.length,0);
reset();controller=new AbortController();abortDuring=1;
await assert.rejects(mutation.runBulkSet('Mailbox',{action:'destroy',ids},controller.signal),{name:'AbortError'});
assert.equal(calls.length,1);
reset();controller=new AbortController();abortDuring=2;
const aborted=await mutation.runBulkSet('Mailbox',{action:'destroy',ids:['one','two','three']},controller.signal);
assert.deepEqual(Array.from(aborted.succeeded),['one']);
assert.equal(aborted.failed.two.type,'serverFail');assert.equal(aborted.failed.three.type,'serverFail');assert.equal(calls.length,2);
console.log('PASS 018-01: '+matrix+' actual bulk query/set matrix cases, pre-await pin, empty/missing, partial forbidden, cancellation/abort.');

// Source-executed list query/cache contract; no React Query network activity.
const objects=load('src/data/objects.ts',{'@tanstack/react-query':{queryOptions:x=>x,useQuery:x=>x},'@/data/keys':keys,'@/services/jmap/client':client});
reset();
const listA=objects.useJmapList('Mailbox',query,{accountId:'A',keepPrevious:true});
const listB=objects.useJmapList('Mailbox',query,{accountId:'B',keepPrevious:true});
assert.notDeepEqual(plain(listA.queryKey),plain(listB.queryKey));
const oldData=await listA.queryFn({});
auth.activeAccountId='B';
assert.equal(listB.placeholderData(oldData,listA),undefined);
assert.equal(listB.placeholderData(oldData,{queryKey:['jmap','Calendar','list',query,'B']}),undefined);
assert.equal(listB.placeholderData(oldData,undefined),undefined);
assert.equal(listA.placeholderData(oldData,listA),oldData);
await listA.queryFn({});
assert.ok(calls.every(x=>x[1].accountId==='A'),'old scheduled query stays A');
calls=[];await listB.queryFn({});assert.ok(calls.every(x=>x[1].accountId==='B'));
assert.equal(objects.useJmapList('Mailbox',query,{accountId:''}).enabled,false);

// Real useListActions and DynamicList callback wiring, mocked React state and
// display primitives. The account guard is exercised before any re-render.
let pending=null,clearCount=0,selection,listState,viewName='Mailbox',objectName='Mailbox',renderConfirm=null;
const useState=v=>[v,()=>{}];
const actions=load('src/components/lists/useListActions.ts',{
  react:{useState},'react-i18next':{useTranslation:()=>translation},
  '@/data/mutations':mutation,'@/hooks/use-toast':{toast:()=>{}},
  '@/services/jmap/client':client,'@/stores/authStore':store,'@/lib/jmapErrors':formatter,
});
const stub=()=>null;
const tag=()=>()=>null;
const MassBar=tag(), Table=tag(), Dialog=tag();
const resolved=()=>({object:{objectName,objectType:{type:'object'},permissionPrefix:'raw'},list:{title:'title',subtitle:'',singularName:'item',pluralName:'items',columns:[]},resolvedSchema:{}});
const dyn=load('src/components/lists/DynamicList.tsx',{
  react:{...React,useState:v=>v===null?[renderConfirm,x=>{pending=x;}]:[v,()=>{}]},'react/jsx-runtime':jsx,'react-router-dom':{useNavigate:()=>fatal},
  'react-i18next':{useTranslation:()=>translation},'lucide-react':{Loader2:stub,Plus:stub},'@/components/ui/button':{Button:stub},
  '@/components/common/ConfirmDialog':{ConfirmDialog:Dialog},'@/components/common/EnterpriseUpsell':{EnterpriseUpsell:stub},
  '@/hooks/usePermissions':{useIsCommunity:()=>false,usePermissionCheckers:()=>({hasObjectPermission:()=>true})},
  '@/hooks/useResolvedView':{useResolvedView:resolved},'@/lib/destroyContents':{withDestroyContentsNotice:s=>s},
  '@/lib/layout':{layoutViewFor:fatal},'@/lib/permissions':{canAccessView:()=>true},'@/lib/schemaResolver':{getDisplayProperty:()=>''},
  '@/stores/schemaStore':{useSchemaStore:f=>f({schema:{lists:{}},viewToSection:{}})},'@/stores/authStore':store,'@/services/jmap/client':client,
  '@/hooks/useSchemaText':{useSchemaText:()=>((_k,s)=>s),useSchemaActionName:()=>((_k,s)=>s)},
  './FilterBar':{FilterBar:stub},'./ListTable':{ListTable:Table},'./ListStates':{ListError:stub,ListMessage:stub,ListSpinner:stub},
  './MassActionBar':{MassActionBar:MassBar},'./Pagination':{Pagination:stub},'./RowActions':{RowActions:stub},'./SelectionBanner':{SelectionBanner:stub},
  './listActions':{itemActionHref:fatal,resolveItemActions:()=>[],resolveMassActions:()=>[{type:'delete',label:'Delete'}]},
  './listQuery':{getListFields:()=>({}),itemId:i=>i.id,itemLabel:()=>''},
  './useDynamicList':{useDynamicList:(_object,_list,accountId)=>{assert.equal(accountId,client.resolveAccountId(objectName,auth));return listState;}},
  './useListActions':actions,'./useListSelection':{useListSelection:()=>selection},
});
function find(element,type){
  if(Array.isArray(element)){for(const child of element){const found=find(child,type);if(found)return found;}return;}
  if(!element||typeof element!=='object')return;
  if(element.type===type)return element;
  return find(element.props?.children,type);
}
function setup(allMatching=false,placeholder=false){
  pending=null;clearCount=0;
  selection={selectedIds:[...ids],allMatching,pageState:'all',clear:()=>{clearCount++;}};
  listState={stateKey:'synthetic-filter',isPlaceholderData:placeholder,items:ids.map(id=>({id})),total:2,state:{filters:{},anchors:[],sort:null},jmapFilter:query.filter,jmapSort:query.sort};
  const child=dyn.DynamicList({viewName});
  return {child,tree:child.type(child.props)};
}
let confirms=0;
for(const type of ['Mailbox','x:Account'])for(const all of [false,true])for(const action of [{type:'delete',label:'Delete'},{type:'setProperty',label:'Update',properties:patch}]){
  viewName=objectName=type;
  reset();
  let {child,tree}=setup(all);
  find(tree,MassBar).props.onSelect(action,'test');
  assert.ok(pending);assert.equal(pending.scope,'synthetic-filter');
  const oldConfirm=pending.onConfirm;
  auth.activeAccountId='B';
  const changed=dyn.DynamicList({viewName});
  assert.notEqual(changed.key,child.key,'change resets component state even for management fallback P');
  await oldConfirm();assert.equal(calls.length,0);
  reset();
  ({tree}=setup(all));
  find(tree,MassBar).props.onSelect(action,'test');
  selection.selectedIds.splice(0,2,'unconfirmed');
  listState={...listState,jmapFilter:{name:'not-confirmed'},jmapSort:[]};
  await pending.onConfirm();
  assert.ok(calls.every(x=>x[1].accountId===(type.startsWith('x:')?'P':'A')));
  const sets=calls.filter(x=>x[0].endsWith('/set'));
  assert.deepEqual(sets.flatMap(x=>x[1].destroy??Object.keys(x[1].update)),ids);
  if(all)assert.deepEqual(calls[0][1].filter,query.filter);
  assert.equal(clearCount,1);confirms++;
}
reset();objectName=viewName='Mailbox';
const placeholder=setup(false,true);
assert.equal(find(placeholder.tree,Table).props.selection,null);
find(placeholder.tree,MassBar)?.props.onSelect({type:'delete',label:'Delete'},'test');
assert.equal(pending,null);
// A changed filter/page scope closes and discards an open confirmation;
// cancelling via onOpenChange(false) also leaves no API request.
reset();
let scenario=setup(false);
find(scenario.tree,MassBar).props.onSelect({type:'delete',label:'Delete'},'test');
renderConfirm=pending;
let tree=scenario.child.type(scenario.child.props);
assert.equal(find(tree,Dialog).props.open,true);
find(tree,Dialog).props.onOpenChange(false);assert.equal(pending,null);assert.equal(calls.length,0);
listState={...listState,stateKey:'other-filter'};
tree=scenario.child.type(scenario.child.props);
assert.equal(find(tree,Dialog).props.open,false);assert.equal(pending,null);assert.equal(calls.length,0);
renderConfirm=null;
const old=dyn.DynamicList({viewName});
objectName='Calendar';
assert.notEqual(old.key,dyn.DynamicList({viewName:'Calendar'}).key);
console.log('PASS 018-01: explicit list query/account cache, placeholder isolation, '+confirms+' real DynamicList confirmation paths incl. pre-confirm account changes, raw selection snapshot, x: fallback; source-executed, not browser.');

// The other real bulk caller: reordering mail rules (updateEach) is already
// explicitly scoped; prove stale callbacks do not dispatch and positions stay raw.
const util=load('src/lib/jmapUtils.ts');
const embedded=load('src/lib/embeddedSchema.ts',{'@/lib/jmapUtils':util});
const model=load('src/features/mailRules/model.ts',{'@/lib/embeddedSchema':embedded,'@/lib/jmapUtils':util});
let hookIdx=0,deleting=null,orderSettled;
const Dnd=tag();
const {CustomRuleList}=load('src/features/mailRules/components/CustomRuleList.tsx',{
  react:{...React,useState:()=>hookIdx++===0?[null,v=>{if(v===null)orderSettled?.();}]:[deleting,()=>{}]},
  'react/jsx-runtime':jsx,'react-router-dom':{Link:stub},'react-i18next':{useTranslation:()=>translation},
  '@dnd-kit/core':{closestCenter:stub,DndContext:Dnd,KeyboardSensor:stub,PointerSensor:stub,useSensor:stub,useSensors:stub},
  '@dnd-kit/sortable':{SortableContext:stub,sortableKeyboardCoordinates:stub,useSortable:fatal,verticalListSortingStrategy:stub},
  '@dnd-kit/utilities':{CSS:{}},'lucide-react':{},'@/components/ui/button':{Button:stub},'@/components/ui/switch':{Switch:stub},
  '@/components/ui/dropdown-menu':{},'@/components/common/ConfirmDialog':{ConfirmDialog:Dialog},'@/components/lists/ListStates':{ListMessage:stub},
  '@/data/mutations':mutation,'@/hooks/use-toast':{toast:()=>{}},'@/services/jmap/client':client,'@/stores/authStore':store,'@/lib/jmapErrors':formatter,
  '@/lib/utils':{cn:()=>''},'../model':model,'../summary':{ruleIssueMessage:stub,ruleSentence:()=>'',summarizeCustomRule:stub},
});
const rules=[{id:'one',name:'One',position:0,isEnabled:true,body:{}},{id:'two',name:'Two',position:1,isEnabled:true,body:{}}];
const checkers={hasPermission:()=>true};
const renderRules=accountId=>{
  hookIdx=0;return CustomRuleList({rules,accountId,editHref:()=>'',allowed:{update:true,destroy:true},checkers,summary:{}});
};
reset('M');deleting=rules[0];
let ruleTree=renderRules('M');
auth.activeAccountId='A'; // management now resolves P, not M
find(ruleTree,Dnd).props.onDragEnd({active:{id:'one'},over:{id:'two'}});
await find(ruleTree,Dialog).props.onConfirm();
assert.equal(calls.length,0,'stale mail-rule callbacks are cancelled');
reset('M');deleting=null;ruleTree=renderRules('M');
const settled=new Promise(resolve=>{orderSettled=resolve;});
find(ruleTree,Dnd).props.onDragEnd({active:{id:'one'},over:{id:'two'}});
auth.activeAccountId='A'; // after confirmed/commenced reorder; account must stay M
await settled;
assert.ok(calls.length>0&&calls.every(x=>x[0]==='x:MailRule/set'&&x[1].accountId==='M'));
const expectedPatches=plain(model.positionPatches(model.reorderPositions(rules,['two','one'],model.pinnedRuleIds(rules,checkers))));
assert.deepEqual(Object.assign({},...calls.map(x=>x[1].update)),expectedPatches);
console.log('PASS 018-01: actual CustomRuleList reorder callback (updateEach) and stale single-delete confirmation; explicit account and raw position patches.');
