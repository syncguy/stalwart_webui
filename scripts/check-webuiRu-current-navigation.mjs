// Run the actual navigation adapter against both pinned current server layouts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {create} from 'zustand';
import {createElement,useState,useId} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import * as jsxRuntime from 'react/jsx-runtime';
import ts from 'typescript';
import {sourceModule,readJson} from './lib/locale-source.mjs';
import {next,labels} from './check-webuiRu-current-migration-preflight.mjs';

const root=new URL('../',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,root),'utf8');
const load=(name,imports={})=>sourceModule(read(name),name,imports);
const flat=load('src/i18n/webuiRuFlatResolver.ts');
const resolver=flat.createFlatResolver(readJson(read('.artifacts/webuiRu-current-migration/catalog.editorial-candidate.json'),'current catalogue'));
const tree=load('src/components/layout/navTree.ts');
const nav=load('src/components/layout/webuiRuNavPresentation.ts',{'@/i18n/webuiRuFlatResolver':flat});
const transform=(layout,nodes,hash)=>nav.webuiRuNavPresentation(layout,nodes,hash);
const storage=nodes=>nodes.find(n=>n.displaySlot==='nav/container/Settings/Storage');
const rawStorage=layout=>layout.items.find(n=>n.container?.name==='Storage').container;
const leafList=nodes=>Array.from(nodes).flatMap(n=>n.kind==='link'?[n]:leafList(n.children));
const allNodes=nodes=>Array.from(nodes).flatMap(n=>n.kind==='link'?[n]:[n,...allNodes(n.children)]);
const identity=(layout,nodes)=>leafList(nodes).map(n=>JSON.stringify([n.viewName,n.icon??null,tree.viewPath(layout.name,n.viewName)])).sort();
const result=[];
for(let i=0;i<next.length;i++){
  const {data,schemaHash}=next[i],edition=flat.schemaEdition(schemaHash),other=next[1-i].schemaHash;
  let layouts=0,leaves=0,presentationLabels=0,negative=0;
  for(const layout of data.layouts){
    const before=JSON.stringify(layout),nodes=tree.layoutNavNodes(layout),snapshot=JSON.stringify(nodes);
    const changed=transform(layout,nodes,schemaHash);
    assert.deepEqual(identity(layout,changed),identity(layout,nodes),layout.name);
    assert.equal(JSON.stringify(layout),before,'Raw layout mutated');
    assert.equal(JSON.stringify(nodes),snapshot,'Input nodes mutated');
    for(const node of allNodes(changed)){
      if(!node.displaySlot.startsWith('webuiRu.'))continue;
      const label=labels[node.displaySlot];
      assert.ok(label,node.displaySlot);
      assert.equal(label.original,node.name,node.displaySlot);
      assert.equal(resolver.schemaText(schemaHash,'ru',node.displaySlot,node.name),label.ru,node.displaySlot);
      assert.equal(resolver.schemaText(schemaHash,'en',node.displaySlot,node.name),node.name,node.displaySlot);
      presentationLabels++;
    }
    for(const hash of [null,'unknown','oLqEFcJg7RaPAj9d1ZE1xTSXbBw2j9hxPXMmvoLUPyw','EcVM8mQ6kU75IP847jlrU1pKJ9pjMOocOTjbemNR9J4']){
      assert.equal(transform(layout,nodes,hash),nodes);negative++;
    }
    layouts++;leaves+=leafList(nodes).length;
  }
  const layout=data.layouts.find(l=>l.name==='Settings');
  assert.ok(layout);
  const nodes=tree.layoutNavNodes(layout),before=storage(nodes),after=storage(transform(layout,nodes,schemaHash));
  assert.ok(before&&after);
  assert.notEqual(after,before,'Storage presentation must be restored');
  const group=after.children.find(n=>n.displaySlot==='webuiRu.dataStoreNav.root');
  assert.ok(group&&group.kind==='container');
  assert.equal(group.children.length,2);
  assert.equal(group.children[0].viewName,'x:DataStore');
  assert.equal(group.children[1].viewName,'x:DataRetention/DataBackup');
  assert.equal(resolver.schemaText(schemaHash,'ru',group.displaySlot,group.name),'Хранилище данных');
  assert.equal(resolver.schemaText(schemaHash,'ru',group.children[0].displaySlot,group.children[0].name),'Основные настройки');
  assert.equal(resolver.schemaText(schemaHash,'ru',group.children[1].displaySlot,group.children[1].name),'Резервирование');
  const retention=after.children.find(n=>n.displaySlot==='nav/container/Settings/Storage/Data Retention');
  assert.ok(retention&&retention.kind==='container');
  assert.ok(!leafList(retention.children).some(n=>n.viewName==='x:DataRetention/DataBackup'));
  assert.equal(leafList(after.children).filter(n=>n.viewName==='x:DataRetention/DataBackup').length,1);
  const route=tree.viewPath('Settings','x:DataRetention/DataBackup');
  assert.equal(tree.activeViewName([after],route,'Settings'),'x:DataRetention/DataBackup');
  assert.equal(storage(transform(layout,nodes,other)),before,'Other edition must fail closed');negative++;
  for(const mutate of [
    raw=>{raw.icon='changed';},
    raw=>{raw.items.reverse();},
    raw=>{raw.items[0].name+=' changed';},
    raw=>{raw.items.push({...raw.items[0]});},
    raw=>{raw.items.find(n=>n.type==='container'&&n.name==='Data Retention').items[2].viewName+='Changed';},
    raw=>{raw.items[0].extra='unexpected';},
  ]){
    const copy=structuredClone(layout);mutate(rawStorage(copy));
    const rawNodes=tree.layoutNavNodes(copy);
    assert.equal(storage(transform(copy,rawNodes,schemaHash)),storage(rawNodes),'Changed raw Storage tree must remain untouched');
    negative++;
  }
  const changedNodes=JSON.parse(JSON.stringify(nodes));
  storage(changedNodes).children[0].viewName+='Changed';
  assert.equal(storage(transform(layout,changedNodes,schemaHash)),storage(changedNodes),'Changed presentation tree must remain untouched');
  negative++;
  result.push({edition,layouts,leaves,presentationLabels,negative,backupRoute:route});
}

// Exercise the production store with real Zustand and the production dispatcher.
// The unrelated ACL helpers are deliberately unavailable in this search-only test.
const current=load('src/i18n/webuiRuCurrentText.ts',{
  './schema/webuiRu-current.json':readJson(read('src/i18n/schema/webuiRu-current.json'),'committed catalogue'),
  './webuiRuFlatResolver':flat,
});
const layoutModule=load('src/lib/layout.ts',{
  '@/lib/schemaResolver':{}, '@/lib/permissions':{}, '@/extensions/pages':{},
});
const {useSchemaStore:store}=load('src/stores/schemaStore.ts',{
  zustand:{create},
  '@/i18n/webuiRuCurrentText':current,
  '@/lib/layout':layoutModule,
});
const plain=value=>JSON.parse(JSON.stringify(value));
const searchResult=[];
for(const {data,schemaHash,edition} of next){
  const raw=JSON.stringify(data);
  store.getState().setDisplayLanguage('en');
  store.getState().setSchema(data,schemaHash);
  const en=plain(store.getState().searchIndex);
  const sectionMap=store.getState().viewToSection;
  assert.ok(en.length>0);
  assert.equal(store.getState().schema,data);
  store.getState().setDisplayLanguage('ru');
  const ru=plain(store.getState().searchIndex);
  assert.equal(ru.length,en.length);
  assert.equal(store.getState().schema,data);
  assert.equal(store.getState().viewToSection,sectionMap);
  let translated=0,links=0;
  const navigationCount=data.layouts.reduce((n,l)=>n+leafList(tree.layoutNavNodes(l)).length,0);
  for(let i=0;i<en.length;i++){
    const {text:enText,breadcrumb:enBreadcrumb,...enIdentity}=en[i];
    const {text:ruText,breadcrumb:ruBreadcrumb,...ruIdentity}=ru[i];
    assert.deepEqual(ruIdentity,enIdentity,'Search identity or raw keywords changed');
    assert.ok(typeof ruBreadcrumb==='string'&&typeof enBreadcrumb==='string');
    if(ruText!==enText)translated++;
    if(i<navigationCount){
      assert.equal(en[i].type,'link');
      assert.equal(en[i].keywords?.[1],en[i].viewName);
      const slot='nav/link/'+en[i].section+'/'+en[i].viewName;
      assert.equal(ruText,resolver.schemaText(schemaHash,'ru',slot,enText),slot);
      links++;
    }
  }
  assert.ok(translated>0&&links>0);
  assert.equal(links,navigationCount);
  store.getState().setDisplayLanguage('en');
  assert.deepEqual(plain(store.getState().searchIndex),en,'RU to EN round trip');
  store.getState().setDisplayLanguage('ru');
  assert.deepEqual(plain(store.getState().searchIndex),ru,'EN to RU round trip');
  for(const hash of [null,'unknown']){
    store.getState().setSchema(data,hash);
    assert.deepEqual(plain(store.getState().searchIndex),en,'Unsupported schema must use English');
    assert.equal(store.getState().schema,data);
  }
  store.getState().setSchema(data,schemaHash);
  assert.deepEqual(plain(store.getState().searchIndex),ru,'Restoring supported schema must restore Russian');
  assert.equal(JSON.stringify(data),raw,'Search mutated the API schema');
  searchResult.push({edition,entries:en.length,translated,links});
}


/* Targeted synthetic SSR of Astra 031's booking display consumers.
 * Real schema resolver, catalogue, profile model and React renderers;
 * form context, translation hook and low-level controls are isolated fixtures.
 * This is not a browser, save/validation or live permission test.
 */
const schemaResolver=load('src/lib/schemaResolver.ts');
const embedded=load('src/lib/embeddedSchema.ts',{'@/lib/jmapUtils':{SECRET_MASK:'fixture-secret-mask'}});
const profileModel=load('src/features/booking/profile/model.ts',{'@/lib/embeddedSchema':embedded});
const profileFields=load('src/features/booking/profile/fields.ts',{
  '@/lib/schemaResolver':schemaResolver,'./model':profileModel,
});
const clientCatalogues=Object.fromEntries(['en','ru'].map(lang=>[lang,readJson(read('src/i18n/'+lang+'.json'),lang)]));
let testLanguage='en',testHash=null,testContext={};
const t=(key,fallback)=>key.split('.').reduce((a,k)=>a?.[k],clientCatalogues[testLanguage])??fallback;
const display=(slot,original)=>current.schemaText(testHash,testLanguage,slot,original);
const render=(Component,props)=>renderToStaticMarkup(createElement(Component,props));
const escaped=text=>render('span',{children:text}).slice(6,-7);
const contains=(html,text,slot)=>assert.ok(html.includes(escaped(text)),slot+' missing rendered text: '+text+'; HTML: '+html);
const fieldIds=(prefix,names)=>{
  const id=prefix+'-'+names.join('-');
  return {inputId:id,labelId:id+'-label',descriptionId:id+'-description',errorId:id+'-error'};
};
const controls={
  FieldLabel:({label})=>createElement('span',null,label),
  FieldError:({error})=>error?createElement('span',null,error):null,
  FieldRow:()=>null,
};
const common={
  'react/jsx-runtime':jsxRuntime,
  'react-i18next':{useTranslation:()=>({t})},
  '@/hooks/useSchemaText':{useSchemaText:()=>display},
  '@/components/ui/label':{Label:({children,htmlFor})=>createElement('label',{htmlFor},children)},
  '@/components/ui/switch':{Switch:({id,checked,disabled})=>createElement('input',{type:'checkbox',id,checked,disabled,readOnly:true})},
  '@/components/forms/FieldRow':controls,
  '@/components/forms/widgets/FieldControl':{FieldControl:({control})=>createElement('input',control)},
  '@/components/forms/formContext':{fieldIds,useFormContext:()=>testContext},
  '@/lib/utils':{cn:(...args)=>args.filter(Boolean).join(' ')},
  './fields':profileFields,
  './model':profileModel,
};
const component=(file,imports={})=>sourceModule(ts.transpileModule(read(file),{
  compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,file+'.js',{...common,...imports});
const {ProfileHeaderRow}=component('src/features/booking/profile/ProfileHeaderRow.tsx',{
  'lucide-react':{Globe:()=>null},
  '@/hooks/useNow':{useNow:()=>0},
  '@/lib/embeddedSchema':embedded,
  '@/lib/format':{formatDate:()=>'',formatDateTime:()=>'',formatList:()=>''},
  '@/lib/imageField':{imageSource:()=>null},
  '../BookingLinksPanel':{LinkRow:()=>null},
  '@/stores/authStore':{useAuthStore:select=>select({primaryAccountId:'fixture',accounts:{fixture:{name:'Fixture'}}})},
});
const {PauseRow}=component('src/features/booking/profile/PauseRow.tsx');
const {LimitsRow}=component('src/features/booking/profile/LimitsRow.tsx');
const {StatusBadge}=component('src/features/booking/BookingStatusBadge.tsx',{
  '@/lib/schemaResolver':schemaResolver,
  '@/components/values/ScalarValues':{EmptyValue:()=>null},
  './model':{BOOKING_STATUS_STYLE:{}},
});
const bookingResult=[];
for(const {data,schemaHash,edition} of next){
  const snapshot=JSON.stringify(data);
  let profileCases=0,badgeCases=0;
  const fields=profileFields.profileFields(data,['slug','paused','enable',...profileModel.LIMIT_FIELDS]);
  const variants=data.enums.BookingStatus??[];
  if(data.schemas[profileModel.PROFILE_OBJECT]){
    assert.ok(fields.has('slug')&&fields.has('paused')&&fields.has('enable'),'Missing booking fields: '+edition);
    for(const name of profileModel.LIMIT_FIELDS)assert.ok(fields.has(name),name);
  }
  for(const [language,hash] of [['en',schemaHash],['ru',schemaHash],['ru',null]]){
    testLanguage=language;testHash=hash;
    if(fields.has('slug')){
      const slug=fields.get('slug'),pause=fields.get('paused'),enable=fields.get('enable');
      assert.ok(slug.field.patternHint,'Booking slug hint missing');
      const propsFor=entry=>({field:entry.field,formField:{...entry.formField,label:display('form/'+entry.formKey+'/field/'+entry.formField.name,entry.formField.label)},data:{},errors:{},readOnly:true,onFieldChange:()=>assert.fail('SSR mutated field')});
      testContext={schema:data,idPrefix:'fixture',baseline:{}};
      const hint=display('field/'+slug.fieldOwner+'/slug/patternHint',slug.field.patternHint);
      const help=t('booking.slugHelpUnsaved','Leave it empty and the address of the account is used when the profile is saved.');
      const header=render(ProfileHeaderRow,propsFor(slug));
      contains(header,hint,'unsaved slug hint');
      contains(header,help,'unsaved slug client help');
      contains(header,display('form/'+enable.formKey+'/field/enable',enable.formField.label),'publish label');
      testContext={...testContext,baseline:{slug:'fixture'}};
      const saved=render(ProfileHeaderRow,{...propsFor(slug),data:{slug:'fixture'}});
      contains(saved,hint,'saved slug hint');
      assert.ok(!saved.includes(escaped(help)),'Unsaved help shown after save');
      const pauseHtml=render(PauseRow,propsFor(pause));
      contains(pauseHtml,display('field/'+pause.fieldOwner+'/paused/description',pause.field.description),'pause description');
      const limitHtml=render(LimitsRow,propsFor(slug));
      for(const name of profileModel.LIMIT_FIELDS){
        const field=fields.get(name);
        const label=display('form/'+field.formKey+'/field/'+name,field.formField.label);
        assert.ok(limitHtml.includes('aria-label="'+escaped(label)+'"'),'Limit aria-label '+name);
      }
      profileCases+=4;
    }
    for(const variant of variants){
      const html=render(StatusBadge,{schema:data,status:variant.name});
      contains(html,display('enum/BookingStatus/'+variant.name+'/label',variant.label),'booking status label');
      if(variant.explanation)assert.ok(html.includes('title="'+escaped(display('enum/BookingStatus/'+variant.name+'/explanation',variant.explanation))+'"'),'Booking status explanation');
      assert.ok(html.includes('data-status="'+escaped(variant.name)+'"'),'Raw status ID changed');
      badgeCases++;
    }
  }
  assert.equal(JSON.stringify(data),snapshot,'Booking SSR mutated the API schema');
  bookingResult.push({edition,profileCases,badgeCases});
}
assert.ok(bookingResult.some(r=>r.profileCases>0),'No profile consumers exercised');
assert.ok(bookingResult.some(r=>r.badgeCases>0),'No booking status consumers exercised');


// Remaining targeted checks from review 031: actual validation engine and
// compact embedded renderer. The hook/JMAP transport is not mounted.
const formLogic=load('src/components/forms/formLogic.ts',{
  '@/lib/jmapPatch':{}, '@/lib/schemaResolver':schemaResolver,
  '@/lib/jmapUtils':{SECRET_MASK:'fixture-secret-mask'}, '@/lib/embeddedSchema':embedded,
  '@/lib/fieldRules':{}, '@/lib/localDateTime':{}, '@/lib/setEntries':{},
  '@/extensions/widgets':{resolveWidget:()=>({}),widgetTraits:()=>({})},
});
const interpolate=(template,params)=>Object.entries(params).reduce((out,[key,value])=>out.replaceAll('{{'+key+'}}',String(value??'')),template);
assert.equal(interpolate('{{label}}:',{label:'Sort Order'}),'Sort Order:');
assert.equal(interpolate('{{label}}:',{label:'Порядок сортировки'}),'Порядок сортировки:');
const scalar=({value})=>createElement('span',null,String(value??''));
const {EmbeddedSummaryValue}=component('src/components/values/FieldValue.tsx',{
  react:{Fragment:jsxRuntime.Fragment},
  'react-i18next':{useTranslation:()=>({t:(key,fallback,params={})=>interpolate(t(key,fallback),params)})},
  'lucide-react':{ChevronRight:()=>null},
  '@/components/ui/badge':{Badge:({children,title})=>createElement('span',{title},children)},
  '@/components/ui/collapsible':{},
  '@/components/common/HelpTooltip':{},
  '@/lib/format':{},
  '@/extensions/widgets':{resolveWidget:()=>({})},
  '@/lib/schemaResolver':schemaResolver,
  '@/lib/embeddedSchema':embedded,
  '@/components/values/ScalarValues':{BooleanValue:scalar,EmptyValue:()=>null,EnumValue:scalar,NumberValue:scalar,ObjectIdValue:scalar,ScalarLabel:scalar,StringValue:scalar},
});
const formResult=[];
for(const {data,schemaHash,edition} of next){
  const snapshot=JSON.stringify(data);
  const slug=profileFields.profileFields(data,['slug']).get('slug');
  assert.ok(slug?.field.patternHint,edition+' missing slug pattern hint');
  const invalid=['!!!','a b','💥','/','?'].find(value=>formLogic.fieldRuleIssue(slug.field,value)==='pattern');
  assert.ok(invalid,edition+' no invalid slug fixture');
  let validationCases=0,summaryCases=0,numberLabels=0;
  for(const [language,hash] of [['en',schemaHash],['ru',schemaHash],['ru',null]]){
    testLanguage=language;testHash=hash;
    const msgs={localTime:'invalid time',localDate:'invalid date',emailAddress:'invalid email',pattern:'invalid pattern',reserved:'reserved',widget:()=>assert.fail('Unexpected widget validation'),
      patternHint:(owner,name,original)=>owner?display('field/'+owner+'/'+name+'/patternHint',original):original};
    const fields={properties:{slug:slug.field}},values={slug:invalid};
    const expected=display('field/'+slug.fieldOwner+'/slug/patternHint',slug.field.patternHint);
    // Both field-level and Save validation invoke validateFormat with this callback.
    assert.equal(formLogic.validateFormat(values,fields,data,msgs,undefined,slug.fieldOwner).slug,expected);
    assert.equal(formLogic.validateFormat(values,fields,data,msgs,new Set(['slug']),slug.fieldOwner,{container:slug.fieldOwner,opaque:new Set()}).slug,expected);
    assert.equal(formLogic.validateFormat(values,fields,data,msgs,new Set(),slug.fieldOwner).slug,undefined);
    const rawServerText='Server validation detail';
    const mapped=formLogic.mapSetError({type:'invalidProperties',properties:['slug'],description:rawServerText},new Set(['slug']),{general:'general',invalidValue:'invalid',validation:()=>expected});
    assert.equal(mapped.fieldErrors.slug,rawServerText,'Raw server error was changed');
    validationCases+=4;
    for(const [objectName,entry] of Object.entries(data.schemas)){
      const variants=entry.type==='multiple'?entry.variants:[null];
      for(const variant of variants){
        const value=variant?{'@type':variant.name}:{};
        const resolved=embedded.resolveEmbedded(data,objectName,value);
        const numeric=resolved?.form?.sections.flatMap(s=>s.fields).find(ff=>ff.name!=='@type'&&resolved.fields?.properties[ff.name]?.type.type==='number'&&ff.label);
        if(numeric)value[numeric.name]=123;
        if(!variant?.label&&!numeric)continue;
        const html=render(EmbeddedSummaryValue,{schema:data,objectName,value});
        if(variant?.label){
          contains(html,display('variant/'+objectName+'/'+variant.name+'/label',variant.label),'embedded variant '+objectName);
          if(variant.explanation)assert.ok(html.includes('title="'+escaped(display('variant/'+objectName+'/'+variant.name+'/explanation',variant.explanation))+'"'),'Embedded variant explanation '+objectName);
          summaryCases++;
        }
        if(numeric){
          const owner=resolved.schemaName&&data.forms[resolved.schemaName]?resolved.schemaName:objectName;
          const label=display('form/'+owner+'/field/'+numeric.name,numeric.label);
          contains(html,label,'embedded numeric field '+owner+'/'+numeric.name);
          contains(html,'123','raw numeric value');
          numberLabels++;
        }
      }
    }
  }
  assert.equal(JSON.stringify(data),snapshot,'Form/summary changed schema');
  assert.ok(summaryCases>0&&numberLabels>0);
  formResult.push({edition,validationCases,summaryCases,numberLabels});
}


// Evaluate the exact propertyLabel expression from applySetError with the
// real schema resolver and mapSetError, without mounting the form/JMAP hook.
const hookFile='src/components/forms/useDynamicForm.ts';
const hookSource=ts.createSourceFile(hookFile,read(hookFile),ts.ScriptTarget.Latest,true);
const callbacks=[];
function visitHook(node){
  if(ts.isPropertyAssignment(node)&&node.name.getText(hookSource)==='propertyLabel')callbacks.push(node.initializer.getText(hookSource));
  ts.forEachChild(node,visitHook);
}
visitHook(hookSource);
assert.equal(callbacks.length,1,'Expected one actual Save error propertyLabel callback');
const {propertyLabelFor}=sourceModule('export const propertyLabelFor=(schema,fields,state,display,nestedFieldLabel,resolveEmbedded)=>('+callbacks[0]+');','save-error-property-label.ts');
const saveErrorResult=[];
for(const {data,schemaHash,edition} of next){
  let translated=0,checks=0;
  for(const [fieldOwner,fields] of Object.entries(data.fields)){
    for(const [top,field] of Object.entries(fields.properties)){
      if(field.type.type!=='object')continue;
      const objectName=field.type.objectName;
      const entry=data.schemas[objectName];
      if(!entry)continue;
      const variants=entry.type==='multiple'?entry.variants:[null];
      for(const variant of variants){
        const value=variant?{'@type':variant.name}:{};
        const resolved=embedded.resolveEmbedded(data,objectName,value);
        if(!resolved?.form)continue;
        const owner=resolved.schemaName&&data.forms[resolved.schemaName]?resolved.schemaName:objectName;
        const ff=embedded.embeddedEntries(resolved).find(e=>e.formField.name!=='@type'&&e.formField.label)?.formField;
        if(!ff)continue;
        const property=top+'/'+ff.name;
        const slot='form/'+owner+'/field/'+ff.name;
        const raw=ff.label,rawError='Server validation detail';
        const state={data:{[top]:value}};
        const before=JSON.stringify(state);
        for(const [language,hash] of [['en',schemaHash],['ru',schemaHash],['ru',null]]){
          testLanguage=language;testHash=hash;
          const expected=display(slot,raw);
          const label=propertyLabelFor(data,fields,state,display,embedded.nestedFieldLabel,embedded.resolveEmbedded);
          assert.equal(label(property),expected,edition+' '+fieldOwner+' '+property);
          const messages={general:'General',invalidValue:'Invalid',validation:()=>assert.fail('Unexpected validation error'),propertyLabel:label};
          const error={type:'invalidProperties',properties:[property],description:rawError};
          const fallback=formLogic.mapSetError(error,new Set([top]),messages);
          assert.equal(fallback.fieldErrors[top],expected+': '+rawError);
          assert.equal(fallback.general,'General ('+expected+')');
          const direct=formLogic.mapSetError(error,new Set([top]),{...messages,rendersPath:()=>true});
          assert.equal(direct.fieldErrors[property],rawError);
          assert.equal(direct.general,'General');
          assert.equal(JSON.stringify(state),before);
          if(language==='ru'&&hash===schemaHash&&expected!==raw)translated++;
          checks++;
        }
      }
    }
  }
  assert.ok(translated>0&&checks>0,edition+' missing translated nested error cases');
  saveErrorResult.push({edition,translated,checks});
}


// Astra 033: narrowly scoped real consumer checks, with isolated controls.
const pass=({children})=>children;
const finalFormContext={...common['@/components/forms/formContext'],useInPanel:()=>false,
  useFieldScope:()=>({path:[]}),usePlaceholders:()=>({}),PanelContext:pass,
  EnclosingSchemaContext:pass,EnclosingValueContext:pass,PlaceholderContext:pass};
const selectStubs={Select:pass,SelectContent:pass,SelectValue:()=>null,
  SelectTrigger:({children,id,'aria-label':ariaLabel})=>createElement('div',{id,'aria-label':ariaLabel},children),
  SelectItem:({children,value,title})=>createElement('span',{'data-value':value,title},children)};
const {VariantSelect}=component('src/components/forms/VariantSelect.tsx',{
  '@/components/ui/select':selectStubs,'@/components/ui/combobox':{Combobox:()=>null},
  '@/components/forms/formContext':finalFormContext,'@/components/forms/formLogic':formLogic});
const {EmbeddedObjectEditor}=component('src/components/forms/widgets/EmbeddedObjectWidget.tsx',{
  react:{useState},'@/components/forms/formContext':finalFormContext,
  '@/components/forms/VariantSelect':{VariantSelect},
  '@/extensions/placeholders':{derivedPlaceholders:()=>null},
  '@/lib/schemaResolver':schemaResolver,'@/lib/embeddedSchema':embedded});
const {EnumValue}=component('src/components/values/ScalarValues.tsx',{
  'lucide-react':{},'@/components/ui/badge':{Badge:({children,title})=>createElement('span',{title},children)},
  '@/components/common/CopyButton':{},'@/lib/webUrl':{},'@/data/objectOptions':{},
  '@/lib/format':{},'@/lib/schemaResolver':schemaResolver,'@/lib/jmapUtils':{SECRET_MASK:'fixture-secret-mask'},
  '@/lib/embeddedSchema':embedded});
const {EnumMapTableWidget}=component('src/components/forms/widgets/EnumMapTableWidget.tsx',{
  react:{useState,useId},'lucide-react':{},'@/components/ui/select':selectStubs,
  '@/components/forms/formContext':finalFormContext,'@/lib/schemaResolver':schemaResolver,
  '@/lib/embeddedSchema':embedded,'@/lib/enumTable':load('src/lib/enumTable.ts'),
  '@/lib/format':{formatNumber:String}});
const headings=readJson(read('scripts/data/webuiRu-current-astra-033.json'),'heading corrections').entries;
const headingSlots=new Set(headings.map(e=>e.slot));
const astra033Result=[];
const unchanged=()=>assert.fail('SSR changed API data');
for(const {data,schemaHash,edition} of next){
  const snapshot=JSON.stringify(data);
  const editors=[];
  for(const [objectName,entry] of Object.entries(data.schemas)){
    for(const variant of entry.type==='multiple'?entry.variants:[null]){
      const value=variant?{'@type':variant.name}:{};
      const resolved=embedded.resolveEmbedded(data,objectName,value);
      if(!resolved?.form||!resolved.fields)continue;
      const owner=resolved.schemaName&&data.forms[resolved.schemaName]?resolved.schemaName:objectName;
      const sections=resolved.form.sections.flatMap((s,i)=>s.title&&s.fields.some(ff=>{
        const field=resolved.fields.properties[ff.name];return field&&embedded.isEditableEntry(field);
      })?[{slot:'form/'+owner+'/section/section-'+i,title:s.title}]:[]);
      if(sections.length>1&&(sections.some(s=>headingSlots.has(s.slot))||owner.includes('BookingPage'))){
        editors.push({objectName,value,sections});
      }
    }
  }
  const bookingKind=Object.entries(data.fields).filter(([owner])=>owner.startsWith('x:BookingPage'))
    .map(([,fields])=>fields.properties.kind?.type).find(type=>type?.type==='object'&&data.schemas[type.objectName]?.type==='multiple');
  assert.ok(bookingKind,edition+' booking kind absent');
  const bookingVariants=data.schemas[bookingKind.objectName].variants;
  assert.ok(bookingVariants.some(v=>v.explanation),edition+' booking variant explanations absent');
  let sectionsChecked=0,eventTips=0,variantTips=0,brandRows=0;
  for(const [language,hash] of [['en',schemaHash],['ru',schemaHash],['ru',null]]){
    testLanguage=language;testHash=hash;testContext={schema:data,idPrefix:'astra033',mode:'edit',baseline:{}};
    const seen=new Set();
    for(const {objectName,value,sections} of editors){
      const html=render(EmbeddedObjectEditor,{objectName,value,readOnly:true,onChange:unchanged});
      for(const section of sections){
        contains(html,display(section.slot,section.title),section.slot);
        seen.add(section.slot);sectionsChecked++;
      }
    }
    for(const slot of headingSlots)assert.ok(seen.has(slot),edition+' missing heading fixture '+slot);
    for(const v of data.enums.EventType??[]){
      if(!v.explanation)continue;
      const html=render(EnumValue,{schema:data,enumName:'EventType',value:v.name});
      assert.ok(html.includes('title="'+escaped(display('enum/EventType/'+v.name+'/explanation',v.explanation))+'"'),'EventType '+v.name);
      eventTips++;
    }
    const variantHtml=render(VariantSelect,{variantScope:bookingKind.objectName,variants:bookingVariants,value:bookingVariants[0].name,readOnly:true,onChange:unchanged});
    for(const v of bookingVariants)if(v.explanation){
      assert.ok(variantHtml.includes('title="'+escaped(display('variant/'+bookingKind.objectName+'/'+v.name+'/explanation',v.explanation))+'"'),'Booking variant '+v.name);
      variantTips++;
    }
    if(data.enums.BrandField&&data.enums.BrandFieldAccess){
      const type={type:'map',keyClass:{type:'enum',enumName:'BrandField'},valueClass:{type:'enum',enumName:'BrandFieldAccess'}};
      const html=render(EnumMapTableWidget,{type,formField:{label:'Access'},value:{},control:{},readOnly:true,onChange:unchanged});
      for(const v of data.enums.BrandField){
        const label=display('enum/BrandField/'+v.name+'/label',v.label);
        assert.ok(html.includes('data-key="'+escaped(v.name)+'"'),'BrandField raw ID');
        assert.ok(html.includes('aria-label="'+escaped('Access: '+label)+'"'),'BrandField aria '+v.name);
        contains(html,label,'BrandField '+v.name);brandRows++;
      }
      for(const v of data.enums.BrandFieldAccess){
        assert.ok(html.includes('data-value="'+escaped(v.name)+'"'),'BrandFieldAccess raw ID');
        contains(html,display('enum/BrandFieldAccess/'+v.name+'/label',v.label),'BrandFieldAccess '+v.name);
      }
    }
  }
  assert.ok(sectionsChecked&&eventTips&&variantTips);
  if(edition==='enterprise')assert.ok(brandRows);
  assert.equal(JSON.stringify(data),snapshot);
  astra033Result.push({edition,sectionsChecked,eventTips,variantTips,brandRows});
}

const report={status:'CURRENT_NAVIGATION_CANDIDATE',result,searchResult,bookingResult,formResult,saveErrorResult,astra033Result,scope:'Actual layout, search store, targeted booking/embedded SSR and form validation engine, exact Save error callback with isolated controls; not mounted Save hook, live ACL, browser or server acceptance'};
fs.writeFileSync(new URL('.artifacts/webuiRu-current-migration/navigation-summary.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
