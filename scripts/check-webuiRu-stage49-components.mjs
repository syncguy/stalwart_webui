// Real source modules and React SSR, isolated synthetic data; no browser/JMAP.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import * as jsx from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { create } from 'zustand';
import i18next from 'i18next';
import { inputs, runtimeSchema as schema, stage50Oracle as historicalStage50, currentPairs, previousPairs } from './check-webuiRu-stage49.mjs';
import { sourceModule } from './lib/locale-source.mjs';
import { historicalPins } from './check-webuiRu-stage49-pins.mjs';
import { loadWebuiRuStage53Pins } from './lib/webuiRu-stage53-pins.mjs';
import './lib/offline-guard.mjs';

const read=p=>fs.readFileSync(p,'utf8');
const parse=p=>JSON.parse(read(p));
const mod=(p,deps={})=>sourceModule(read(p),p,deps);
const reviewedFollowup=parse('scripts/data/stage54-metrics-gateway-review.json');
const reviewedEditorial={...parse('scripts/data/webuiRu-stage52-recipients.json').entries,...parse('scripts/data/stage54-directory-review.json').entries,...parse('scripts/data/stage54-menu-review.json').entries,...reviewedFollowup.entries,...reviewedFollowup.presentation,...parse('scripts/data/stage55-editorial-review.json').entries};
const revised=(slot,original,prior)=>reviewedEditorial[slot]?.original===original&&reviewedEditorial[slot]?.before===prior?reviewedEditorial[slot].ru:prior;
const app=i18next.createInstance();
await app.init({lng:'ru',fallbackLng:'en',resources:{en:{translation:parse('src/i18n/en.json')},ru:{translation:parse('src/i18n/ru.json')}},interpolation:{escapeValue:false}});
const t=app.t.bind(app), h=React.createElement;
let activeHash=inputs.pins[0].schemaHash;
const display=(slot,original)=>schema.schemaText(activeHash,app.language,slot,original);
const utils=mod('src/lib/jmapUtils.ts');
const embedded=mod('src/lib/embeddedSchema.ts',{'@/lib/jmapUtils':utils});
const local=mod('src/lib/localDateTime.ts');
const duration=mod('src/lib/durationFormat.ts');
const weekly=mod('src/lib/weeklySchedule.ts',{'@/lib/localDateTime':local,'@/lib/embeddedSchema':embedded});
const fmt=mod('src/lib/format.ts',{'@/i18n':app,'@/lib/durationFormat':duration,'@/lib/localDateTime':local,'@/lib/weeklySchedule':weekly,'@/stores/accountStore':{DEFAULT_LOCALE:'en-US',useAccountStore:{getState:()=>({locale:'en-US'})}}});
const model=mod('src/features/mailRules/model.ts',{'@/lib/embeddedSchema':embedded,'@/lib/jmapUtils':utils});
const builder=mod('src/features/mailRules/builder.ts',{'@/lib/embeddedSchema':embedded,'./model':model});
const summary=mod('src/features/mailRules/summary.ts',{'@/lib/embeddedSchema':embedded,'@/lib/format':fmt,'@/lib/localDateTime':local,'@/lib/jmapUtils':utils,'@/lib/schemaResolver':inputs.resolver,'./model':model,'./mailboxes':mod('src/features/mailRules/mailboxes.ts')});
const lazyPage=()=>()=>null;
const sel=mod('src/extensions/pages.sel.ts',{'@/extensions/lazyPage':{lazyPage}});
const pages=mod('src/extensions/pages.ts',{'@/extensions/lazyPage':{lazyPage},'@/extensions/pages.sel':sel,'@/lib/schemaResolver':inputs.resolver});
const perms=mod('src/lib/permissions.ts',{'@/lib/schemaResolver':inputs.resolver});
const layout=mod('src/lib/layout.ts',{'@/lib/schemaResolver':inputs.resolver,'@/lib/permissions':perms,'@/extensions/pages':pages});
const {useSchemaStore}=mod('src/stores/schemaStore.ts',{'zustand':{create},'@/i18n/webuiRuSchemaText':schema,'@/lib/layout':layout});

for(const pin of inputs.pins) {
  const before=JSON.stringify(pin.data);
  for(const hash of [pin.schemaHash,'unknown']) {
    activeHash=hash;
    useSchemaStore.getState().setSchema(pin.data,hash);
    for(const language of ['ru','en','ru']) {
      await app.changeLanguage(language);
      useSchemaStore.getState().setDisplayLanguage(language);
      const state=useSchemaStore.getState();
      assert.equal(state.schema,pin.data);
      assert.ok(state.searchIndex.some(r=>r.text===(language==='ru'&&hash!=='unknown'?'Ресурсы':'Resources')));
      const ctx={schema:pin.data,t,display};
      for(const [enumName,value,condition] of [
        ['MailRuleImportanceLevel','high',{'@type':'Importance',level:'high'}],
        ['MailRuleSensitivityLevel','private',{'@type':'Sensitivity',level:'private'}],
        ['MailRuleMessageKind','meetingRequest',{'@type':'MessageType',kind:'meetingRequest'}],
        ['MailRuleSentToMePlacement','to',{'@type':'SentToMe',placement:'to'}],
      ]) {
        const raw=JSON.stringify(condition), original=pin.data.enums[enumName].find(e=>e.name===value).label;
        const result=summary.conditionPhrase(ctx,condition);
        assert.ok(result.includes(display(`enum/${enumName}/${value}/label`,original)),result);
        assert.equal(JSON.stringify(condition),raw);
      }
      const rawCondition={'@type':'From',operator:'domain',values:{'raw.example':true}};
      const result=summary.conditionPhrase(ctx,rawCondition);
      assert.ok(result.includes('raw.example'));
      assert.ok(result.includes(language==='ru'&&hash!=='unknown'?'Принадлежит домену':'Is in the domain'));
      const action=model.parseActions({setImportance:'high',addKeywords:{$seen:true,RAW_KEYWORD:true}});
      const initial=JSON.stringify(action);
      assert.ok(summary.actionPhrases(ctx,action).some(s=>s.includes(language==='ru'&&hash!=='unknown'?'Высокая':'High')));
      assert.equal(JSON.stringify(action),initial);
    }
  }
  assert.equal(JSON.stringify(pin.data),before);
}
console.log('PASS Stage49: actual store/search RU-EN-RU, both editions, unknown hash, raw identity, rule enum/variant summaries');

const passthrough=({children})=>h(React.Fragment,null,children);
const common={react:React,'react/jsx-runtime':jsx,'react-i18next':{useTranslation:()=>({t,i18n:app})},'@/hooks/useSchemaText':{useSchemaText:()=>display,useSchemaActionName:()=> (slot,original)=>schema.schemaActionName(activeHash,app.language,slot,original)},'lucide-react':new Proxy({},{get:()=>()=>null}),'@/lib/utils':{cn:(...v)=>v.filter(Boolean).join(' ')}};
function component(file,deps={},globals={}) {
  const exports={}, modules={...common,...deps};
  const code=ts.transpileModule(read(file),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  vm.runInNewContext(code,{exports,...globals,require:name=>{assert.ok(Object.hasOwn(modules,name),name);return modules[name];}},{filename:file,timeout:5000});
  return exports;
}
const render=(C,p={})=>renderToStaticMarkup(h(C,p));
for(const language of ['ru','en']) {
  await app.changeLanguage(language);
  for(const kind of ['ci','local']) {
    const identity={version:'2.1.1',edition:'ru',timestampUtc:'2026-11-26T06:00:00Z',kind,sourceSha:kind==='ci'?'a'.repeat(40):null,runNumber:kind==='ci'?'51':null,runAttempt:kind==='ci'?'2':null};
    const {WebuiRuBuildInfo}=component('src/components/common/WebuiRuBuildInfo.tsx',{}, {__WEBUI_RU_BUILD_IDENTITY__:identity});
    const html=render(WebuiRuBuildInfo);
    assert.ok(html.includes('2.1.1')&&html.includes(identity.timestampUtc)&&html.includes('UTC'));
    assert.ok(!html.includes('{{')&&!html.includes('undefined')&&!html.includes('null'));
    if(kind==='ci')assert.ok(html.includes('51.2')&&html.includes('a'.repeat(12)));
    else assert.ok(html.includes(language==='ru'?'Локальная':'Local')&&!html.includes('51.2'));
    assert.ok(html.includes(language==='ru'?'Русская редакция · лабораторная версия':'Russian edition · laboratory build'));
  }
}
assert.ok(read('src/components/layout/TopBar.tsx').includes('<WebuiRuBuildInfo />'));
console.log('PASS Stage49: actual tooltip content, RU/EN and CI/local identity; existing TopBar slot wired');

let formSchema=inputs.pins[0].data;
const controls=[];
const formContext={useFormContext:()=>({schema:formSchema,idPrefix:'test',mode:'edit',baseline:{}}),useFieldScope:()=>({path:[],readOnly:false}),fieldIds:(_prefix,path)=>({inputId:path.join('-'),labelId:path.join('-')+'-label',descriptionId:path.join('-')+'-description',errorId:path.join('-')+'-error'}),EnclosingSchemaContext:passthrough};
const {RuleFieldRow}=component('src/features/mailRules/components/RuleFieldRow.tsx',{
  '@/components/common/Markdown':{Markdown:({source})=>h('span',null,source)},
  '@/components/forms/FieldRow':{FieldLabel:({label})=>h('label',null,label),FieldError:({error})=>h('span',null,error)},
  '@/components/forms/formContext':formContext,'@/extensions/widgets':{widgetTraits:()=>({layout:'side'})},
});
const fieldRowStub=props=>{controls.push(props);return h('div',null,props.formKey?display(`form/${props.formKey}/field/${props.formField.name}`,props.formField.label):props.formField.label);};
const controlStub=props=>{controls.push(props);return h('input',{'aria-label':props.control?.['aria-label'],value:typeof props.value==='string'?props.value:'',readOnly:true});};
const {RuleItemList}=component('src/features/mailRules/components/RuleItemList.tsx',{
  '@/components/ui/button':{Button:passthrough},'@/components/ui/select':{Select:passthrough,SelectContent:passthrough,SelectItem:({children,value})=>h('option',{value},children),SelectTrigger:passthrough,SelectValue:()=>null},
  '@/components/forms/FieldRow':{FieldRow:fieldRowStub,FieldError:({error})=>h('span',null,error)},
  '@/components/forms/FormProvider':{FieldScopeProvider:passthrough},
  '@/components/forms/formLogic':{missingNestedFields:()=>[]},'@/components/forms/formContext':formContext,
  '@/components/forms/widgets/FieldControl':{FieldControl:controlStub},'@/lib/embeddedSchema':embedded,
  '@/lib/format':fmt,'@/lib/schemaResolver':inputs.resolver,'../builder':builder,
  './KeywordInput':{KeywordInput:controlStub},'./RuleFieldRow':{RuleFieldRow},
});
for(const pin of inputs.pins) {
  formSchema=pin.data; activeHash=pin.schemaHash;
  for(const language of ['ru','en','ru']) {
    await app.changeLanguage(language);
    const value={'raw-item-id':{'@type':'Subject',operator:'contains',values:{'raw subject':true}}};
    const before=JSON.stringify(value);let changed;
    const html=render(RuleItemList,{name:'matchAll',objectName:'x:MailRuleCondition',value,onChange:v=>{changed=v;},readOnly:false,invalid:false,itemLabel:n=>'ITEM '+n,addLabel:'ADD'});
    const label=pin.data.schemas['x:MailRuleCondition'].variants.find(v=>v.name==='Subject').label;
    assert.ok(html.includes(display('variant/x:MailRuleCondition/Subject/label',label)));
    assert.equal(JSON.stringify(value),before);
    const control=controls.findLast(c=>c.value==='contains');assert.ok(control);
    control.onChange('is');
    assert.equal(changed['raw-item-id'].operator,'is');
    assert.equal(changed['raw-item-id']['@type'],'Subject');
    assert.deepEqual(JSON.parse(JSON.stringify(changed['raw-item-id'].values)),{'raw subject':true});
    const formKey='x:MailRuleKeywordTest',field=pin.data.fields[formKey].properties.keywords;
    const formField=pin.data.forms[formKey].sections[0].fields[0];
    const rowHtml=render(RuleFieldRow,{field,formField,formKey,fieldOwner:formKey,value:{RAW:true},onChange:()=>{},Edit:controlStub});
    assert.ok(rowHtml.includes(display(`form/${formKey}/field/keywords`,formField.label)));
    assert.ok(rowHtml.includes(display(`field/${formKey}/keywords/description`,field.description)));
  }
}
console.log('PASS Stage49: actual custom rule editor and field row SSR, exact owners, RU/EN, raw callback values');

// RU-49-01: actual list create button and form create/edit title. Synthetic
// stores and leaf controls only; all mutation callbacks remain traps.
const fatal=()=>{throw new Error('Запрещена реальная мутация в SSR');};
let formModel,resolved,pending,massProps,rowProps,formConfirm,selectedCount=1,formProviderProps,allowCreate=true,allMatching=false;
const clicks=[],navigations=[];
const button=p=>{clicks.push(p);return h('button',{onClick:p.onClick},p.children);};
const destroyContents=mod('src/lib/destroyContents.ts',{'@/i18n':app});
const {DynamicForm}=component('src/components/forms/DynamicForm.tsx',{
  '@/lib/destroyContents':destroyContents,
  'react-router-dom':{useNavigate:()=>p=>navigations.push(p)},'@/components/ui/button':{Button:button},
  '@/components/common/ConfirmDialog':{ConfirmDialog:p=>{formConfirm=p;return null;}},
  '@/components/common/FloatingActionBar':{FloatingActionBar:passthrough,FloatingActionDivider:passthrough,FloatingActionDot:passthrough},
  '@/hooks/usePermissions':{useCanAccess:()=>true},'@/lib/objectOptions':{coerceLabel:String},'@/lib/schemaResolver':inputs.resolver,
  '@/components/forms/CreatedValuesDialog':{CreatedValuesDialog:()=>null},'@/components/forms/FormProvider':{FormProvider:p=>{formProviderProps=p;return passthrough(p);}},
  '@/components/forms/FormSections':{FormSections:()=>null},'@/i18n/schemaFormContext':{sectionDisplayContext:fatal},
  '@/components/forms/UnsavedChangesDialog':{UnsavedChangesDialog:()=>null},'@/components/forms/useDynamicForm':{useDynamicForm:()=>formModel},
});
const {Pagination}=component('src/components/lists/Pagination.tsx',{'@/components/ui/button':{Button:button}});
let useListState=()=>({items:[],total:20,state:{filters:[],anchors:[],sort:[]}});
const listStates=component('src/components/lists/ListStates.tsx',{'@/components/ui/button':{Button:button}});
const {DynamicList}=component('src/components/lists/DynamicList.tsx',{
  '@/lib/destroyContents':destroyContents,
  '@/stores/authStore':{useAuthStore:f=>f({activeAccountId:'A'})},
  '@/services/jmap/client':{resolveAccountId:()=> 'A'},
  react:{...React,useState:initial=>[initial,v=>{if(initial===null)pending=v;}]},
  'react-router-dom':{useNavigate:()=>p=>navigations.push(p)},'@/components/ui/button':{Button:button},
  '@/components/common/ConfirmDialog':{ConfirmDialog:()=>null},'@/components/common/EnterpriseUpsell':{EnterpriseUpsell:()=>null},
  '@/hooks/usePermissions':{useIsCommunity:()=>false,usePermissionCheckers:()=>({hasObjectPermission:(_prefix,operation)=>operation!=='Create'||allowCreate})},
  '@/hooks/useResolvedView':{useResolvedView:()=>resolved},'@/lib/layout':layout,'@/lib/permissions':{canAccessView:()=>true},'@/lib/schemaResolver':inputs.resolver,
  '@/stores/schemaStore':{useSchemaStore:f=>f({schema:formSchema,viewToSection:{'x:Account/User':'Management','x:Account/Group':'Management','x:Account/Resource':'Management','x:Log':'Management','x:Directory':'Settings','x:NetworkListener':'Settings','x:MailingList':'Management','x:Role':'Management','x:Passkey':'Account','Mailbox':'Account','x:DnsServer':'Settings','x:Certificate':'Settings','x:EventTracingLevel':'Settings','x:ExternalPublicKey/PendingExternalPublicKey':'Settings',...Object.fromEntries(['x:MtaHook','x:MtaMilter','x:MtaInboundThrottle','x:MtaOutboundThrottle','x:MtaQueueQuota','x:MemoryLookupKeyValue','x:MtaConnectionStrategy'].map(name=>[name,'Settings']))}})},
  './FilterBar':{FilterBar:()=>null},'./ListTable':{ListTable:p=>p.renderRowActions?.({},'raw-id','RAW_NAME')??null},
  './ListStates':listStates,'./MassActionBar':{MassActionBar:p=>{massProps=p;return null;}},
  './Pagination':{Pagination},'./RowActions':{RowActions:p=>{rowProps=p;return null;}},'./SelectionBanner':{SelectionBanner:()=>null},
  './listActions':{itemActionHref:fatal,resolveItemActions:()=>[{kind:'mutation',key:'delete',action:{type:'delete',label:'Delete'}}],resolveMassActions:()=>[{type:'delete',label:'Delete'}]},
  './listQuery':{getListFields:()=>({}),itemId:()=>null,itemLabel:()=>''},
  './useDynamicList':{useDynamicList:(...args)=>useListState(...args)},
  './useListActions':{useListActions:()=>({pending:false,runMassAction:fatal,runItemAction:fatal})},
  './useListSelection':{useListSelection:()=>({selectedIds:Array.from({length:selectedCount},(_,i)=>'raw-'+i),allMatching,pageState:'partial'})},
});
const resolvedView=(s,name)=>{
  const object=inputs.resolver.resolveObject(s,name);
  return {object,resolvedSchema:inputs.resolver.resolveSchema(s,object.objectName),list:inputs.resolver.resolveList(s,name,object.objectName)};
};
for(const pin of inputs.pins)for(const hash of [pin.schemaHash,'unknown'])for(const language of ['ru','en','ru']) {
  formSchema=pin.data;activeHash=hash;await app.changeLanguage(language);
  const localized=language==='ru'&&hash!=='unknown';
  for(const [name,noun,formName] of [['x:Account/Resource','ресурс','x:ResourceAccount'],['x:MailRule','почтовое правило','x:MailRule']]) {
    resolved=resolvedView(pin.data,name);
    const data={name:'RAW_NAME',description:'RAW_NAME',...(resolved.list.labelProperty?{[resolved.list.labelProperty]:'RAW_NAME'}:{})};
    const initialData=JSON.stringify(data);
    formModel={schema:pin.data,resolved,mode:'create',isSingleton:false,state:{data,original:{},fieldErrors:{},variant:'Resource'},parentForm:null,variantForm:pin.data.forms[formName],sections:[],guard:{},save:fatal,remove:fatal};
    const create=language==='en'?'Create '+resolved.list.singularName:localized?'Создать '+noun:'Создать';
    assert.ok(render(DynamicForm,{viewName:name,objectId:null}).includes('>'+create+'</h1>'));
    formModel.mode='edit';
    const edit=(language==='en'?'Edit '+resolved.list.singularName:localized?'Изменить '+noun:'Изменить')+(resolved.list.labelProperty?': RAW_NAME':'');
    const editHtml=render(DynamicForm,{viewName:name,objectId:'raw-id'});
    assert.ok(editHtml.includes('>'+edit+'</h1>'),name+': '+editHtml.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1]+' expected '+edit);
    assert.ok(formConfirm.title.includes(display(`list/${name}/singular`,resolved.list.singularName).replace(/^./,c=>c.toUpperCase())));
    assert.equal(JSON.stringify(data),initialData);
    if(name==='x:Account/Resource') {
      for(selectedCount of [1,2,5]) {
        clicks.length=0;pending=massProps=rowProps=null;
        assert.ok(render(DynamicList,{viewName:name}).includes(create));
        const createButton=clicks.find(p=>JSON.stringify(p.children)?.includes(create));assert.ok(createButton);createButton.onClick();
        assert.equal(navigations.at(-1),'/Management/x:Account/Resource/new');
        massProps.onSelect({type:'delete',label:'Delete'},'delete');
        assert.ok(pending.title.includes(String(selectedCount)));
        assert.ok(pending.title.includes(display(`list/${name}/${selectedCount===1?'singular':'plural'}`,selectedCount===1?resolved.list.singularName:resolved.list.pluralName)));
        rowProps.onMutation({kind:'mutation',key:'delete',action:{type:'delete',label:'Delete'}});
        assert.ok(pending.description.includes('RAW_NAME'));
      }
    }
  }
  const footer=render(Pagination,{range:{from:1,to:5,hasPrev:false,hasNext:true},total:20,count:5,pluralName:'resources',onPrev:fatal,onNext:fatal});
  assert.ok(footer.includes(language==='ru'?'Показано 1–5 из 20':'Showing 1-5 of 20 resources'),footer);
}
console.log('PASS Stage49 grammar: actual Resource button and Resource/MailRule create/edit titles, deletion/count labels, RU/EN/RU, unknown hash, raw route/data preserved');

// Operator-approved Directory: full create captions are not the edit/delete noun.
// Real DynamicList/DynamicForm with isolated controls, no network or mutation.
let directoryCases=0;
for(const pin of [...historicalPins,...inputs.pins,...loadWebuiRuStage53Pins()]) {
  const intact=JSON.stringify(pin.data);
  for(const hash of [pin.schemaHash,'unknown']) for(const language of ['ru','en','ru']) {
    activeHash=hash;await app.changeLanguage(language);
    for(const drift of [false,true]) {
      formSchema=drift?structuredClone(pin.data):pin.data;
      if(drift)formSchema.lists['x:Directory'].singularName='directory changed';
      resolved=resolvedView(formSchema,'x:Directory');
      const raw=resolved.list.singularName,localized=language==='ru'&&hash!=='unknown';
      const custom=localized&&!drift;
      const buttonText=custom?'Подключить внешний каталог':language==='en'?'Create '+raw:'Создать';
      const formText=custom?'Подключение внешнего каталога':language==='en'?'Create '+raw:'Создать';
      const data={description:'RAW_DIRECTORY'};
      formModel={schema:formSchema,resolved,mode:'create',isSingleton:false,state:{data,original:{},fieldErrors:{},variant:'Ldap'},parentForm:formSchema.forms['x:Directory'],variantForm:formSchema.forms['x:LdapDirectory'],sections:[],guard:{},save:fatal,remove:fatal};
      assert.ok(render(DynamicForm,{viewName:'x:Directory',objectId:null}).includes('>'+formText+'</h1>'),formText);
      formModel.mode='edit';
      const edit=custom?'Изменить внешний каталог':language==='en'?'Edit '+raw:'Изменить';
      assert.ok(render(DynamicForm,{viewName:'x:Directory',objectId:'raw-id'}).includes('>'+edit+': RAW_DIRECTORY</h1>'),edit);
      for(const allowed of [false,true]) {
        allowCreate=allowed;clicks.length=0;
        const html=render(DynamicList,{viewName:'x:Directory'});
        assert.ok(html.includes(localized?'Внешние каталоги':'Directories'));
        assert.ok(html.includes(localized?'Управление внешними каталогами':'Manage directories'));
        const button=clicks.find(p=>JSON.stringify(p.children)?.includes(buttonText));
        assert.equal(!!button,allowed,buttonText);
        if(button){button.onClick();assert.equal(navigations.at(-1),'/Settings/x:Directory/new');}
      }
      assert.equal(JSON.stringify(data),'{"description":"RAW_DIRECTORY"}');
      assert.equal(display('nav/link/Settings/x:Directory','Directories'),localized?'Внешние каталоги':'Directories');
      assert.equal(display('nav/container/Management/Directory','Directory'),localized?'Каталог':'Directory');
      for(const [slot,value] of [['plural','directories'],['singular',raw]])
        assert.equal(display('list/x:Directory/'+slot,value),localized&&(slot==='plural'||!drift)?slot==='plural'?'внешние каталоги':'внешний каталог':value);
      directoryCases++;
    }
  }
  assert.equal(JSON.stringify(pin.data),intact);
}
allowCreate=true;
assert.equal(directoryCases,72);
console.log('PASS Directory: 72 exact-schema/RU-EN-RU/unknown/original-drift cases; actual list, form create/edit, Create ACL, raw route/data and unchanged Management Directory.');


// Stage51B: real form and list confirmation paths (never confirm mutation).
let deletionCases=0;
for(const pin of inputs.pins)for(const language of ['ru','en'])for(const name of ['Mailbox','Calendar','AddressBook','x:Account/Resource']){
  formSchema=pin.data;activeHash=pin.schemaHash;await app.changeLanguage(language);
  resolved=resolvedView(pin.data,name);
  const notice=destroyContents.destroyContentsNotice(resolved.object.objectName);
  assert.equal(notice!==null,!name.startsWith('x:'),name);
  const data={name:'RAW_NAME',description:'RAW_NAME',...(resolved.list.labelProperty?{[resolved.list.labelProperty]:'RAW_NAME'}:{})};
  formModel={schema:pin.data,resolved,mode:'edit',isSingleton:false,state:{data,original:{},fieldErrors:{}},parentForm:null,variantForm:pin.data.forms[name]??pin.data.forms['x:ResourceAccount'],sections:[],guard:{},save:fatal,remove:fatal,canUpdate:true,canDestroy:true};
  render(DynamicForm,{viewName:name,objectId:'raw-id'});
  assert.equal(formConfirm.description, destroyContents.withDestroyContentsNotice(t('form.deleteDescription',{name:display('list/'+name+'/singular',resolved.list.singularName).toLowerCase()}),resolved.object.objectName));
  for(allMatching of [false,true]){
    pending=massProps=rowProps=null;selectedCount=2;
    render(DynamicList,{viewName:name});
    massProps.onSelect({type:'delete',label:'Delete'},'delete');
    if(notice)assert.ok(pending.description.endsWith(notice),name+' mass destruction');
    else assert.ok(!pending.description.includes('destroyContents.'));
    assert.equal(pending.destructive,true);
    rowProps.onMutation({kind:'mutation',key:'delete',action:{type:'delete',label:'Delete'}});
    assert.ok(pending.description.includes('RAW_NAME'));
    if(notice)assert.ok(pending.description.endsWith(notice),name+' item destruction');
    deletionCases++;
  }
}
allMatching=false;selectedCount=1;
assert.equal(deletionCases,32);
console.log('PASS Stage51B actual list/form single, selected and all-matching delete confirmations; 32 scenarios, no mutations.');

// Stage51B: optional mail-rule groups retain their order, even if empty.
const ruleButtons=[], ruleLists=[];
let ruleSchema=inputs.pins[0].data, rulePatch;
const {RuleBuilderRow}=component('src/features/mailRules/components/RuleBuilder.tsx',{
  '@/components/ui/button':{Button:p=>{ruleButtons.push(p);return h('button',null,p.children);}},
  '@/components/forms/FieldRow':{FieldError:()=>null},'@/components/forms/FormProvider':{FieldScopeProvider:passthrough},
  '@/components/values/FieldValue':{ValueRow:()=>null},
  '@/components/forms/formContext':{fieldIds:()=>({errorId:'error'}),useFormContext:()=>({schema:ruleSchema,idPrefix:'rule'})},
  '@/components/forms/formLogic':{missingNestedFields:()=>[]},'@/hooks/usePermissions':{usePermissionCheckers:()=>({hasPermission:()=>true})},
  '@/lib/embeddedSchema':embedded,'@/lib/schemaResolver':inputs.resolver,
  '../account':{useRuleAccountId:()=>null},'../builder':builder,'../model':model,
  '../mailboxes':mod('src/features/mailRules/mailboxes.ts'),'../queries':{useMailboxOptions:()=>({status:'ready',options:[]})},
  '../summary':summary,'./ActionForm':{ActionForm:()=>null},
  './RuleItemList':{RuleItemList:p=>{ruleLists.push(p);return h('span',{'data-group':p.name},p.addLabel);}},
});
let orderedRuleCases=0;
for(const pin of inputs.pins)for(const language of ['ru','en'])for(const any of [false,true])for(const none of [false,true])for(const readOnly of [false,true]){
  ruleSchema=pin.data;activeHash=pin.schemaHash;await app.changeLanguage(language);
  const item={'@type':'Subject',operator:'contains',values:{'RAW_VALUE':true}};
  const data={conditions:{matchAll:{a:item},matchAny:any?{b:item}:{},matchNone:none?{c:item}:{}},actions:{}};
  const old=JSON.stringify(data);ruleButtons.length=ruleLists.length=0;rulePatch=null;
  const html=render(RuleBuilderRow,{data,errors:{},readOnly,onFieldChange:(...args)=>{rulePatch=args;}});
  const presentAny=any||!readOnly,presentNone=none||!readOnly;
  const a=html.indexOf(any?'data-group="matchAny"':t('mailRules.builder.addAlternative'));
  const n=html.indexOf(none?'data-group="matchNone"':t('mailRules.builder.addException'));
  assert.equal(a>=0,presentAny);assert.equal(n>=0,presentNone);
  if(presentAny&&presentNone)assert.ok(a<n,'alternative must precede exception');
  assert.ok(ruleLists.every(p=>p.readOnly===readOnly));
  if(!readOnly&&!any){
    const button=ruleButtons.find(p=>JSON.stringify(p.children).includes(t('mailRules.builder.addAlternative')));
    assert.ok(button);button.onClick();assert.equal(rulePatch[0],'conditions');
    assert.equal(Object.keys(rulePatch[1].matchAny).length,1);
    assert.deepEqual(JSON.parse(JSON.stringify(rulePatch[1].matchNone)),data.conditions.matchNone);
  }
  assert.equal(JSON.stringify(data),old);orderedRuleCases++;
}
assert.equal(orderedRuleCases,32);
console.log('PASS Stage51B: actual RuleBuilderRow 32 ordered-group/read-only RU/EN scenarios, raw unchanged, mock callback only.');

// Stage50: editorial correction census. Derive expected listener corrections
// independently from the historical catalogs (not from the new override table).
const oldCatalogue=parse('src/i18n/schema/ru.json');
const oldPermission=parse('src/i18n/schema/permission_ru.json');
const listenerRows=Object.entries(oldCatalogue.entries).filter(([,e])=>/слушател/i.test(e.ru));
assert.equal(listenerRows.length,45);
assert.ok(!oldCatalogue.scopedEntries.some(e=>/слушател/i.test(e.ru)));
assert.ok(!Object.values(parse('src/i18n/schema/webuiRu-1.2.json').entries).some(e=>/слушател/i.test(e.ru)));
const newWord=s=>s.replaceAll('Слушател','Прослушивател').replaceAll('слушател','прослушивател');
const expectedEditorial=Object.fromEntries(listenerRows.map(([slot,e])=>[slot,newWord(e.ru)]));
Object.assign(expectedEditorial,{
  'variant/x:Account/User/label':'Пользователь','variant/x:Account/Group/label':'Группа',
  'variant/x:Account/Resource/label':'Ресурс','nav/container/Settings/MTA':'Почтовый транспорт',
});
assert.deepEqual(Object.keys(historicalStage50.webuiRuStage50Editorial).sort(),Object.keys(expectedEditorial).sort());
assert.equal(Object.keys(expectedEditorial).length,49);
const seenEditorial=new Set();
let pairBindings=0, correctedBindings=0;
for(const pairs of [previousPairs,currentPairs])for(const row of pairs.values())for(const binding of row.locations) {
  const {slot,original}=row, hash=binding.schemaHash;
  const before=schema.stage49SchemaText(hash,'ru',slot,original);
  const correction=historicalStage50.webuiRuStage50Editorial[slot];
  const expected=Object.hasOwn(expectedEditorial,slot)&&before!==original?expectedEditorial[slot]:before;
  const actual=historicalStage50.stage50SchemaText(hash,'ru',slot,original);
  assert.equal(actual,expected,slot+' '+hash);
  if(expected!==before){
    assert.equal(correction.before,before,slot);seenEditorial.add(slot);correctedBindings++;
    assert.equal(schema.schemaText(hash,'ru-RU',slot,original),revised(slot,original,expected));
    for(const lang of ['en','de'])assert.equal(schema.schemaText(hash,lang,slot,original),original);
    assert.equal(schema.schemaText('unknown','ru',slot,original),original);
    assert.equal(schema.schemaText(hash,'ru',slot,original+' changed'),original+' changed');
  }
  pairBindings++;
}
assert.deepEqual([...seenEditorial].sort(),Object.keys(expectedEditorial).sort());
// The actual permission widget tries permissionDisplayLabel after schema display,
// so the already localized label must stay unchanged; raw permission IDs never change.
const permission=mod('src/i18n/schemaPermissionText.ts',{'./schema/permission_ru.json':oldPermission});
const listenerPermissions=Object.entries(oldPermission.entries).filter(([,e])=>/слушател/i.test(e.ru));
assert.equal(listenerPermissions.length,5);
for(const pin of [...inputs.pins,...parse('scripts/data/pinned-schema-manifest.json').schemas]){
  for(const [name,e] of listenerPermissions){
    const localized=schema.schemaText(pin.schemaHash,'ru','enum/Permission/'+name+'/label',e.original);
    assert.equal(permission.permissionDisplayLabel(name,localized),newWord(e.ru),name);
    assert.equal(schema.schemaText(pin.schemaHash,'en','enum/Permission/'+name+'/label',e.original),e.original);
  }
  assert.equal(schema.schemaActionName(pin.schemaHash,'ru','list/x:NetworkListener/singular','listener'),'прослушиватель');
  assert.equal(schema.schemaActionName(pin.schemaHash,'en','list/x:NetworkListener/singular','listener'),'listener');
  assert.equal(schema.schemaActionName(pin.schemaHash,'ru','list/x:NetworkListener/singular','listener changed'),null);
}
assert.equal(schema.schemaActionName('unknown','ru','list/x:NetworkListener/singular','listener'),null);
console.log('PASS Stage50: 49 editorial slots; '+correctedBindings+' corrected / '+pairBindings+' total pinned edition bindings; unchanged fallback, five permissions and listener action case.');
// Second pass: previous overlay stays unchanged; test all pinned pairs and exact new bindings.
const second=historicalStage50.webuiRuStage50Editorial2;
assert.equal(Object.keys(second).length,96);
const seenSecond=new Set();let secondBindings=0;
for(const pairs of [previousPairs,currentPairs])for(const row of pairs.values())for(const binding of row.locations) {
  const {slot,original}=row, hash=binding.schemaHash;
  const prior=historicalStage50.stage50SchemaText(hash,'ru',slot,original);
  const e=Object.hasOwn(second,slot)?second[slot]:null;
  const applied=e && e.original===original && e.before===prior;
  assert.equal(historicalStage50.stage50SecondSchemaText(hash,'ru',slot,original),applied?e.ru:prior,slot+' '+hash);
  if(applied){
    assert.equal(oldCatalogue.entries[slot].original,original);
    assert.equal(oldCatalogue.entries[slot].ru,prior);
    assert.equal(historicalStage50.stage50SecondSchemaText(hash,'ru-RU',slot,original),e.ru);
    for(const lang of ['en','de'])assert.equal(historicalStage50.stage50SecondSchemaText(hash,lang,slot,original),original);
    assert.equal(historicalStage50.stage50SecondSchemaText('unknown','ru',slot,original),original);
    assert.equal(historicalStage50.stage50SecondSchemaText(hash,'ru',slot,original+' changed'),original+' changed');
    seenSecond.add(slot);secondBindings++;
  }
}
assert.deepEqual([...seenSecond].sort(),Object.keys(second).sort());
const secondActions=[
  ['x:MtaHook','hook','веб-хук MTA'],
  ['x:MtaMilter','milter','фильтр Milter'],
  ['x:MtaInboundThrottle','throttle','лимит скорости приёма'],
  ['x:MtaOutboundThrottle','throttle','лимит скорости отправки'],
  ['x:MtaQueueQuota','quota','квоту очереди'],
  ['x:MemoryLookupKeyValue','key','пару'],
];
const secondLabels={
  'nav/link/Settings/x:MtaHook':'Веб-хуки MTA',
  'nav/container/Settings/MTA/Rates & Quotas':'Лимиты и квоты',
  'nav/link/Settings/x:MtaInboundThrottle':'Лимиты приёма',
  'nav/link/Settings/x:MtaOutboundThrottle':'Лимиты отправки',
  'list/x:MtaInboundThrottle/title':'Лимиты скорости приёма',
  'list/x:MtaOutboundThrottle/title':'Лимиты скорости отправки',
  'nav/link/Settings/x:MemoryLookupKeyValue':'Пары ключ–значение',
  'list/x:MemoryLookupKeyValue/title':'Пары «ключ — значение» в памяти',
  'nav/link/Settings/x:Metrics/CollectorOtel':'OpenTelemetry',
  'nav/link/Settings/x:Metrics/CollectorPrometheus':'Prometheus',
  'form/x:Metrics/CollectorOtel/title':'Сбор метрик OpenTelemetry',
  'form/x:Metrics/CollectorPrometheus/title':'Сбор метрик Prometheus',
};
for(const pin of [...inputs.pins,...parse('scripts/data/pinned-schema-manifest.json').schemas]){
  for(const [slot,ru] of Object.entries(secondLabels))
    assert.equal(historicalStage50.stage50SecondSchemaText(pin.schemaHash,'ru',slot,oldCatalogue.entries[slot].original),ru);
  for(const [name,original,noun] of secondActions){
    const slot='list/'+name+'/singular';
    assert.equal(schema.schemaActionName(pin.schemaHash,'ru',slot,original),noun);
    assert.equal(schema.schemaActionName(pin.schemaHash,'en',slot,original),original);
    assert.equal(schema.schemaActionName(pin.schemaHash,'ru',slot,original+' changed'),null);
    assert.equal(schema.schemaActionName('unknown','ru',slot,original),null);
  }
}
console.log('PASS Stage50 second editorial pass: '+seenSecond.size+' slots / '+secondBindings+' exact bindings; six action cases and twelve operator menu/title labels.');
let secondFormCases=0;
for(const pin of inputs.pins)for(const language of ['ru','en','ru']){
  formSchema=pin.data;activeHash=pin.schemaHash;await app.changeLanguage(language);
  for(const [name,original,noun] of secondActions){
    resolved=resolvedView(pin.data,name);
    const data={name:'RAW_NAME',description:'RAW_NAME',...(resolved.list.labelProperty?{[resolved.list.labelProperty]:'RAW_NAME'}:{})};
    const initialData=JSON.stringify(data);
    formModel={schema:pin.data,resolved,mode:'create',isSingleton:false,state:{data,original:{},fieldErrors:{}},parentForm:null,variantForm:pin.data.forms[name],sections:[],guard:{},save:fatal,remove:fatal};
    const create=language==='ru'?'Создать '+noun:'Create '+original;
    clicks.length=0;
    const listHtml=render(DynamicList,{viewName:name});
    assert.ok(listHtml.includes(create),name+' missing button '+create);
    const createButton=clicks.find(p=>JSON.stringify(p.children)?.includes(create));assert.ok(createButton);
    createButton.onClick();assert.equal(navigations.at(-1),'/Settings/'+name+'/new');
    assert.ok(render(DynamicForm,{viewName:name,objectId:null}).includes('>'+create+'</h1>'),name+' create title');
    formModel.mode='edit';
    const edit=(language==='ru'?'Изменить '+noun:'Edit '+original)+(resolved.list.labelProperty?': RAW_NAME':'');
    assert.ok(render(DynamicForm,{viewName:name,objectId:'raw-id'}).includes('>'+edit+'</h1>'),name+' edit title');
    assert.equal(JSON.stringify(data),initialData);
    secondFormCases++;
  }
}
console.log('PASS Stage50 second pass: '+secondFormCases+' actual list/create/edit SSR cases, raw routes and fixture data unchanged.');



// Real VariantSelect with synthetic form state. Raw variant values, selected
// radio, and segmented control must survive RU -> EN -> RU.
const {VariantSelect}=component('src/components/forms/VariantSelect.tsx',{
    '@/components/ui/combobox':{Combobox:({options})=>h('div',null,options.map(o=>h('span',{key:o.value,'data-option':o.value},o.label)))},
  '@/components/ui/select':{Select:passthrough,SelectContent:passthrough,SelectItem:passthrough,SelectTrigger:passthrough,SelectValue:()=>null},
  '@/components/forms/FieldRow':{FieldLabel:({label})=>h('label',null,label)},
  '@/components/forms/formContext':{...formContext,useInPanel:()=>false},
  '@/components/forms/formLogic':{VARIANT_FIELD:'@type'},
});
for(const pin of inputs.pins){
  activeHash=pin.schemaHash;
  const variants=pin.data.schemas['x:Account'].variants;
  const before=JSON.stringify(variants);
  for(const language of ['ru','en','ru']){
    await app.changeLanguage(language);
    const html=render(VariantSelect,{label:'Account type',variantScope:'x:Account',variants,value:'Resource',onChange:fatal,readOnly:false});
    assert.ok(html.includes('role="radiogroup"')&&html.includes('aria-checked="true"'),html);
    for(const v of variants)assert.ok(html.includes('>'+ (language==='ru'?revised('variant/x:Account/'+v.name+'/label',v.label,expectedEditorial['variant/x:Account/'+v.name+'/label']):v.label)+'</button>'),v.name);
    assert.equal(JSON.stringify(variants),before);
    useSchemaStore.getState().setSchema(pin.data,pin.schemaHash);
    useSchemaStore.getState().setDisplayLanguage(language);
    assert.ok(useSchemaStore.getState().searchIndex.some(e=>e.text===(language==='ru'?'Прослушиватели':'Listeners')));
  }
}

// Structured JMAP error -> actual useDynamicList -> actual DynamicList -> actual
// ListError. Only network/data/router boundaries are mocked, with no requests.
const errorTypes=mod('src/services/errors.ts');
const errorFormatter=mod('src/lib/jmapErrors.ts',{'@/services/errors':errorTypes,'@/i18n':app});
let query;
const hook=mod('src/components/lists/useDynamicList.ts',{
  react:{useEffect:()=>{}},'react-router-dom':{useSearchParams:()=>[new URLSearchParams(),fatal]},
  '@/data/objects':{useJmapList:()=>query},'@/lib/jmapErrors':errorFormatter,'@/services/errors':errorTypes,
  './listQuery':{
    LIST_PAGE_SIZE:50,buildListFilter:()=>undefined,buildListPageParams:()=>({}),buildListSort:()=>undefined,
    effectiveSort:()=>null,isStrandedPage:()=>false,itemId:()=>null,
    pageRange:()=>({from:0,to:0,hasPrev:false,hasNext:false}),
  },
  './listUrlState':{listStateKey:()=>'',parseListSearch:()=>({filters:{},sort:null,anchors:[]}),serializeListSearch:()=>new URLSearchParams(),nextSort:()=>null},
});
useListState=hook.useDynamicList;
const rawLog='No log tracers configured on the server';
const method=(type,description)=>new errorTypes.JmapMethodError('x:Log/query','0',{type,description});
const known=method('invalidArguments',rawLog);
const cases=[
  ['x:Log',known,true],
  ['x:Domain',known,false],
  ['x:Log',method('invalidArguments',rawLog+'.'),false],
  ['x:Log',method('serverFail',rawLog),false],
  ['x:Log',method('futureUnknown',rawLog),false],
  ['x:Log',method('invalidArguments','Other diagnostic'),false],
  ['x:Log',method('invalidArguments',null),false],
  ['x:Log',new errorTypes.ApiError(403,'Forbidden',{detail:rawLog}),false],
];
formSchema=inputs.pins[0].data;activeHash=inputs.pins[0].schemaHash;
assert.ok(formSchema.lists['x:Log']);
for(const lang of ['ru','en','ru']){
  await app.changeLanguage(lang);
  for(const [name,error,special] of cases){
    resolved=resolvedView(formSchema,name);
    query={isError:true,error,isFetching:false,isPending:false,isSuccess:false,data:{list:[],total:0,position:0},refetch:()=>{}};
    const state=hook.useDynamicList(resolved.object.objectName,resolved.list,'A');
    assert.equal(state.webuiRuNoLogTracers,special);
    const expected=special?t('webuiRu.logs.noTracersConfigured',rawLog):errorFormatter.errorMessage(error);
    const html=render(DynamicList,{viewName:name});
    assert.ok(html.includes('role="alert"'),html);
    assert.ok(html.includes(expected),name+' '+lang+' '+expected);
    if(special&&lang==='ru')assert.ok(!html.includes(rawLog)&&!html.includes(t('jmapErrors.invalidArguments')));
    assert.equal(query.error,error);
  }
}
console.log('PASS Stage50: real VariantSelect RU/EN/RU and actual hook/list/alert with 24 structured error scenarios; no server/browser claims.');

// Source-executed sidebar behavior with synthetic browser boundaries (not browser layout).
const navTree=mod('src/components/layout/navTree.ts');
const navPresentation=mod('src/components/layout/webuiRuNavPresentation.ts',{'@/i18n/webuiRuSchemaText':schema});
const data=inputs.pins[0].data;
const sidebarChanges=[];
let captured=false,hoverState=false,overflowMeasure,cleaned=false,refElement={clientWidth:100,scrollWidth:180};
let sidebarEffects=true;
const sidebarDeps={
  react:{...React,useState:initial=>[sidebarEffects?hoverState:initial,v=>{hoverState=v;}],
    useRef:()=>({current:sidebarEffects?refElement:null}),
    useEffect:callback=>{if(sidebarEffects)overflowMeasure=callback();},useId:()=> 'test-id'},
  'react-router-dom':{Link:passthrough,useLocation:()=>({pathname:'/Settings/x:MtaInboundThrottle'}),useNavigate:()=>fatal},
  '@/components/ui/button':{Button:button},'@/components/common/DynamicIcon':{DynamicIcon:()=>null},
  '@/components/common/EnterpriseUpsell':{EnterpriseUpsell:()=>null},
  '@/components/ui/collapsible':{Collapsible:passthrough,CollapsibleContent:passthrough,CollapsibleTrigger:passthrough},
  '@/components/ui/tooltip':{Tooltip:passthrough,TooltipContent:passthrough,TooltipTrigger:passthrough},
  '@/stores/uiStore':{useUIStore:f=>f({activeSection:'Settings',sidebarOpen:true,setSidebarOpen:fatal,setActiveSection:fatal})},
  './navTree':navTree,'./webuiRuNavPresentation':navPresentation,'./sidebarContext':{SIDEBAR_ID:'sidebar',SidebarNavContext:passthrough,useSidebarNav:fatal},
  './useLayoutNavigation':{useLayoutNavigation:()=>({layouts:data.layouts,schemaHash:inputs.pins[0].schemaHash,isVisible:()=>true,isLocked:()=>false,landingPath:fatal})}
};
let observerCallback;
const {Sidebar,WebuiRuNavOverflowHint}=component('src/components/layout/Sidebar.tsx',sidebarDeps,{
  window:{addEventListener:()=>{},removeEventListener:()=>{cleaned=true;},matchMedia:()=>({matches:false})},
  document:{fonts:{ready:Promise.resolve()}},
  ResizeObserver:class{constructor(cb){observerCallback=cb;}observe(){}disconnect(){cleaned=true;}}
});
const hintProps={text:'Очень длинная подпись',children:label=>h('button',null,label)};
const hiddenHint=WebuiRuNavOverflowHint(hintProps);
assert.equal(hoverState,true,'measure clipped label');
assert.equal(hiddenHint.props.children[1],false,'initial render no hint before measurement');
const visibleHint=WebuiRuNavOverflowHint(hintProps);
assert.equal(visibleHint.props.children[1].props.children,hintProps.text);
refElement.clientWidth=200;observerCallback();assert.equal(hoverState,false,'growing panel clears overflow');
overflowMeasure();assert.equal(cleaned,true);
sidebarEffects=false;
const tree=Sidebar({width:240,maxWidth:520,onWidthChange:w=>sidebarChanges.push(w)});
const handle=tree.props.children.find(child=>child?.props?.role==='separator');
assert.ok(handle);assert.equal(handle.props['aria-valuenow'],240);assert.equal(handle.props['aria-valuemax'],520);
const eventTarget={focus(){},setPointerCapture(){captured=true;},hasPointerCapture(){return captured;}};
const event={button:0,isPrimary:true,clientX:252,pointerId:7,currentTarget:eventTarget,preventDefault(){}};
handle.props.onPointerDown(event);
handle.props.onPointerMove({...event,clientX:452});
assert.equal(sidebarChanges.at(-1),440);
handle.props.onLostPointerCapture();handle.props.onPointerMove({...event,clientX:500});assert.equal(sidebarChanges.at(-1),440);
for(const [key,width] of [['ArrowLeft',228],['ArrowRight',252],['Home',200],['End',520]]) {
  handle.props.onKeyDown({key,preventDefault(){}});assert.equal(sidebarChanges.at(-1),width);
}
handle.props.onDoubleClick();assert.equal(sidebarChanges.at(-1),240);
assert.match(read('src/pages/AdminPanel.tsx'),/useState\(240\)/);
assert.match(read('src/pages/AdminPanel.tsx'),/Math\.max\(200, Math\.min\(sidebarMax, Math\.round\(width\)\)\)/);
assert.match(read('src/pages/AdminPanel.tsx'),/md:ml-\[calc\(var\(--webui-ru-sidebar-width\)\+12px\)\]/);
assert.match(read('src/components/layout/TopBar.tsx'),/md:w-\[calc\(var\(--webui-ru-sidebar-width,240px\)-12px\)\]/);
assert.ok(!read('src/pages/AdminPanel.tsx').includes('localStorage'));
console.log('PASS Stage50 sidebar: synthetic clipping measurement, conditional full text, drag/capture and keyboard handlers, default reset and layout source contract; actual browser pending.');

// Third operator editorial pass: compare live dispatcher to frozen second overlay on every pinned pair.
const expectedThird={
  "nav/container/Settings/Files & Sharing": "Файлы и доступ",
  "nav/link/Settings/x:Enterprise": "Лицензия",
  "nav/link/Settings/x:MemoryLookupKey": "Ключи",
  "list/x:MemoryLookupKey/title": "Ключи в памяти",
  "nav/link/Settings/x:BlockedIp": "Заблокированные IP",
  "nav/link/Settings/x:AllowedIp": "Разрешённые IP",
  "nav/container/Settings/Storage": "Хранилища",
  "nav/container/Settings/Storage/Data Retention": "Сроки хранения",
  "nav/link/Settings/x:DataRetention/DataExpunge": "Автоудаление",
  "nav/link/Settings/x:SenderAuth": "Проверки",
  "nav/link/Settings/x:MtaConnectionStrategy": "Подключения",
  "list/x:MtaConnectionStrategy/title": "Профили исходящих подключений",
  "list/x:MtaConnectionStrategy/singular": "профиль",
  "list/x:MtaConnectionStrategy/plural": "профили",
  "list/x:MtaConnectionStrategy/subtitle": "Управление профилями исходящих подключений",
  "form/x:MtaConnectionStrategy/section/section-0": "Профиль подключения",
  "field/x:MtaConnectionStrategy/description/description": "Краткое описание профиля подключения",
  "field/x:MtaConnectionStrategy/ehloHostname/description": "Переопределяет имя узла EHLO при подключении с использованием этого профиля",
  "field/x:MtaConnectionStrategy/name/description": "Краткий идентификатор профиля",
  "object/x:MtaConnectionStrategy/description": "Определяет профиль подключения для исходящей доставки сообщений.",
  "field/x:MtaOutboundStrategy/connection/description": "Выражение, возвращающее профиль подключения для доставки сообщений на удалённые серверы SMTP",
  "nav/container/Settings/Spam Filter/DNSBL": "DNSBL",
  "nav/link/Settings/x:Encryption/EncryptionStorage": "Хранение",
  "form/x:MemoryLookupKey/field/isGlobPattern": "Маска ключа",
  "field/x:MemoryLookupKey/isGlobPattern/description": "Использовать ключ как маску с подстановочными символами * и ?",
  "form/x:MemoryLookupKeyValue/field/isGlobPattern": "Маска ключа",
  "field/x:MemoryLookupKeyValue/isGlobPattern/description": "Использовать ключ как маску с подстановочными символами * и ?"
};

const third=historicalStage50.webuiRuStage50Editorial3;
assert.equal(Object.keys(third).length,27);
assert.deepEqual(Object.keys(third).sort(),Object.keys(expectedThird).sort());
const seenThird=new Set(),bindingsBySlot=new Map();let thirdBindings=0, allBindings=0;
for(const pairs of [previousPairs,currentPairs])for(const row of pairs.values())for(const binding of row.locations) {
  const {slot,original}=row,hash=binding.schemaHash;
  const prior=historicalStage50.stage50SecondSchemaText(hash,'ru',slot,original);
  const e=third[slot];
  const applied=e && e.original===original && e.before===prior;
  assert.equal(historicalStage50.stage50ThirdSchemaText(hash,'ru',slot,original),applied?expectedThird[slot]:prior,slot);
  if(applied){
    assert.equal(e.ru,expectedThird[slot]);
    assert.equal(oldCatalogue.entries[slot].original,original);
    assert.equal(oldCatalogue.entries[slot].ru,prior);
    assert.equal(historicalStage50.stage50ThirdSchemaText(hash,'ru-RU',slot,original),expectedThird[slot]);
    assert.equal(historicalStage50.stage50ThirdSchemaText(hash,'en',slot,original),original);
    assert.equal(historicalStage50.stage50ThirdSchemaText(hash,'de',slot,original),original);
    assert.equal(historicalStage50.stage50ThirdSchemaText('unknown','ru',slot,original),original);
    assert.equal(historicalStage50.stage50ThirdSchemaText(hash,'ru',slot,original+' changed'),original+' changed');
    seenThird.add(slot);thirdBindings++;bindingsBySlot.set(slot,(bindingsBySlot.get(slot)??0)+1);
  }
  allBindings++;
}
assert.deepEqual([...seenThird].sort(),Object.keys(expectedThird).sort());
assert.equal(thirdBindings,106);
for(const [slot,count] of bindingsBySlot)assert.equal(count,slot==='nav/link/Settings/x:Enterprise'?2:4,slot);
for(const pin of [...historicalPins,...inputs.pins]){
  const hash=pin.schemaHash;
  for(const slot of ['form/x:Enterprise/title','list/x:AllowedIp/title','list/x:BlockedIp/title',
    'form/x:DataRetention/DataExpunge/title','form/x:SenderAuth/title','form/x:Encryption/EncryptionStorage/title',
    'nav/link/Settings/x:Email/EmailStorage','form/x:Encryption/EncryptionStorage/section/section-0']){
    const e=oldCatalogue.entries[slot];
    assert.ok(e,slot);
    assert.equal(historicalStage50.stage50ThirdSchemaText(hash,'ru',slot,e.original),e.ru,slot);
  }
  const slot='list/x:MtaConnectionStrategy/singular';
  assert.equal(schema.schemaActionName(hash,'ru',slot,'strategy'),'профиль');
  assert.equal(schema.schemaActionName(hash,'en',slot,'strategy'),'strategy');
  assert.equal(schema.schemaActionName(hash,'ru',slot,'strategy changed'),null);
  assert.equal(schema.schemaActionName('unknown','ru',slot,'strategy'),null);
}
console.log('PASS Stage50 third pass: '+seenThird.size+' slots / '+thirdBindings+' bindings, '+allBindings+' replayed; protected titles and action grammar.');

for(const pin of [...historicalPins,...inputs.pins])for(const language of ['ru','en','ru']){
  formSchema=pin.data;activeHash=pin.schemaHash;await app.changeLanguage(language);
  const name='x:MtaConnectionStrategy';
  resolved=resolvedView(pin.data,name);
  const data={name:'RAW_NAME',description:'RAW_NAME'};
  const raw=JSON.stringify(data);
  formModel={schema:pin.data,resolved,mode:'create',isSingleton:false,state:{data,original:{},fieldErrors:{}},parentForm:null,variantForm:pin.data.forms[name],sections:[],guard:{},save:fatal,remove:fatal};
  const create=language==='ru'?'Создать профиль':'Create strategy';
  clicks.length=0;
  const listHtml=render(DynamicList,{viewName:name});
  assert.ok(listHtml.includes(create)&&listHtml.includes(language==='ru'?'Профили исходящих подключений':'Connection Strategies'));
  const createButton=clicks.find(p=>JSON.stringify(p.children)?.includes(create));assert.ok(createButton);
  createButton.onClick();assert.equal(navigations.at(-1),'/Settings/'+name+'/new');
  assert.ok(render(DynamicForm,{viewName:name,objectId:null}).includes('>'+create+'</h1>'));
  formModel.mode='edit';
  const edit=(language==='ru'?'Изменить профиль':'Edit strategy')+(resolved.list.labelProperty?': RAW_NAME':'');
  assert.ok(render(DynamicForm,{viewName:name,objectId:'raw-id'}).includes('>'+edit+'</h1>'));
  assert.equal(JSON.stringify(data),raw);
}
console.log('PASS Stage50 third pass: profile list/create/edit 12 actual SSR cases; raw IDs and route retained.');

// UI-50-03: exact known layout only; no permission escalation, mutation or layout
// change elsewhere. Test all known editions, language switch and 16 visibility subsets.
const ids=['x:SieveSystemInterpreter','x:SieveUserInterpreter','x:SieveSystemScript','x:SieveUserScript'];
const labelsByLanguage={en:['Interpreters','Scripts','System','User','System','User'],ru:['Интерпретаторы','Сценарии','Системный','Пользовательский','Системные','Пользовательские']};
const flatten=nodes=>nodes.flatMap(n=>n.kind==='link'?[n.viewName]:flatten(n.children));
const sieveOf=nodes=>nodes.find(n=>n.displaySlot==='nav/container/Settings/Sieve'||n.displaySlot==='webuiRu.sieveNav.root');
let sieveCases=0,negatives=0;
for(const pin of [...historicalPins,...inputs.pins]){
  const l=pin.data.layouts.find(x=>x.name==='Settings'),snapshot=JSON.stringify(l);
  const raw=navTree.layoutNavNodes(l),grouped=navPresentation.webuiRuNavPresentation(l,raw,pin.schemaHash);
  assert.deepEqual(Array.from(flatten(grouped)).sort(),Array.from(flatten(raw)).sort());
  const sieve=sieveOf(grouped);
  assert.equal(sieve.children.length,2);
  assert.deepEqual(JSON.parse(JSON.stringify(flatten(sieve.children))),ids);
  for(const n of raw)if(n!==sieveOf(raw)&&n.displaySlot!=='nav/container/Settings/Encryption'&&n.displaySlot!=='nav/container/Settings/Spam Filter'&&n.displaySlot!=='nav/container/Settings/Security')assert.equal(grouped[raw.indexOf(n)],n,'unrelated node changed');
  assert.equal(JSON.stringify(l),snapshot);
  for(const lang of ['ru','en','ru']){
    const caption=n=>schema.schemaText(pin.schemaHash,lang,n.displaySlot,n.name);
    assert.deepEqual(JSON.parse(JSON.stringify([...sieve.children.map(caption),...sieve.children.flatMap(g=>g.children.map(caption))])),labelsByLanguage[lang]);
    for(const id of ids)assert.equal(navTree.activeViewName(grouped,'/Settings/'+id+'/new','Settings'),id);
  }
  assert.equal(navPresentation.webuiRuNavPresentation(l,raw,'unknown'),raw);
  assert.equal(navPresentation.webuiRuNavPresentation(l,raw,null),raw);
  for(const mutate of [
    c=>c.items.push({type:'link',name:'New',viewName:'new'}),c=>c.items.pop(),
    c=>c.items.reverse(),c=>c.items[0].name='Changed',c=>c.items[0].viewName='Changed',
    c=>c.items[0].permission='NewPermission',c=>c.permission='NewPermission',c=>c.icon='Changed',
  ]){
    const changed=JSON.parse(JSON.stringify(l));mutate(changed.items.find(i=>i.container?.name==='Sieve').container);
    const nodes=navTree.layoutNavNodes(changed);
    const result=navPresentation.webuiRuNavPresentation(changed,nodes,pin.schemaHash);
    assert.equal(sieveOf(result),sieveOf(nodes));
    assert.equal(result.find(n=>n.displaySlot==='nav/container/Settings/Encryption').children.length,3);negatives++;
  }
  // Exercise existing visibility and role checks using synthetic effective permissions.
  for(let mask=0;mask<16;mask++){
    const permitted=ids.filter((_,i)=>mask&(1<<i));
    const tokens=permitted.map(id=>inputs.resolver.resolveObject(pin.data,id).permissionPrefix+'Get');
    const p=perms.createPermissionCheckers(tokens);
    const visible=id=>layout.isLinkVisible(pin.data,id,p.canGet,p.hasPermission);
    assert.deepEqual(Array.from(flatten(sieve.children).filter(visible)),permitted);
    assert.equal(navTree.someLink(sieve.children[0].children,visible),!!(mask&3));
    assert.equal(navTree.someLink(sieve.children[1].children,visible),!!(mask&12));
    assert.equal(navTree.someLink(sieve.children,visible),!!mask);
    sieveCases++;
  }
  activeHash=pin.schemaHash;
  useSchemaStore.getState().setSchema(pin.data,pin.schemaHash);
  for(const lang of ['ru','en','ru']){
    useSchemaStore.getState().setDisplayLanguage(lang);
    const state=useSchemaStore.getState();
    assert.equal(state.schema,pin.data);
    for(const id of ids){
      assert.equal(state.viewToSection[id],'Settings');
      const link=state.searchIndex.find(e=>e.type==='link'&&e.viewName===id);
      assert.ok(link&&link.keywords.includes(id)&&link.text.length>0);
    }
  }
}
assert.equal(sieveCases,64);assert.equal(negatives,32);
console.log('PASS UI-50-03: 4 pinned schemas, 64 visibility profiles, 32 changed-tree fallbacks, unknown/null, RU/EN/RU, active path and search identity.');

// Actual Sidebar renderer with real React context and synthetic ACL/route.
// Collapsible boundary is mocked open/closed metadata only (not browser).
const realSidebarContext=mod('src/components/layout/sidebarContext.ts',{'react':React});
let renderLayout,renderHash,renderPath,renderVisibility,renderLock,renderSection='Settings';
const {Sidebar:RenderedSidebar}=component('src/components/layout/Sidebar.tsx',{
  ...sidebarDeps,react:React,
  'react-router-dom':{Link:({to,children,...props})=>h('a',{href:to,'aria-current':props['aria-current']},children),useLocation:()=>({pathname:renderPath}),useNavigate:()=>fatal},
  '@/components/ui/collapsible':{Collapsible:({open,children})=>h('div',{'data-open':String(open)},children),CollapsibleContent:passthrough,CollapsibleTrigger:passthrough},
  './sidebarContext':realSidebarContext,
  '@/stores/uiStore':{useUIStore:f=>f({activeSection:renderSection,sidebarOpen:true,setSidebarOpen:fatal,setActiveSection:fatal})},
  './useLayoutNavigation':{useLayoutNavigation:()=>({layouts:[renderLayout],schemaHash:renderHash,isVisible:renderVisibility,isLocked:renderLock,landingPath:fatal})}
},{window:{},document:{}});
let renderCases=0;
for(const pin of [...historicalPins,...inputs.pins]){
  renderLayout=pin.data.layouts.find(l=>l.name==='Settings');renderHash=activeHash=pin.schemaHash;
  for(const language of ['ru','en']){
    await app.changeLanguage(language);
    for(let mask=0;mask<16;mask++){
      const permitted=ids.filter((_,i)=>mask&(1<<i));
      renderPath='/Settings/'+(permitted[0]??ids[0])+'/new';
      const p=perms.createPermissionCheckers(permitted.map(id=>inputs.resolver.resolveObject(pin.data,id).permissionPrefix+'Get'));
      renderVisibility=id=>layout.isLinkVisible(pin.data,id,p.canGet,p.hasPermission);
      renderLock=()=>false;
      const html=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      assert.equal(html.includes(language==='ru'?'Интерпретаторы':'Interpreters'),!!(mask&3));
      assert.equal(html.includes(language==='ru'?'Сценарии':'Scripts'),!!(mask&12));
      for(const id of ids)assert.equal(html.includes('href="/Settings/'+id+'"'),permitted.includes(id));
      if(mask)assert.ok(html.includes('aria-current="page"'));
      renderCases++;
    }
    renderVisibility=id=>ids.includes(id);renderLock=id=>id===ids[0];
    const locked=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
    assert.ok(!locked.includes('href="/Settings/'+ids[0]+'"')&&locked.includes('aria-describedby='));
    renderLock=()=>false;
    renderHash=activeHash='unknown';
    const fallback=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
    assert.ok(fallback.includes('System Interpreter')&&!fallback.includes('Interpreters'));
    renderHash=activeHash=pin.schemaHash;
  }
}
console.log('PASS UI-50-03: '+renderCases+' actual Sidebar SSR permission/language combinations; active anchors, empty group visibility, locked-link and unknown fallback.');


// RU-50-20…25 and UI-50-04: fourth overlay changes only the nine approved
// navigation slots, including the deliberate supersession of three older labels.
const expectedFourth={
  'nav/link/Management/x:Account/User':'Пользователи',
  'nav/link/Settings/x:Jmap/JmapWebsocket':'WebSocket',
  'nav/link/Settings/x:MtaStageConnect':'Подключение',
  'nav/link/Settings/x:MtaSts':'MTA-STS',
  'nav/link/Settings/x:MtaInboundThrottle':'Приём',
  'nav/link/Settings/x:MtaOutboundThrottle':'Отправка',
  'nav/link/Settings/x:MtaQueueQuota':'Очереди',
  'nav/link/Settings/x:Encryption/EncryptionStorage':'Хранение писем',
  'nav/link/Settings/x:SymmetricKey':'Ключи хранилища',
};
const fourth=historicalStage50.webuiRuStage50Editorial4;
assert.deepEqual(Object.keys(fourth).sort(),Object.keys(expectedFourth).sort());
const fourthCounts=new Map();let fourthReplay=0;
for(const pairs of [previousPairs,currentPairs])for(const row of pairs.values())for(const binding of row.locations){
  const {slot,original}=row,hash=binding.schemaHash;
  const prior=historicalStage50.stage50ThirdSchemaText(hash,'ru',slot,original);
  const e=fourth[slot],applied=e&&e.original===original&&e.before===prior;
  assert.equal(historicalStage50.stage50FourthSchemaText(hash,'ru',slot,original),applied?expectedFourth[slot]:prior,slot);
  if(applied){
    assert.equal(e.ru,expectedFourth[slot]);
    assert.equal(schema.schemaText(hash,'ru-RU',slot,original),revised(slot,original,e.ru));
    for(const lang of ['en','de'])assert.equal(schema.schemaText(hash,lang,slot,original),original);
    assert.equal(schema.schemaText('unknown','ru',slot,original),original);
    assert.equal(schema.schemaText(null,'ru',slot,original),original);
    assert.equal(schema.schemaText(hash,'ru',slot,original+' changed'),original+' changed');
    fourthCounts.set(slot,(fourthCounts.get(slot)??0)+1);
  }
  fourthReplay++;
}
assert.deepEqual([...fourthCounts.keys()].sort(),Object.keys(expectedFourth).sort());
for(const [slot,count] of fourthCounts)assert.equal(count,4,slot);
assert.equal(fourthReplay,47131);
console.log('PASS Stage50 fourth pass: 9 exact menu-only slots / 36 bindings; '+fourthReplay+' replayed including unchanged titles and historical overlays.');

// Encryption group: raw order is different from presentation order by design.
// Test exact IDs, display order, topology, independence from Sieve, and raw
// schema / search / route behavior. Permissions are still evaluated on raw IDs.
const encryptionOf=nodes=>nodes.find(n=>n.displaySlot==='nav/container/Settings/Encryption');
const encryptionIds=[
  'x:Encryption/EncryptionStorage',
  'x:Encryption/EncryptionGateway',
  'x:Encryption/EncryptionDiscovery',
  'x:ExternalPublicKey',
  'x:ExternalPublicKey/PendingExternalPublicKey',
  'x:Encryption/EncryptionTrust',
  'x:SmimeTrustAnchor',
  'x:SymmetricKey',
];
const encryptionLabels={
  ru:['Хранение писем','Шлюз шифрования','Ключи хранилища','Общие настройки','Поиск ключей','Внешние ключи','Замена ключей','Доверие S/MIME','Якоря доверия'],
  en:['Encryption at Rest','Encryption Gateway','Symmetric Keys','Settings','Key Discovery','External Keys','Pending Key Changes','S/MIME Trust','Trust Anchors'],
};
let encryptionProfiles=0,encryptionNegatives=0,encryptionRenderCases=0;
for(const pin of [...historicalPins,...inputs.pins]){
  const l=pin.data.layouts.find(l=>l.name==='Settings'),snapshot=JSON.stringify(l);
  const raw=navTree.layoutNavNodes(l),rawSnapshot=JSON.stringify(raw);
  const grouped=navPresentation.webuiRuNavPresentation(l,raw,pin.schemaHash);
  const encryption=encryptionOf(grouped),gateway=encryption.children[1];
  assert.equal(encryption.children.length,3);
  assert.equal(gateway.kind,'container');assert.equal(gateway.icon,undefined);
  assert.equal(gateway.children.length,6);
  assert.deepEqual(Array.from(flatten(encryption.children)),encryptionIds);
  assert.deepEqual(Array.from(flatten(grouped)).sort(),Array.from(flatten(raw)).sort());
  assert.equal(encryption.children[0],encryptionOf(raw).children[0]);
  assert.equal(encryption.children[2],encryptionOf(raw).children[7]);
  for(const n of raw)if(n!==sieveOf(raw)&&n!==encryptionOf(raw)&&n.displaySlot!=='nav/container/Settings/Spam Filter'&&n.displaySlot!=='nav/container/Settings/Security')assert.equal(grouped[raw.indexOf(n)],n);
  assert.equal(JSON.stringify(raw),rawSnapshot);assert.equal(JSON.stringify(l),snapshot);
  for(const lang of ['ru','en','ru']){
    const caption=n=>schema.schemaText(pin.schemaHash,lang,n.displaySlot,n.name);
    assert.deepEqual(Array.from([...encryption.children.map(caption),...gateway.children.map(caption)]),encryptionLabels[lang]);
    for(const id of encryptionIds)assert.equal(navTree.activeViewName(grouped,'/Settings/'+id+'/new','Settings'),id);
  }
  for(const [slot,e] of Object.entries(historicalStage50.webuiRuEncryptionNavLabels)){
    assert.equal(schema.schemaText(pin.schemaHash,'ru',slot,e.original),revised(slot,e.original,e.ru));
    assert.equal(schema.schemaText(pin.schemaHash,'en',slot,e.original),e.original);
    assert.equal(schema.schemaText('unknown','ru',slot,e.original),e.original);
    assert.equal(schema.schemaText(pin.schemaHash,'ru',slot,e.original+' changed'),e.original+' changed');
  }
  assert.equal(navPresentation.webuiRuNavPresentation(l,raw,'unknown'),raw);
  assert.equal(navPresentation.webuiRuNavPresentation(l,raw,null),raw);
  for(const mutate of [
    c=>c.items.push({type:'link',name:'New',viewName:'new'}),c=>c.items.pop(),c=>c.items.reverse(),
    c=>c.items[0].name='Changed',c=>c.items[0].viewName='Changed',
    c=>c.items[0].permission='NewPermission',c=>c.permission='NewPermission',c=>c.icon='Changed',
    c=>c.items[1]={type:'container',name:'Gateway',items:[]},
  ]){
    const changed=structuredClone(l);mutate(changed.items.find(i=>i.container?.name==='Encryption').container);
    const nodes=navTree.layoutNavNodes(changed),result=navPresentation.webuiRuNavPresentation(changed,nodes,pin.schemaHash);
    assert.equal(encryptionOf(result),encryptionOf(nodes));
    assert.equal(sieveOf(result).children.length,2);
    encryptionNegatives++;
  }
  // A changed presentation node is rejected even with the unchanged raw tree.
  const mismatched=structuredClone(raw);encryptionOf(mismatched).children[0].name='Changed';
  assert.equal(encryptionOf(navPresentation.webuiRuNavPresentation(l,mismatched,pin.schemaHash)),encryptionOf(mismatched));
  encryptionNegatives++;
  const dualChanged=structuredClone(l);
  for(const name of ['Encryption','Sieve','Spam Filter','Security'])dualChanged.items.find(i=>i.container?.name===name).container.icon='Changed';
  const dualNodes=navTree.layoutNavNodes(dualChanged);
  assert.equal(navPresentation.webuiRuNavPresentation(dualChanged,dualNodes,pin.schemaHash),dualNodes);
  encryptionNegatives++;

  useSchemaStore.getState().setSchema(pin.data,pin.schemaHash);
  for(const lang of ['ru','en','ru']){
    useSchemaStore.getState().setDisplayLanguage(lang);
    const state=useSchemaStore.getState();
    assert.equal(state.schema,pin.data);
    for(const id of encryptionIds){
      assert.equal(state.viewToSection[id],'Settings');
      assert.ok(state.searchIndex.some(e=>e.type==='link'&&e.viewName===id&&e.keywords.includes(id)));
    }
  }
  const permissionPrefixes=encryptionIds.map(id=>inputs.resolver.resolveObject(pin.data,id).permissionPrefix);
  for(let mask=0;mask<256;mask++){
    const p=perms.createPermissionCheckers(permissionPrefixes.filter((_,i)=>mask&(1<<i)).map(prefix=>prefix+'Get'));
    const visible=id=>layout.isLinkVisible(pin.data,id,p.canGet,p.hasPermission);
    const actual=Array.from(flatten(encryption.children).filter(visible)).sort();
    const baseline=Array.from(flatten(encryptionOf(raw).children).filter(visible)).sort();
    assert.deepEqual(actual,baseline);
    assert.equal(navTree.someLink(gateway.children,visible),encryptionIds.slice(1,7).some(visible));
    encryptionProfiles++;
  }
  renderLayout=l;renderHash=activeHash=pin.schemaHash;
  for(const lang of ['ru','en']){
    await app.changeLanguage(lang);
    // Every single/representative visibility subset, including only outside
    // leaves, zero and all. Actual renderer, synthetic permission callbacks.
    for(const mask of [0,1,128,129,2,4,8,16,32,64,126,255,85,170]){
      const allowed=encryptionIds.filter((_,i)=>mask&(1<<i));
      renderPath='/Settings/'+(allowed[0]??encryptionIds[0])+'/new';
      renderVisibility=id=>allowed.includes(id);renderLock=()=>false;
      const html=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      assert.equal(html.includes(encryptionLabels[lang][1]),!!(mask&126));
      for(const id of encryptionIds)assert.equal(html.includes('href="/Settings/'+id+'"'),allowed.includes(id),id);
      if(mask)assert.ok(html.includes('aria-current="page"'));
      encryptionRenderCases++;
    }
    renderVisibility=id=>encryptionIds.includes(id);
    renderLock=id=>id===encryptionIds[1];
    const locked=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
    assert.ok(!locked.includes('href="/Settings/'+encryptionIds[1]+'"')&&locked.includes('aria-describedby='));
    renderHash=activeHash='unknown';renderLock=()=>false;
    const fallback=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
    assert.ok(fallback.includes('External Public Keys')&&!fallback.includes('Encryption Gateway'));
    renderHash=activeHash=pin.schemaHash;
  }
}
assert.equal(encryptionProfiles,1024);assert.equal(encryptionNegatives,44);assert.equal(encryptionRenderCases,112);
console.log('PASS UI-50-04: four exact schemas; '+encryptionProfiles+' raw-ID visibility profiles, '+encryptionNegatives+' guard failures, '+encryptionRenderCases+' actual Sidebar SSR combinations; active routes, locked/empty and unknown fallback, unchanged raw schema/search identity.');

// RU-50-26…32: independently replay every pinned pair through the fifth layer.
const expectedFifth = {
  "enum/CredentialType/Passkey/label": "Ключ входа для входа без пароля",
  "enum/Permission/sysPasskeyCreate/label": "Ключи входа: Создание",
  "enum/Permission/sysPasskeyDestroy/label": "Ключи входа: Удаление",
  "enum/Permission/sysPasskeyGet/label": "Ключи входа: Просмотр",
  "enum/Permission/sysPasskeyQuery/label": "Ключи входа: Поиск",
  "enum/Permission/sysPasskeyUpdate/label": "Ключи входа: Изменение",
  "enum/StorageQuota/maxPasskeys/label": "Максимум ключей входа",
  "field/x:Authentication/maxPasskeys/description": "Максимальное число ключей входа, которые пользователь может зарегистрировать, по умолчанию",
  "field/x:MailingList/aliases/description": "Дополнительные адреса группы рассылки",
  "field/x:MailingList/description/description": "Описание группы рассылки",
  "field/x:MailingList/domainId/description": "Домен группы рассылки; вместе с именем образует адрес вида name@domain.",
  "field/x:MailingList/emailAddress/description": "Адрес группы рассылки в формате name@domain.",
  "field/x:MailingList/memberTenantId/description": "Идентификатор арендатора, которому принадлежит группа рассылки",
  "field/x:MailingList/name/description": "Имя группы рассылки, обычно локальная часть почтового адреса.",
  "field/x:MailingList/recipients/description": "Почтовые адреса участников группы рассылки",
  "field/x:Passkey/createdAt/description": "Дата создания ключа входа",
  "field/x:Passkey/description/description": "Название ключа входа",
  "field/x:PasskeyCredential/createdAt/description": "Дата создания ключа входа",
  "field/x:PasskeyCredential/description/description": "Имя ключа входа",
  "field/x:Role/description/description": "Описание роли доступа",
  "field/x:Role/disabledPermissions/description": "Права, явно запрещённые этой ролью доступа, включая унаследованные права. Запрет имеет приоритет над разрешением.",
  "field/x:Role/enabledPermissions/description": "Права, явно разрешённые этой ролью доступа.",
  "field/x:Role/memberTenantId/description": "Идентификатор арендатора, которому принадлежит роль доступа",
  "field/x:Role/roleIds/description": "Другие роли доступа, права которых наследует эта роль",
  "form/x:Authentication/field/maxPasskeys": "Макс. число ключей входа",
  "form/x:ExternalPublicKey/PendingExternalPublicKey/field/expiresAt": "Действителен до",
  "form/x:ExternalPublicKey/PendingExternalPublicKey/field/nextExpiresAt": "Действителен до",
  "form/x:ExternalPublicKey/PendingExternalPublicKey/field/status": "Решение по замене",
  "form/x:ExternalPublicKey/PendingExternalPublicKey/field/trust": "Уровень доверия",
  "form/x:ExternalPublicKey/PendingExternalPublicKey/section/section-0": "Замена внешнего ключа",
  "form/x:ExternalPublicKey/PendingExternalPublicKey/section/section-2": "Новый ключ",
  "form/x:MailingList/section/section-0": "Группа рассылки",
  "form/x:Passkey/field/registration": "Ключ входа",
  "form/x:Passkey/section/section-1": "Ключ входа",
  "form/x:PasskeyCredential/section/section-1": "Ключ входа",
  "form/x:Role/field/description/placeholder": "Описание роли доступа",
  "form/x:Role/field/roleIds": "Наследуемые роли доступа",
  "form/x:Role/section/section-0": "Роль доступа",
  "list/x:Account/Group/title": "Учётные записи общих почтовых ящиков",
  "list/x:Account/User/title": "Учётные записи пользовательских почтовых ящиков",
  "list/x:ExternalPublicKey/PendingExternalPublicKey/column/nextFingerprint": "Отпечаток нового ключа",
  "list/x:ExternalPublicKey/PendingExternalPublicKey/column/trust": "Уровень доверия",
  "list/x:ExternalPublicKey/PendingExternalPublicKey/plural": "замены ключей",
  "list/x:ExternalPublicKey/PendingExternalPublicKey/singular": "замена ключа",
  "list/x:ExternalPublicKey/PendingExternalPublicKey/subtitle": "Проверьте новые ключи получателей и подтвердите или отклоните замену.",
  "list/x:ExternalPublicKey/PendingExternalPublicKey/title": "Проверка замены ключей",
  "list/x:MailingList/plural": "группы рассылки",
  "list/x:MailingList/singular": "группа рассылки",
  "list/x:MailingList/subtitle": "Управление группами рассылки",
  "list/x:MailingList/title": "Группы рассылки",
  "list/x:OAuthGrant/title": "Авторизованные приложения",
  "list/x:Passkey/plural": "ключи входа",
  "list/x:Passkey/singular": "ключ входа",
  "list/x:Passkey/subtitle": "Управление ключами для входа без пароля",
  "list/x:Passkey/title": "Ключи входа",
  "list/x:Role/plural": "роли доступа",
  "list/x:Role/singular": "роль доступа",
  "list/x:Role/title": "Роли доступа",
  "nav/link/Account/x:OAuthGrant": "Доступ приложений",
  "nav/link/Account/x:Passkey": "Ключи входа",
  "nav/link/Management/x:Account/Group": "Общие почтовые ящики",
  "nav/link/Management/x:MailingList": "Группы рассылки",
  "nav/link/Management/x:Role": "Роли доступа",
  "nav/link/Settings/x:DsnReportSettings": "DSN",
  "nav/link/Settings/x:ExternalPublicKey/PendingExternalPublicKey": "Замена ключей",
  "object/x:MailingList/description": "Группа рассылки, распределяющая сообщения между адресами получателей.",
  "object/x:Passkey/description": "Ключ входа для входа в учётную запись без пароля.",
  "variant/x:Credential/Passkey/label": "Ключ входа для входа без пароля"
};
const fifthCounts=new Map(),fifth=historicalStage50.webuiRuStage50Editorial5;
assert.deepEqual(Object.keys(fifth).sort(),Object.keys(expectedFifth).sort());
let fifthReplay=0,fifthBindings=0;
for(const pairs of [previousPairs,currentPairs])for(const row of pairs.values())for(const {schemaHash:hash} of row.locations){
  const {slot,original}=row,prior=historicalStage50.stage50FourthSchemaText(hash,'ru',slot,original);
  const e=fifth[slot],apply=!!e&&e.original===original&&e.before===prior;
  const expected=apply?expectedFifth[slot]:prior;
  assert.equal(historicalStage50.schemaText(hash,'ru',slot,original),expected,slot);
  assert.equal(schema.schemaText(hash,'ru',slot,original),revised(slot,original,expected),slot);
  if(apply){
    assert.equal(schema.schemaText(hash,'ru-RU',slot,original),revised(slot,original,expectedFifth[slot]));
    for(const lang of ['en','de'])assert.equal(schema.schemaText(hash,lang,slot,original),original);
    for(const bad of ['unknown',null])assert.equal(schema.schemaText(bad,'ru',slot,original),original);
    assert.equal(schema.schemaText(hash,'ru',slot,original+' changed'),original+' changed');
    fifthCounts.set(slot,(fifthCounts.get(slot)??0)+1);
    fifthBindings++;
  }
  fifthReplay++;
}
assert.equal(fifthCounts.size,68);assert.equal(fifthBindings,268);assert.equal(fifthReplay,47131);
for(const [slot,count] of fifthCounts)assert.equal(count,slot.endsWith('/memberTenantId/description')?2:4,slot);
const fifthActions=[
  ['x:MailingList','группу рассылки','Management'],
  ['x:Role','роль доступа','Management'],
  ['x:Passkey','ключ входа','Account'],
  ['x:ExternalPublicKey/PendingExternalPublicKey','запись о замене ключа','Settings'],
];
const pendingView=fifthActions[3][0];let fifthFormCases=0;
for(const pin of [...historicalPins,...inputs.pins])for(const language of ['ru','en','ru']){
  formSchema=pin.data;activeHash=pin.schemaHash;await app.changeLanguage(language);
  for(const [name,noun,section] of fifthActions){
    resolved=resolvedView(pin.data,name);
    const original=resolved.list.singularName,slot='list/'+name+'/singular';
    assert.equal(schema.schemaActionName(pin.schemaHash,'ru',slot,original),noun);
    assert.equal(schema.schemaActionName(pin.schemaHash,'en',slot,original),original);
    assert.equal(schema.schemaActionName(pin.schemaHash,'ru',slot,original+' changed'),null);
    assert.equal(schema.schemaActionName('unknown','ru',slot,original),null);
    const data={name:'RAW_NAME',description:'RAW_NAME',status:'pendingApproval',...(resolved.list.labelProperty?{[resolved.list.labelProperty]:'RAW_NAME'}:{})};
    const snapshot=JSON.stringify(data);
    formModel={schema:pin.data,resolved,mode:'create',isSingleton:false,state:{data,original:{},fieldErrors:{}},parentForm:null,variantForm:pin.data.forms[name],sections:[],guard:{},save:fatal,remove:fatal,canUpdate:true,canDestroy:true};
    const create=language==='ru'?'Создать '+noun:'Create '+original;
    clicks.length=0;allowCreate=true;
    const listHtml=render(DynamicList,{viewName:name});
    assert.ok(listHtml.includes(create),name+' missing creation button '+create);
    clicks.find(p=>JSON.stringify(p.children)?.includes(create)).onClick();
    assert.equal(navigations.at(-1),'/'+section+'/'+name+'/new');
    allowCreate=false;
    assert.ok(!render(DynamicList,{viewName:name}).includes(create),'create permission bypass');
    allowCreate=true;
    assert.ok(render(DynamicForm,{viewName:name,objectId:null}).includes('>'+create+'</h1>'));
    assert.equal(formProviderProps.webuiRuPendingKeyReview,false);
    formModel.mode='edit';formModel.state.original={...data};
    const edit=language==='ru'&&name===pendingView?'Проверка замены ключа':
      (language==='ru'?'Изменить '+noun:'Edit '+original)+(resolved.list.labelProperty?': RAW_NAME':'');
    assert.ok(render(DynamicForm,{viewName:name,objectId:'raw-id'}).includes('>'+edit+'</h1>'),name+' '+edit);
    assert.equal(formProviderProps.webuiRuPendingKeyReview,name===pendingView);
    formModel.state.original.status='active';
    render(DynamicForm,{viewName:name,objectId:'raw-id'});
    assert.equal(formProviderProps.webuiRuPendingKeyReview,false);
    assert.equal(JSON.stringify(data),snapshot);
    fifthFormCases++;
  }
  // Independent historic permission catalogue still accepts its old original;
  // the real enum widget receives already-localized fifth overlay labels.
  for(const name of ['Get','Create','Update','Destroy','Query'].map(n=>'sysPasskey'+n)){
    const e=oldPermission.entries[name];
    const localized=schema.schemaText(pin.schemaHash,language,'enum/Permission/'+name+'/label',e.original);
    assert.equal(language==='ru'?permission.permissionDisplayLabel(name,localized):localized,
      language==='ru'?e.ru.replace('доступа','входа'):e.original);
  }
}
assert.equal(fifthFormCases,48);
console.log('PASS Stage50 fifth pass: 68 exact display slots / 268 bindings; '+fifthReplay+' replayed; '+fifthFormCases+' actual list/create/edit SSR combinations with permission gates and raw IDs.');

// Real EnumWidget with stub Combobox: test contextual labels AND passed values.
let reviewContext=false, capturedOptions;
const {EnumWidget}=component('src/components/forms/widgets/EnumWidgets.tsx',{
  '@/components/ui/button':{Button:passthrough},'@/components/ui/checkbox':{Checkbox:passthrough},'@/components/ui/input':{Input:passthrough},
  '@/components/ui/label':{Label:passthrough},'@/components/ui/combobox':{Combobox:p=>{capturedOptions=p;return null;}},
  '@/components/ui/popover':{Popover:passthrough,PopoverContent:passthrough,PopoverTrigger:passthrough},'@/components/common/HelpTooltip':{HelpTooltip:passthrough},
  '@/hooks/usePermissions':{usePermissionCheckers:()=>({hasPermission:()=>true})},'@/lib/schemaResolver':inputs.resolver,
  '@/components/forms/formContext':{useFormContext:()=>({schema:formSchema,webuiRuPendingKeyReview:reviewContext})},
  '@/hooks/useSchemaText':{useSchemaText:()=>display,useCanTranslateSchema:()=>schema.canTranslateSchema(activeHash,app.language)},
  '@/i18n/schemaPermissionText':permission,'@/components/ui/comboboxSearch':{filterComboboxOptions:x=>x},
  '@/i18n/schemaOptionLabels':{headerProtectionOptionLabel:x=>x},'@/components/forms/widgets/RemovablePill':{RemovablePill:passthrough}
});
const decisions={active:'Подтвердить замену',rejected:'Отклонить замену',disabled:'Отключить ключ и отменить замену',pendingApproval:'Ожидает подтверждения'};
let decisionCases=0;
for(const pin of [...historicalPins,...inputs.pins])for(const hash of [pin.schemaHash,'unknown'])for(const language of ['ru','en']){
  activeHash=hash;formSchema=pin.data;await app.changeLanguage(language);
  const raw=pin.data.enums.ExternalPublicKeyStatus,initial=JSON.stringify(raw);
  for(const context of [true,false])for(const readOnly of [true,false]){
    reviewContext=context;let next;
    render(EnumWidget,{type:{enumName:'ExternalPublicKeyStatus'},formField:{name:'status'},value:'pendingApproval',readOnly,control:{},onChange:v=>{next=v;}});
    assert.equal(capturedOptions.disabled,readOnly);
    assert.deepEqual(Array.from(capturedOptions.options,o=>o.value),raw.map(v=>v.name));
    for(const v of raw){
      const opt=capturedOptions.options.find(o=>o.value===v.name);
      const fallback=display('enum/ExternalPublicKeyStatus/'+v.name+'/label',v.label);
      assert.equal(opt.label,context&&language==='ru'&&hash!=='unknown'?decisions[v.name]:fallback);
      capturedOptions.onValueChange(v.name);assert.equal(next,v.name);
    }
    assert.equal(JSON.stringify(raw),initial);decisionCases++;
  }
}
assert.equal(decisionCases,64);
const widgetRu=parse('src/i18n/ru.json').passkey;
assert.equal(Object.values(widgetRu).filter(v=>v.includes('входа')).length,9);
assert.equal(widgetRu.create,'Создать ключ входа');
console.log('PASS RU-50-30: '+decisionCases+' actual enum widget variants, no changed wire value; Passkey registration captions checked.');

// UI-50-06: exactly the five original leaves, group only trusted/blocked/redirector.
const spamOf=x=>x.find(n=>n.displaySlot==='nav/container/Settings/Spam Filter');
const spamLists=x=>spamOf(x).children.find(n=>n.displaySlot==='nav/container/Settings/Spam Filter/Lists');
const domainIds=['x:MemoryLookupKey/SpamTrustedDomain','x:MemoryLookupKey/SpamBlockedDomain','x:MemoryLookupKey/SpamUrlRedirector'];
let domainProfiles=0,domainNegatives=0,domainSSR=0;
for(const pin of [...historicalPins,...inputs.pins]){
  const l=pin.data.layouts.find(x=>x.name==='Settings'),snapshot=JSON.stringify(l);
  const raw=navTree.layoutNavNodes(l),grouped=navPresentation.webuiRuNavPresentation(l,raw,pin.schemaHash);
  const before=spamLists(raw),after=spamLists(grouped);
  const siblings=spamOf(grouped).children,domain=siblings[siblings.indexOf(after)-1];
  assert.equal(domain.displaySlot,'webuiRu.spamDomainNav.domains');
  assert.equal(siblings.indexOf(domain),spamOf(raw).children.indexOf(before));
  assert.deepEqual(Array.from(siblings.filter(n=>n!==domain&&n!==after)),Array.from(spamOf(raw).children.filter(n=>n!==before)));
  assert.deepEqual(Array.from(flatten(grouped)).sort(),Array.from(flatten(raw)).sort());
  assert.deepEqual(Array.from(flatten(domain.children)),domainIds);
  assert.equal(after.children.length,2);
  assert.equal(after.children[0],before.children[0]);assert.equal(after.children[1],before.children[4]);
  assert.equal(JSON.stringify(l),snapshot);
  for(const lang of ['ru','en']){
    const caption=n=>schema.schemaText(pin.schemaHash,lang,n.displaySlot,n.name);
    assert.deepEqual(Array.from([caption(domain),...domain.children.map(caption)]),lang==='ru'?['Домены','Доверенные','Заблокированные','Редиректоры']:['Domains','Trusted','Blocked','Redirectors']);
  }
  for(const [slot,e] of Object.entries(historicalStage50.webuiRuFifthPresentationLabels)){
    assert.equal(schema.schemaText(pin.schemaHash,'ru',slot,e.original),e.ru);
    assert.equal(schema.schemaText(pin.schemaHash,'en',slot,e.original),e.original);
    assert.equal(schema.schemaText('unknown','ru',slot,e.original),e.original);
    assert.equal(schema.schemaText(pin.schemaHash,'ru',slot,e.original+' changed'),e.original+' changed');
  }
  for(const mutate of [
    c=>c.items.push({type:'link',name:'New',viewName:'new'}),c=>c.items.pop(),c=>c.items.reverse(),
    c=>c.items[0].name='Changed',c=>c.items[1].viewName='Changed',c=>c.items[1].permission='NewPermission',c=>c.permission='NewPermission',
  ]){
    const changed=structuredClone(l);mutate(changed.items.find(i=>i.container?.name==='Spam Filter').container.items.find(i=>i.name==='Lists'));
    const nodes=navTree.layoutNavNodes(changed),result=navPresentation.webuiRuNavPresentation(changed,nodes,pin.schemaHash);
    assert.equal(spamOf(result),spamOf(nodes));
    assert.equal(encryptionOf(result).children.length,3);assert.equal(sieveOf(result).children.length,2);
    domainNegatives++;
  }
  const mismatched=structuredClone(raw);spamLists(mismatched).children[1].name='Changed';
  assert.equal(spamOf(navPresentation.webuiRuNavPresentation(l,mismatched,pin.schemaHash)),spamOf(mismatched));domainNegatives++;
  assert.equal(navPresentation.webuiRuNavPresentation(l,raw,'unknown'),raw);
  const prefix=inputs.resolver.resolveObject(pin.data,domainIds[0]).permissionPrefix;
  for(const id of domainIds)assert.equal(inputs.resolver.resolveObject(pin.data,id).permissionPrefix,prefix);
  for(const allowed of [[],[prefix+'Get']]){
    const p=perms.createPermissionCheckers(allowed),visible=id=>layout.isLinkVisible(pin.data,id,p.canGet,p.hasPermission);
    assert.deepEqual(Array.from(flatten([domain,after]).filter(visible)).sort(),Array.from(flatten(before.children).filter(visible)).sort());domainProfiles++;
  }
  renderLayout=l;renderHash=activeHash=pin.schemaHash;
  for(const lang of ['ru','en']){
    await app.changeLanguage(lang);
    for(let mask=0;mask<8;mask++){
      const allowed=domainIds.filter((_,i)=>mask&(1<<i));
      renderPath='/Settings/'+(allowed[0]??domainIds[0])+'/new';
      renderVisibility=id=>allowed.includes(id);renderLock=()=>false;
      const html=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      // Domain container in Settings/Spam Filter is not visible when all of its children are hidden.
      assert.equal(html.includes(lang==='ru'?'>Домены<':'>Domains<'),!!mask);
      for(const id of domainIds)assert.equal(html.includes('href="/Settings/'+id+'"'),allowed.includes(id),id);
      if(mask)assert.ok(html.includes('aria-current="page"'));
      domainSSR++;
    }
    renderVisibility=id=>domainIds.includes(id);renderLock=id=>id===domainIds[0];
    const locked=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
    assert.ok(!locked.includes('href="/Settings/'+domainIds[0]+'"')&&locked.includes('aria-describedby='));
    renderHash=activeHash='unknown';renderLock=()=>false;
    const fallback=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
    assert.ok(fallback.includes('Trusted Domains')&&fallback.includes('URL Redirectors'));
    renderHash=activeHash=pin.schemaHash;
  }
}
assert.equal(domainProfiles,8);assert.equal(domainNegatives,32);assert.equal(domainSSR,64);
console.log('PASS UI-50-06: '+domainProfiles+' real shared-permission profiles, '+domainNegatives+' changed-tree fallbacks, '+domainSSR+' actual Sidebar SSR language/visibility combinations, raw routes and locked/active retained.');

// UI-52-03: IP grouping has an independent exact-tree guard and retains
// original Settings/AllowedIp/BlockedIp paths and permission/lock behavior.
const securityOf=x=>x.find(n=>n.displaySlot==='nav/container/Settings/Security');
const ipIds=['x:AllowedIp','x:BlockedIp'];
let ipProfiles=0,ipNegatives=0,ipSSR=0;
for(const pin of [...historicalPins,...inputs.pins]){
  const l=pin.data.layouts.find(x=>x.name==='Settings'),snapshot=JSON.stringify(l);
  const raw=navTree.layoutNavNodes(l),rawSnapshot=JSON.stringify(raw);
  const grouped=navPresentation.webuiRuNavPresentation(l,raw,pin.schemaHash);
  const before=securityOf(raw),after=securityOf(grouped),ip=after.children[1];
  assert.equal(after.children.length,2);
  assert.equal(after.children[0],before.children[0]);
  assert.equal(ip.displaySlot,'webuiRu.ipNav.addresses');
  assert.equal(ip.icon,undefined);
  assert.deepEqual(Array.from(flatten(ip.children)),ipIds);
  assert.deepEqual(Array.from(flatten(grouped)).sort(),Array.from(flatten(raw)).sort());
  assert.equal(JSON.stringify(l),snapshot);assert.equal(JSON.stringify(raw),rawSnapshot);
  for(const lang of ['ru','en','ru']){
    const caption=n=>schema.schemaText(pin.schemaHash,lang,n.displaySlot,n.name);
    assert.deepEqual(Array.from([ip,...ip.children],caption),lang==='ru'?['IP-адреса','Доверенные','Заблокированные']:['IP Addresses','Allowed','Blocked']);
    for(const n of [ip,...ip.children]){
      assert.equal(schema.schemaText('unknown','ru',n.displaySlot,n.name),n.name);
      assert.equal(schema.schemaText(pin.schemaHash,'ru',n.displaySlot,n.name+' changed'),n.name+' changed');
    }
    for(const id of ipIds)assert.equal(navTree.activeViewName(grouped,'/Settings/'+id+'/new','Settings'),id);
  }
  for(const mutate of [
    c=>c.items.push({type:'link',name:'New',viewName:'new'}),c=>c.items.pop(),c=>c.items.reverse(),
    c=>c.items[0].name='Changed',c=>c.items[1].viewName='Changed',c=>c.items[1].permission='NewPermission',c=>c.icon='Changed',c=>c.permission='NewPermission',
  ]){
    const changed=structuredClone(l);mutate(changed.items.find(i=>i.container?.name==='Security').container);
    const nodes=navTree.layoutNavNodes(changed),result=navPresentation.webuiRuNavPresentation(changed,nodes,pin.schemaHash);
    assert.equal(securityOf(result),securityOf(nodes));
    assert.equal(spamOf(result).children.find(n=>n.displaySlot==='webuiRu.spamDomainNav.domains')?.kind,'container');
    ipNegatives++;
  }
  const mismatched=structuredClone(raw);securityOf(mismatched).children[1].name='Changed';
  assert.equal(securityOf(navPresentation.webuiRuNavPresentation(l,mismatched,pin.schemaHash)),securityOf(mismatched));ipNegatives++;
  for(const hash of ['unknown',null])assert.equal(navPresentation.webuiRuNavPresentation(l,raw,hash),raw);
  const prefixes=ipIds.map(id=>inputs.resolver.resolveObject(pin.data,id).permissionPrefix);
  for(let mask=0;mask<4;mask++){
    const p=perms.createPermissionCheckers(prefixes.filter((_,i)=>mask&(1<<i)).map(p=>p+'Get'));
    const visible=id=>layout.isLinkVisible(pin.data,id,p.canGet,p.hasPermission);
    assert.deepEqual(Array.from(flatten(after.children).filter(visible)).sort(),Array.from(flatten(before.children).filter(visible)).sort());ipProfiles++;
  }
  renderLayout=l;renderHash=activeHash=pin.schemaHash;
  for(const lang of ['ru','en']){
    await app.changeLanguage(lang);
    for(let mask=0;mask<4;mask++){
      const allowed=ipIds.filter((_,i)=>mask&(1<<i));
      renderPath='/Settings/'+(allowed[0]??ipIds[0])+'/new';
      renderVisibility=id=>allowed.includes(id)||id==='x:Security';renderLock=()=>false;
      const html=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      assert.equal(html.includes(lang==='ru'?'>IP-адреса<':'>IP Addresses<'),!!mask);
      assert.ok(html.includes('href="/Settings/x:Security"'));
      for(const id of ipIds)assert.equal(html.includes('href="/Settings/'+id+'"'),allowed.includes(id),id);
      if(mask)assert.ok(html.includes('aria-current="page"'));
      ipSSR++;
    }
    renderVisibility=id=>ipIds.includes(id);renderLock=id=>id===ipIds[0];
    const locked=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
    assert.ok(!locked.includes('href="/Settings/'+ipIds[0]+'"')&&locked.includes('aria-describedby='));
    renderHash=activeHash='unknown';renderLock=()=>false;
    const fallback=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
    assert.ok(fallback.includes('Allowed IPs')&&fallback.includes('Blocked IPs')&&!fallback.includes('>IP Addresses<'));
    renderHash=activeHash=pin.schemaHash;
  }
}
assert.equal(ipProfiles,16);assert.equal(ipNegatives,36);assert.equal(ipSSR,32);
console.log('PASS UI-52-03: domain sibling order and '+ipProfiles+' IP permission profiles, '+ipNegatives+' IP guard fallbacks, '+ipSSR+' IP Sidebar SSR combinations, raw routes and locked/active retained.');

// RU-52-04: four exact menu-only titles, not global General/Settings translations.
const commonSettingsIds=['x:SystemSettings/NetworkSettings','x:Authentication','x:SpamSettings','x:Security'];
let commonSettingsSSR=0;
for(const pin of [...historicalPins,...inputs.pins]){
  renderLayout=pin.data.layouts.find(l=>l.name==='Settings');
  for(const hash of [pin.schemaHash,'unknown'])for(const lang of ['ru','en']){
    renderHash=activeHash=hash;await app.changeLanguage(lang);
    for(const id of commonSettingsIds){
      renderPath='/Settings/'+id;renderVisibility=key=>key===id;renderLock=()=>false;
      const original=id==='x:Security'?'Settings':'General';
      const expected=hash===pin.schemaHash&&lang==='ru'?'Общие настройки':original;
      const html=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      assert.ok(html.includes('href="/Settings/'+id+'"'),id);
      assert.ok(html.includes('>'+expected+'<'),id+' '+expected);
      assert.ok(html.includes('aria-current="page"'));
      commonSettingsSSR++;
    }
  }
}
assert.equal(commonSettingsSSR,64);
console.log('PASS RU-52-04: '+commonSettingsSSR+' actual Sidebar SSR language/schema cases, original menu routes and unknown fallback.');

// Two operator-approved exact menu-only captions, including intentional ARF identity.
let menu54SSR=0;
for(const pin of [...historicalPins,...inputs.pins,...loadWebuiRuStage53Pins()]) {
  const snapshot=JSON.stringify(pin.data);
  for(const [section,id,original,ru] of [
    ['Settings','x:Http','General','Общие настройки'],
    ['Management','x:ArfExternalReport','ARF','ARF'],
  ]) {
    renderSection=section;
    renderLayout=pin.data.layouts.find(l=>l.name===section);
    renderPath='/'+section+'/'+id;renderLock=()=>false;
    for(const hash of [pin.schemaHash,'unknown'])for(const lang of ['ru','en']){
      renderHash=activeHash=hash;await app.changeLanguage(lang);
      const expected=hash===pin.schemaHash&&lang==='ru'?ru:original;
      renderVisibility=key=>key===id;
      const html=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      assert.ok(html.includes('href="'+renderPath+'"'),id);
      assert.ok(html.includes('>'+expected+'<'),id+' '+expected);
      assert.ok(html.includes('aria-current="page"'));
      if(id==='x:ArfExternalReport')assert.ok(!html.includes('>Отчёты ARF<'));
      assert.equal(display('nav/link/'+section+'/'+id,original+' changed'),original+' changed');
      renderVisibility=()=>false;
      assert.ok(!render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal}).includes('href="'+renderPath+'"'));
      menu54SSR++;
    }
  }
  assert.equal(JSON.stringify(pin.data),snapshot);
  activeHash=pin.schemaHash;await app.changeLanguage('ru');
  assert.equal(display('list/x:ArfExternalReport/title','ARF Reports'),'Входящие отчёты ARF');
  assert.equal(display('nav/link/Settings/x:Http/HttpSecurity','Security'),'Безопасность');
}
renderSection='Settings';
assert.equal(menu54SSR,48);
console.log('PASS Stage54: 48 actual Sidebar SSR cases for HTTP and ARF, exact menu captions, original fallback, unchanged raw routes/visibility and page title.');


// Exact menu-only follow-up for Metrics, Reporting and the synthetic Gateway Settings label.
let metricsGatewaySSR=0;
for(const pin of [...historicalPins,...inputs.pins,...loadWebuiRuStage53Pins()]){
  const snapshot=JSON.stringify(pin.data);
  renderLayout=pin.data.layouts.find(l=>l.name==='Settings');
  for(const [id,original,knownOriginal] of [['x:Metrics','General','General'],['x:ReportSettings','General','General'],['x:Encryption/EncryptionGateway','Gateway','Settings']]){
    renderPath='/Settings/'+id;renderLock=()=>false;
    for(const hash of [pin.schemaHash,'unknown'])for(const lang of ['ru','en']){
      renderHash=activeHash=hash;await app.changeLanguage(lang);
      const expected=hash===pin.schemaHash?(lang==='ru'?'Общие настройки':knownOriginal):original;
      renderVisibility=key=>key===id;
      const html=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      assert.ok(html.includes('href="'+renderPath+'"'),id);
      assert.ok(html.includes('>'+expected+'<'),id+' '+expected);
      assert.ok(html.includes('aria-current="page"'));
      renderVisibility=()=>false;
      assert.ok(!render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal}).includes('href="'+renderPath+'"'));
      metricsGatewaySSR++;
    }
  }
  assert.equal(JSON.stringify(pin.data),snapshot);
  activeHash=pin.schemaHash;await app.changeLanguage('ru');
  assert.equal(display('nav/link/Settings/x:Encryption/EncryptionGateway','Gateway'),'Шлюз');
  assert.equal(display('form/x:Metrics/title','Metrics'),'Метрики');
  assert.equal(display('form/x:ReportSettings/title','Reporting'),'Отчётность');
  assert.equal(display('form/x:Encryption/EncryptionGateway/title','Encryption Gateway'),'Шлюз шифрования');
}
assert.equal(metricsGatewaySSR,72);
console.log('PASS Stage54: 72 actual Sidebar SSR cases for Metrics, Reporting and Encryption Gateway, unchanged raw routes, ACL, titles and fallback.');

// Stage52 recipient terminology: actual list and form consumers, exact raw routes,
// known/unknown schemas and EN fallback. No mutations, permission changes or server.
const recipientCases=[
  ['x:Account/User','почтовый ящик','Пользовательские почтовые ящики','Почтовые ящики','x:UserAccount','User'],
  ['x:Account/Group','общий ящик','Общие почтовые ящики','Общие ящики','x:GroupAccount','Group'],
  ['x:Account/Resource','ресурс','Почтовые ящики ресурсов','Ресурсы','x:ResourceAccount','Resource'],
  ['x:MailingList','группу рассылки','Группы рассылки','Группы рассылки','x:MailingList',null],
];
const {FormSections:RecipientSections}=component('src/components/forms/FormSections.tsx',{
  '@/components/forms/VariantSelect':{VariantSelect},'@/i18n/schemaFormContext':mod('src/i18n/schemaFormContext.ts'),
  '@/components/forms/FieldRow':{FieldRow:({formKey,formField})=>h('span',null,display('form/'+formKey+'/field/'+formField.name,formField.label))},
});
let recipientForms=0,variantCases=0;
for(const pin of [...historicalPins,...inputs.pins]){
  const baseline=JSON.stringify(pin.data);
  formSchema=pin.data;
  for(const hash of [pin.schemaHash,'unknown'])for(const language of ['ru','en','ru']){
    activeHash=hash;await app.changeLanguage(language);
    const local=hash===pin.schemaHash&&language==='ru';
    useSchemaStore.getState().setSchema(pin.data,hash);
    useSchemaStore.getState().setDisplayLanguage(language);
    const variantList=pin.data.schemas['x:Account'].variants;
    const parent=pin.data.forms['x:Account'];
    for(const [name,noun,title,nav,formKey,variant] of recipientCases){
      if(!pin.data.lists[name])continue;
      resolved=resolvedView(pin.data,name);
      const original=resolved.list.singularName;
      const create=language==='en'?'Create '+original:local?'Создать '+noun:'Создать';
      const data={name:'raw-name',description:'RAW_NAME',...(variant?{'@type':variant}:{}),...(resolved.list.labelProperty?{[resolved.list.labelProperty]:'RAW_NAME'}:{})};
      const before=JSON.stringify(data);
      formModel={schema:pin.data,resolved,mode:'create',isSingleton:false,state:{data,original:{},fieldErrors:{},variant},parentForm:variant?parent:null,variantForm:pin.data.forms[formKey],sections:[],guard:{},save:fatal,remove:fatal,canUpdate:true,canDestroy:true};
      allowCreate=true;clicks.length=0;
      const html=render(DynamicList,{viewName:name});
      assert.ok(html.includes(create),name+' '+create);
      assert.ok(html.includes(local?title:resolved.list.title),name+' title '+title);
      clicks.find(p=>JSON.stringify(p.children)?.includes(create)).onClick();
      assert.equal(navigations.at(-1),'/Management/'+name+'/new');
      allowCreate=false;
      assert.ok(!render(DynamicList,{viewName:name}).includes(create),'create permission bypass');
      allowCreate=true;
      assert.ok(render(DynamicForm,{viewName:name,objectId:null}).includes('>'+create+'</h1>'),name+' create title');
      formModel.mode='edit';
      const edit=(language==='en'?'Edit '+original:local?'Изменить '+noun:'Изменить')+(resolved.list.labelProperty?': RAW_NAME':'');
      assert.ok(render(DynamicForm,{viewName:name,objectId:'raw-id'}).includes('>'+edit+'</h1>'),name+' edit title');
      assert.equal(JSON.stringify(data),before);
      assert.ok(useSchemaStore.getState().searchIndex.some(r=>r.text===(local?nav:display('nav/link/Management/'+name,({User:'Accounts',Group:'Groups',Resource:'Resources'})[variant]??'Mailing Lists'))));
      if(variant){
        const variantLabel=({User:'Почтовый ящик',Group:'Общий ящик',Resource:'Ресурс'})[variant];
        const form=pin.data.forms[formKey];
        const sectionTitle=({User:'Пользовательский почтовый ящик',Group:'Общий почтовый ящик',Resource:'Ресурс'})[variant];
        const variantHtml=render(RecipientSections,{sections:[{key:'section-0',title:parent.sections[0].title,fields:[{formField:{name:'@type',label:'Account type'}}]},{key:'section-1',title:form.sections[0].title,fields:[{formField:{name:'aliases',label:'Email Aliases'},field:{}}]}],formKey:'x:Account',variantFormKey:formKey,parentSectionCount:1,data,errors:{},readOnly:false,onFieldChange:fatal,variant:{variants:variantList,value:variant,onChange:fatal}});
        assert.ok(variantHtml.includes(local?'Тип учётной записи':'Account type'),variantHtml);
        assert.ok(variantHtml.includes(local?variantLabel:variantList.find(v=>v.name===variant).label),variantHtml);
        assert.ok(variantHtml.includes(local?sectionTitle:form.sections[0].title),variantHtml);
        assert.ok(variantHtml.includes(local?'Дополнительные адреса':'Email Aliases'),variantHtml);
        assert.ok(variantHtml.includes('aria-checked="true"'),variantHtml);
        variantCases++;
      }
      recipientForms++;
    }
  }
  assert.equal(JSON.stringify(pin.data),baseline);
}
assert.equal(recipientForms,84);
assert.equal(variantCases,60);
console.log('PASS Stage52: '+recipientForms+' list/create/edit cases; '+variantCases+' variant/section/field cases, original routes and fixture raw values, EN and unknown fallback; permission gate preserved.');

// UI-52-05 / RU-52-05: actual Sidebar, exact sender topology and Sieve root
// caption for all reviewed server versions, including both 1.2.2 editions.
const updatedPins=loadWebuiRuStage53Pins();
const senderIDs=['x:SafeSender','x:BlockedSender'];
const accountFilterSlot='nav/container/Account/Filters & Auto-Replies';
const accountFilters=nodes=>nodes.find(n=>n.displaySlot===accountFilterSlot);
let senderSSR=0,senderGuards=0,sieveRootSSR=0;
for(const pin of [...historicalPins,...inputs.pins,...updatedPins]){
  const account=pin.data.layouts.find(l=>l.name==='Account');
  const raw=navTree.layoutNavNodes(account),snap=JSON.stringify(account),rawSnap=JSON.stringify(raw);
  const projected=navPresentation.webuiRuNavPresentation(account,raw,pin.schemaHash);
  const original=accountFilters(raw);
  if(!original){assert.equal(projected,raw);}
  else {
    const filters=accountFilters(projected),group=filters.children[1];
    assert.equal(group.displaySlot,'webuiRu.senderNav.senders');
    assert.deepEqual(Array.from(flatten(group.children)),senderIDs);
    assert.deepEqual(Array.from(flatten(filters.children)),['x:MailRule',...senderIDs,'VacationResponse','SieveScript']);
    assert.deepEqual(Array.from(flatten(projected)).sort(),Array.from(flatten(raw)).sort());
    for(const lang of ['ru','en','ru']){
      assert.deepEqual(Array.from([group,...group.children],n=>schema.schemaText(pin.schemaHash,lang,n.displaySlot,n.name)),
        lang==='ru'?['Отправители','Доверенные','Заблокированные']:['Senders','Safe','Blocked']);
      for(const id of senderIDs){
        assert.equal(navTree.activeViewName(projected,'/Account/'+id+'/new','Account'),id);
        const before=schema.schemaText(pin.schemaHash,lang,'nav/link/Account/'+id,id===senderIDs[0]?'Safe Senders':'Blocked Senders');
        assert.equal(before,lang==='ru'?(id===senderIDs[0]?'Доверенные отправители':'Заблокированные отправители'):(id===senderIDs[0]?'Safe Senders':'Blocked Senders'));
      }
    }
    for(const hash of ['unknown',null])assert.equal(navPresentation.webuiRuNavPresentation(account,raw,hash),raw);
    for(const mutate of [
      c=>c.items.push({type:'link',name:'New',viewName:'new'}),c=>c.items.pop(),c=>c.items.reverse(),
      c=>c.items[1].name='Changed',c=>c.items[2].viewName='Changed',c=>c.items[1].permission='NewPermission',
      c=>c.icon='Changed',c=>c.permission='NewPermission',
    ]){
      const altered=structuredClone(account);
      mutate(altered.items.find(i=>i.container?.name==='Filters & Auto-Replies').container);
      const r=navTree.layoutNavNodes(altered);
      assert.equal(navPresentation.webuiRuNavPresentation(altered,r,pin.schemaHash),r);senderGuards++;
    }
    const mismatched=structuredClone(raw);accountFilters(mismatched).children[1].name='Changed';
    assert.equal(navPresentation.webuiRuNavPresentation(account,mismatched,pin.schemaHash),mismatched);senderGuards++;
    assert.equal(JSON.stringify(account),snap);assert.equal(JSON.stringify(raw),rawSnap);
    useSchemaStore.getState().setSchema(pin.data,pin.schemaHash);
    useSchemaStore.getState().setDisplayLanguage('ru');
    for(const id of senderIDs){
      assert.equal(useSchemaStore.getState().viewToSection[id],'Account');
      assert.ok(useSchemaStore.getState().searchIndex.some(e=>e.type==='link'&&e.viewName===id&&e.keywords.includes(id)));
    }
    renderSection='Account';renderLayout=account;renderHash=activeHash=pin.schemaHash;
    for(const lang of ['ru','en']){
      await app.changeLanguage(lang);
      for(let mask=0;mask<4;mask++){
        const allowed=senderIDs.filter((_,i)=>mask&(1<<i));
        const p=perms.createPermissionCheckers(allowed.map(id=>inputs.resolver.resolveObject(pin.data,id).permissionPrefix+'Get'));
        const visible=id=>layout.isLinkVisible(pin.data,id,p.canGet,p.hasPermission);
        assert.deepEqual(Array.from(flatten(group.children).filter(visible)),allowed);
        renderPath='/Account/'+(allowed[0]??senderIDs[0])+'/new';
        renderVisibility=id=>visible(id)||id==='x:MailRule';renderLock=()=>false;
        const html=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
        assert.equal(html.includes(lang==='ru'?'>Отправители<':'>Senders<'),!!mask);
        for(const id of senderIDs)assert.equal(html.includes('href="/Account/'+id+'"'),allowed.includes(id));
        if(mask)assert.ok(html.includes('aria-current="page"'));
        senderSSR++;
      }
      renderVisibility=id=>senderIDs.includes(id);renderLock=id=>id===senderIDs[0];
      const locked=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      assert.ok(!locked.includes('href="/Account/'+senderIDs[0]+'"')&&locked.includes('aria-describedby='));
      renderLock=()=>false;renderHash=activeHash='unknown';
      const fallback=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      assert.ok(fallback.includes('Safe Senders')&&fallback.includes('Blocked Senders')&&!fallback.includes('>Senders<'));
      renderHash=activeHash=pin.schemaHash;
    }
  }
  const settings=pin.data.layouts.find(l=>l.name==='Settings');
  renderSection='Settings';renderLayout=settings;
  const rawSettings=navTree.layoutNavNodes(settings);
  const nodes=navPresentation.webuiRuNavPresentation(settings,rawSettings,pin.schemaHash);
  assert.equal(sieveOf(nodes).displaySlot,'webuiRu.sieveNav.root');
  const rawOrder=Array.from(flatten(rawSettings)).sort();
  assert.deepEqual(Array.from(flatten(nodes)).sort(),rawOrder);
  renderVisibility=id=>ids.includes(id);renderLock=()=>false;renderPath='/Settings/'+ids[0]+'/new';
  for(const lang of ['ru','en']) {
    await app.changeLanguage(lang);
    for(const hash of [pin.schemaHash,'unknown']){
      renderHash=activeHash=hash;
      const html=render(RenderedSidebar,{width:240,maxWidth:520,onWidthChange:fatal});
      assert.ok(html.includes(hash===pin.schemaHash&&lang==='ru'?'>Скрипты Sieve<':'>Sieve<'));
      for(const id of ids)assert.ok(html.includes('href="/Settings/'+id+'"'));
      sieveRootSSR++;
    }
  }
}
assert.deepEqual([senderSSR,senderGuards,sieveRootSSR],[32,36,24]);
console.log('PASS UI-52-05: '+senderSSR+' sender Sidebar SSR cases, '+senderGuards+' guard fallbacks, '+sieveRootSSR+' Sieve root SSR cases; old/new schemas, ACL, routes, search, unknown fallback.');

// Stage53 actual singleton header, dropdown choice and new log filter controls.
const {VariantSelect:Stage53VariantSelect}=component('src/components/forms/VariantSelect.tsx',{
    '@/components/ui/combobox':{Combobox:({options})=>h('div',null,options.map(o=>h('span',{key:o.value,'data-option':o.value},o.label)))},
  '@/components/ui/select':{Select:({value,children})=>h('div',{'data-value':value},children),SelectContent:passthrough,
    SelectItem:({value,children})=>h('div',{'data-option':value},children),SelectTrigger:passthrough,SelectValue:()=>null},
  '@/components/forms/FieldRow':{FieldLabel:({label})=>h('label',null,label)},
  '@/components/forms/formContext':{...formContext,useInPanel:()=>false},
  '@/components/forms/formLogic':{VARIANT_FIELD:'@type'},
});
const {FilterField:Stage53FilterField}=component('src/components/lists/FilterFields.tsx',{
  '@/components/ui/input':{Input:({type,value,id})=>h('input',{type,value,id,readOnly:true})},
  '@/components/ui/select':{Select:({value,children})=>h('div',{'data-value':value},children),SelectContent:passthrough,
    SelectItem:({value,children})=>h('div',{'data-option':value},children),SelectTrigger:passthrough,SelectValue:()=>null},
  '@/components/ui/combobox':{Combobox:({options})=>h('div',null,options.map(o=>h('span',{key:o.value,'data-option':o.value},o.label)))},
  '@/components/common/ObjectPicker':{ObjectPicker:()=>null},
  '@/components/common/SearchInput':{SearchInput:({value,id})=>h('input',{value,id,readOnly:true})},
  '@/lib/schemaResolver':inputs.resolver,
});
let stage53FormCases=0;
for(const pin of updatedPins){
  const raw=JSON.stringify(pin.data);
  const name='x:DataRetention/DataBackup';
  resolved=resolvedView(pin.data,name);
  assert.equal(resolved.object.objectType.type,'singleton');
  const data={backupTarget:{'@type':'Disabled'}};
  const snap=JSON.stringify(data);
  formModel={schema:pin.data,resolved,mode:'edit',isSingleton:true,state:{data,original:{},fieldErrors:{}},
    parentForm:pin.data.forms[name],variantForm:null,sections:[],guard:{},save:fatal,remove:fatal,canUpdate:true,canDestroy:false};
  for(const hash of [pin.schemaHash,'unknown'])for(const lang of ['ru','en']){
    activeHash=hash;await app.changeLanguage(lang);
    const local=lang==='ru'&&hash===pin.schemaHash;
    const html=render(DynamicForm,{viewName:name,objectId:null});
    assert.ok(html.includes('>'+(local?'Резервное копирование':'Backup')+'</h1>'),html);
    assert.ok(html.includes(local?'Резервное копирование поддерживается для RocksDB и SQLite':'Backups are supported for RocksDB and SQLite data stores'));
    assert.equal(JSON.stringify(data),snap);
    const variants=pin.data.schemas['x:MtaRelayAuth'].variants;
    const rendered=render(Stage53VariantSelect,{label:'Authentication method',variantScope:'x:MtaRelayAuth',variants,value:'OAuthClient',onChange:fatal,readOnly:false});
    assert.ok(rendered.includes(local?'Конечная точка выдачи токенов OAuth 2.0':'OAuth 2.0 token endpoint'));
    assert.ok(rendered.includes('data-value="OAuthClient"'));
    for(const v of variants)assert.ok(rendered.includes('data-option="'+v.name+'"'));
    const filters=pin.data.lists['x:Log'].filters;
    for(const [id,ru] of [['level','Уровень'],['event','Событие'],['timestamp','Время']]){
      const filter=filters.find(f=>f.field===id);
      const values={event:'smtp',timestamp:'2026-11-30'};
      const fieldHtml=render(Stage53FilterField,{schema:pin.data,listKey:'x:Log',filter,values,isXPrefixed:true,onChange:fatal,onCommit:fatal});
      assert.ok(fieldHtml.includes('>'+(local?ru:filter.label)+'<'),fieldHtml);
      if(id==='event')assert.ok(fieldHtml.includes('value="smtp"'));
      if(id==='timestamp')assert.ok(fieldHtml.includes('type="date"')&&fieldHtml.includes('value="2026-11-30"'));
    }
    stage53FormCases++;
  }
  assert.equal(JSON.stringify(pin.data),raw);
}
assert.equal(stage53FormCases,8);
console.log('PASS Stage53 singleton Backup header/subtitle, SMTP auth dropdown and three new log filters: '+stage53FormCases+' actual SSR cases; original schema and values retained.');

// Stage55: exact original-backed captions; actual DynamicList and DynamicForm
// consumers, no mutation. Keep raw schema, route and permission identity.
let stage55Captions=0;
for(const pin of [...historicalPins,...inputs.pins,...updatedPins]){
  formSchema=pin.data;
  const snap=JSON.stringify(formSchema);
  for(const language of ['ru','en']){
    await app.changeLanguage(language);
    activeHash=pin.schemaHash;
    for(const [name,button,heading,edit] of [
      ['x:DnsServer','Подключить провайдера DNS','Провайдеры DNS','Изменить провайдера DNS'],
      ['x:Certificate','Добавить сертификат','Сертификаты TLS','Изменить сертификат'],
      ['x:EventTracingLevel','Настроить уровень события','Индивидуальные уровни журналирования','Изменить уровень события'],
      ['Mailbox','Создать папку','Настройки папок почтового ящика','Изменить папку'],
    ]){
      resolved=resolvedView(formSchema,name);
      const raw=resolved.list.singularName;
      const selected=resolved.list.labelProperty?{[resolved.list.labelProperty]:'RAW_LABEL'}:{};
      formModel={schema:formSchema,resolved,mode:'create',isSingleton:false,state:{data:selected,original:{},fieldErrors:{}},parentForm:null,variantForm:null,sections:[],guard:{},save:fatal,remove:fatal,canUpdate:true,canDestroy:true};
      const expected=language==='ru'?button:'Create '+raw;
      const html=render(DynamicForm,{viewName:name,objectId:null});
      assert.ok(html.includes('>'+expected+'</h1>'),html);
      formModel.mode='edit';
      assert.ok(render(DynamicForm,{viewName:name,objectId:'raw-id'}).includes('>'+(language==='ru'?edit:'Edit '+raw)+(resolved.list.labelProperty?': RAW_LABEL':'')+'</h1>'), name);
      allowCreate=true;
      const listHtml=render(DynamicList,{viewName:name});
      assert.ok(listHtml.includes(expected)&&listHtml.includes(language==='ru'?heading:resolved.list.title),name+' '+language+' '+listHtml);
      stage55Captions++;
    }
  }
  assert.equal(JSON.stringify(formSchema),snap);
}
// Actual VariantSelect mapped to the established combobox API. Exercise raw
// option identities, order, selection, read-only, RU/EN, and local filter.
let capturedProviders;
const {VariantSelect:ProviderSelect}=component('src/components/forms/VariantSelect.tsx',{
  '@/components/ui/combobox':{Combobox:p=>{capturedProviders=p;return h('span',null,p.options.find(o=>o.value===p.value)?.label);}},
  '@/components/ui/select':{Select:fatal,SelectContent:fatal,SelectItem:fatal,SelectTrigger:fatal,SelectValue:fatal},
  '@/components/forms/FieldRow':{FieldLabel:({label})=>h('label',null,label)},
  '@/components/forms/formContext':{...formContext,useInPanel:()=>false},
  '@/components/forms/formLogic':{VARIANT_FIELD:'@type'},
});
const {filterComboboxOptions}=mod('src/components/ui/comboboxSearch.ts');
let providerCases=0;
for(const pin of [...historicalPins,...inputs.pins,...updatedPins]){
  formSchema=pin.data;
  const variants=pin.data.schemas['x:DnsServer'].variants,snap=JSON.stringify(variants);
  for(const hash of [pin.schemaHash,'unknown'])for(const lang of ['ru','en'])for(const readOnly of [false,true]){
    activeHash=hash;await app.changeLanguage(lang);
    let selected;
    render(ProviderSelect,{variantScope:'x:DnsServer',variants,value:'Tsig',onChange:v=>{selected=v;},readOnly});
    assert.equal(capturedProviders.value,'Tsig');
    assert.equal(capturedProviders.disabled,readOnly);
    assert.deepEqual(JSON.parse(JSON.stringify(capturedProviders.options.map(o=>[o.value,o.label]))),JSON.parse(JSON.stringify(variants.map(v=>[v.name,v.label]))));
    assert.equal(filterComboboxOptions(capturedProviders.options,'cloudFLARE')[0].value,'Cloudflare');
    assert.equal(filterComboboxOptions(capturedProviders.options,'RFC2136')[0].value,'Tsig');
    assert.equal(filterComboboxOptions(capturedProviders.options,'no-such-provider-123').length,0);
    capturedProviders.onValueChange('Cloudflare');assert.equal(selected,'Cloudflare');
    assert.equal(JSON.stringify(variants),snap);
    providerCases++;
  }
}
// Grouping is guarded to 1.2.2; preserve every leaf exactly once.
const leaves=nodes=>nodes.flatMap(n=>n.kind==='link'?[n.viewName]:leaves(n.children));
let storageCases=0;
for(const pin of updatedPins){
  const settings=pin.data.layouts.find(l=>l.name==='Settings');
  const original=navTree.layoutNavNodes(settings),snapshot=JSON.stringify(original);
  const result=navPresentation.webuiRuNavPresentation(settings,original,pin.schemaHash);
  const storage=result.find(n=>n.displaySlot==='nav/container/Settings/Storage');
  const data=storage.children[0], retention=storage.children.find(n=>n.displaySlot.endsWith('/Data Retention'));
  assert.equal(data.displaySlot,'webuiRu.dataStoreNav.root');
  assert.deepEqual(JSON.parse(JSON.stringify(leaves(data.children))),['x:DataStore','x:DataRetention/DataBackup']);
  assert.ok(!leaves(retention.children).includes('x:DataRetention/DataBackup'));
  assert.deepEqual([...leaves(result)].sort(),[...leaves(original)].sort());
  assert.equal(JSON.stringify(original),snapshot);
  for(const hash of ['unknown',null,...historicalPins.map(p=>p.schemaHash),...inputs.pins.map(p=>p.schemaHash)]){
    const fallback=navPresentation.webuiRuNavPresentation(settings,original,hash);
    assert.equal(fallback.find(n=>n.displaySlot==='nav/container/Settings/Storage'),original.find(n=>n.displaySlot==='nav/container/Settings/Storage'));
  }
  const bad=structuredClone(settings);
  bad.items.find(i=>i.container?.name==='Storage').container.items[0].name='Changed';
  const badNodes=navTree.layoutNavNodes(bad);
  assert.equal(navPresentation.webuiRuNavPresentation(bad,badNodes,pin.schemaHash).find(n=>n.displaySlot==='nav/container/Settings/Storage'),badNodes.find(n=>n.displaySlot==='nav/container/Settings/Storage'));
  activeHash=pin.schemaHash;await app.changeLanguage('ru');
  assert.equal(display(data.displaySlot,data.name),'Хранилище данных');
  assert.equal(display(data.children[0].displaySlot,data.children[0].name),'Основные настройки');
  assert.equal(display(data.children[1].displaySlot,data.children[1].name),'Резервирование');
  storageCases++;
}
console.log('PASS Stage55 '+JSON.stringify({stage55Captions,providerCases,storageCases})+' display/selection/guard cases; no server mutation.');
