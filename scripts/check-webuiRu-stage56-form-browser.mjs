// Isolated Chromium: production DynamicForm, FormSections, FieldRow, buffered
// string widget, CSS and locale. Only the server model and ACL are synthetic.
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
import {loadWebuiRuStage56Pins} from './lib/webuiRu-stage56-pins.mjs';
import {loadStage50Runtime,loadStage50Reference} from './lib/webuiRu-stage50-effective.mjs';

const root=path.resolve(import.meta.dirname,'..');
const driver=process.env.WEBUI_RU_PLAYWRIGHT, executablePath=process.env.WEBUI_RU_CHROMIUM;
assert(driver&&executablePath,'Set WEBUI_RU_PLAYWRIGHT and WEBUI_RU_CHROMIUM');
const {chromium}=await import(pathToFileURL(path.resolve(driver)).href);
const fixture=await mkdtemp(path.join(root,'.webuiRu-form-browser-'));
let server,browser;
try{
 const pins=loadWebuiRuStage56Pins();
 const schemaText=loadStage50Runtime(root,loadStage50Reference(root)).schemaText;
 await writeFile(path.join(fixture,'pins.json'),JSON.stringify(pins.map(p=>({hash:p.schemaHash,data:p.data}))));
 await writeFile(path.join(fixture,'index.html'),'<!doctype html><html><head><meta charset="UTF-8"></head><body><div id="root"></div><script type="module" src="./fixture.tsx"></script></body></html>');
 await writeFile(path.join(fixture,'model.tsx'),`
import {useState} from 'react';
import {resolveObject,resolveSchema,resolveList} from '@/lib/schemaResolver';
import pins from './pins.json';
export const params=new URLSearchParams(location.search);
export const pin=pins[Number(params.get('edition'))];
export const view='x:MtaConnectionStrategy';
const schema=pin.data;
const form=schema.forms[view];
const object=resolveObject(schema,view);
const resolved={object,resolvedSchema:resolveSchema(schema,view),list:resolveList(schema,view,view)};
const original={name:'fixture',description:'initial'};
const sections=form.sections.map((s,i)=>({key:'section-'+i,title:s.title,fields:s.fields.filter(f=>f.name==='description').map(formField=>({formField,field:schema.fields[view].properties[formField.name]}))}));
export function useCanAccess(){return params.get('readonly')!=='1';}
export function useDynamicForm(){
 const [data,setData]=useState(original);
 const [saving,setSaving]=useState(false);
 const isDirty=data.description!==original.description;
 const setField=(k,v)=>{(window as any).committed=v;setData(old=>({...old,[k]:v}));};
 return {schema,resolved,mode:'edit',isSingleton:false,state:{data,original,fieldErrors:{},variant:''},isDirty,saving,loading:false,parentForm:null,variantForm:form,sections,recordLabel:'fixture',setField,guard:{blocker:{state:'unblocked'}},save:()=>{(window as any).saved=data.description;setSaving(true);},remove:()=>{throw Error('forbidden');}};
}
`);
 await writeFile(path.join(fixture,'fixture.tsx'),`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import i18n from '@/i18n';
import '@/index.css';
import {DynamicForm} from '@/components/forms/DynamicForm';
import {useSchemaStore} from '@/stores/schemaStore';
import {pin,view,params} from './model';
useSchemaStore.setState({schemaHash:pin.hash,schema:pin.data});
await i18n.changeLanguage(params.get('language')||'ru');
createRoot(document.getElementById('root')!).render(<MemoryRouter><QueryClientProvider client={new QueryClient()}><DynamicForm viewName={view} objectId="local-fixture"/></QueryClientProvider></MemoryRouter>);
`);
 const modelPath='/'+path.basename(fixture)+'/model.tsx';
 server=await createServer({root,mode:'webuiRu-browser-fixture',define:{'import.meta.env.VITE_API_BASE_URL':JSON.stringify('')},
   plugins:[{name:'webuiRu-local-form-model',enforce:'pre',transform(src,id){
     if(id.endsWith('/src/components/forms/DynamicForm.tsx'))return src.replace("from '@/components/forms/useDynamicForm'","from '"+modelPath+"'").replace("from '@/hooks/usePermissions'","from '"+modelPath+"'");
   }}],server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,ws:false}});
 await server.listen();
 const url='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 console.log('Chromium '+browser.version());
 let cases=0;
 for(const [i,pin] of pins.entries())for(const language of ['ru','en']){
   const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
   await context.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
   await context.routeWebSocket('**/*',ws=>ws.close());
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const target=url+'/'+path.basename(fixture)+'/index.html?edition='+i+'&language='+language;
   await page.goto(target);
   const input=page.locator('input').first();
   await input.waitFor();
   const save=page.getByRole('button',{name:language==='ru'?'Сохранить':'Save',exact:true});
   const cancel=page.getByRole('button',{name:language==='ru'?'Отмена':'Cancel',exact:true});
   const del=page.getByRole('button',{name:language==='ru'?'Удалить':'Delete',exact:true});
   assert.equal(await save.isDisabled(),true);
   const bar=[save,cancel,del];
   const before=await Promise.all(bar.map(b=>b.boundingBox()));
   const sections=pin.data.forms['x:MtaConnectionStrategy'].sections;
   const expected=sections.map((s,j)=>schemaText(pin.schemaHash,language,'form/x:MtaConnectionStrategy/section/section-'+j,s.title));
   assert.deepEqual(await page.locator('nav button').allTextContents(),expected);
   await input.fill('changed');
   assert.equal(await input.evaluate(e=>e===document.activeElement),true);
   assert.equal(await page.evaluate(()=>window.committed??null),null);
   assert.equal(await save.isEnabled(),true,'save must enable before blur');
   const after=await Promise.all(bar.map(b=>b.boundingBox()));
   for(let j=0;j<bar.length;j++)assert.equal(Math.abs(before[j].x-after[j].x)<1,true,'button moved');
   await save.click();
   assert.equal(await page.evaluate(()=>window.saved),'changed');
   assert.deepEqual(errors,[]);
   await page.goto(target+'&readonly=1');
   await page.locator('h1').waitFor();
   assert.equal(await page.locator('input:enabled').count(),0);
   assert.equal(await save.count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS '+pin.edition+' '+language+': section labels, focused buffered input, stable buttons, committed Save, read-only');
   cases++;
   await context.close();
 }
 assert.equal(cases,4);
}finally{await browser?.close();await server?.close();await rm(fixture,{recursive:true,force:true});}
