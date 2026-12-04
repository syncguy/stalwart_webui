// Isolated real Chromium regression for Astra 027-01. The actual model,
// reducer, form, buffered controls, router guard and dialog are exercised.
// Only JMAP query/mutation and ACL are fixture boundaries.
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createServer} from 'vite';
import {loadWebuiRuStage56Pins} from './lib/webuiRu-stage56-pins.mjs';

const root=path.resolve(import.meta.dirname,'..');
const driver=process.env.WEBUI_RU_PLAYWRIGHT, executablePath=process.env.WEBUI_RU_CHROMIUM;
assert(driver&&executablePath,'Set WEBUI_RU_PLAYWRIGHT and WEBUI_RU_CHROMIUM');
const {chromium}=await import(pathToFileURL(path.resolve(driver)).href);
const fixture=await mkdtemp(path.join(root,'.webuiRu-navigation-browser-'));
let server,browser;
try{
 const pins=loadWebuiRuStage56Pins();
 await writeFile(path.join(fixture,'pins.json'),JSON.stringify(pins.map(p=>({hash:p.schemaHash,data:p.data}))));
 await writeFile(path.join(fixture,'index.html'),'<!doctype html><html><head><meta charset="UTF-8"></head><body><div id="root"></div><script type="module" src="./fixture.tsx"></script></body></html>');
 await writeFile(path.join(fixture,'api.tsx'),`
import {useState} from 'react';
import pins from './pins.json';
export const params=new URLSearchParams(location.search);
export const pin=pins[Number(params.get('edition'))];
export const view=params.get('singleton')==='1'?'x:AccountSettings':'x:MtaConnectionStrategy';
export const initial={...pin.data.fields[view].defaults,id:'fixture',name:'fixture',description:'initial'};
let stored=initial;
const allow=()=>true;
export const useCanAccess=()=>params.get('readonly')!=='1';
export const usePermissionCheckers=()=>({hasPermission:allow,hasObjectPermission:allow,canGet:allow});
export const useHasObjectPermission=useCanAccess;
export const useIsCommunity=()=>false;
export const useJmapObject=()=>({data:stored,fetchStatus:'idle',isFetchedAfterMount:true,isSuccess:true,refetch:()=>{}});
export function useJmapSet(){
 const [isPending,setPending]=useState(false);
 return {isPending,mutateAsync:async({update})=>{
   setPending(true);
   try{
     const [id,patch]=Object.entries(update)[0];
     (window as any).saved=patch;
     if(params.get('fail')==='1')return {notUpdated:{[id]:{type:'invalidProperties',properties:['description']}}};
     return {updated:{[id]:null}};
   }finally{setPending(false);}
 }};
}
`);
 await writeFile(path.join(fixture,'fixture.tsx'),`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {createBrowserRouter,RouterProvider} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import i18n from '@/i18n';
import '@/index.css';
import {DynamicForm} from '@/components/forms/DynamicForm';
import {useSchemaStore} from '@/stores/schemaStore';
import {pin,view,params} from './api';
useSchemaStore.getState().setSchema(pin.data,pin.hash);
await i18n.changeLanguage(params.get('language')||'ru');
const base=location.pathname;
const hidden=Object.keys(pin.data.fields[view].properties).filter(k=>k!=='description');
const router=createBrowserRouter([
 {path:base,element:<div data-testid="landing">Landing</div>},
 {path:base+'/edit',element:<DynamicForm viewName={view} objectId="fixture" fieldOverrides={{hidden}}/>},
 {path:'*',element:<div data-testid="landing">Landing</div>},
]);
(window as any).router=router;
(window as any).edit=()=>router.navigate(base+'/edit'+location.search);
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={new QueryClient()}><RouterProvider router={router}/></QueryClientProvider>);
`);
 const apiPath='/'+path.basename(fixture)+'/api.tsx';
 server=await createServer({root,mode:'webuiRu-browser-fixture',define:{'import.meta.env.VITE_API_BASE_URL':JSON.stringify('')},
   plugins:[{name:'webuiRu-local-navigation-api',enforce:'pre',transform(src,id){
     if(id.endsWith('/src/components/forms/useDynamicForm.ts'))return src.replace("from '@/data/objects'","from '"+apiPath+"'").replace("from '@/data/mutations'","from '"+apiPath+"'");
     if(id.endsWith('/src/hooks/usePermissions.ts'))return 'export {useCanAccess,usePermissionCheckers,useHasObjectPermission,useIsCommunity} from "'+apiPath+'";';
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
   const title=page.getByRole('alertdialog');
   const stay=()=>title.getByRole('button',{name:language==='ru'?'Остаться':'Stay',exact:true});
   const leave=()=>title.getByRole('button',{name:language==='ru'?'Выйти':'Leave',exact:true});
   const save=page.getByRole('button',{name:language==='ru'?'Сохранить':'Save',exact:true});
   const landing=page.getByTestId('landing');
   const input=page.locator('input:enabled').first();
   const enterForm=async(extra='')=>{
     await page.goto(target+extra);
     await landing.waitFor();
     await page.evaluate(()=>window.edit());
     await input.waitFor();
     assert.equal(await input.inputValue(),'initial');
   };
   // Test actual beforeunload listener without a blocking native prompt.
   const unloadPrevented=()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
   const back=()=>page.evaluate(()=>history.back());
   const routeBack=()=>page.evaluate(()=>{void window.router.navigate(-1)});
   await enterForm();
   assert.equal(await unloadPrevented(),false);
   await input.fill('draft before blur');
   assert.equal(await input.evaluate(e=>e===document.activeElement),true);
   assert.equal(await save.isEnabled(),true);
   // Use real browser POP while the input is still focused. Old code loses it.
   if(process.argv.includes('--expect-old')){
     assert.equal(await unloadPrevented(),false,'old guard misses the focused draft');
     await back();
     await landing.waitFor({timeout:5000});
     assert.equal(await title.count(),0);
     await page.evaluate(()=>window.edit());
     await input.waitFor();
     assert.equal(await input.inputValue(),'initial','old draft is lost');
     console.log('EXPECTED OLD DEFECT '+pin.edition+' '+language+': unguarded POP loses focused text');
     cases++;
     await context.close();
     continue;
   }
   await back();
   await title.waitFor({timeout:5000});
   await stay().click();
   await title.waitFor({state:'hidden'});
   assert.equal(await input.inputValue(),'draft before blur');
   assert.equal(await unloadPrevented(),true);
   await routeBack();
   await title.waitFor();
   await leave().click();
   await landing.waitFor();
   assert.equal(await unloadPrevented(),false);
   cases++;

   await enterForm();
   await input.fill('draft before unload');
   // Verify the native unload handler before blur, separately from the
   // dialog opening (which itself may move focus and commit the buffer).
   assert.equal(await unloadPrevented(),true,'focused draft needs beforeunload protection');
   await input.press('Tab');
   await routeBack();
   await title.waitFor();
   await stay().click();
   await title.waitFor({state:'hidden'});
   assert.equal(await input.inputValue(),'draft before unload');
   await save.click();
   await landing.waitFor();
   assert.equal(await page.evaluate(()=>window.saved.description),'draft before unload');
   assert.equal(await unloadPrevented(),false);
   cases++;

   await enterForm('&singleton=1');
   await input.fill('singleton saved');
   await save.click();
   await save.waitFor();
   // Successful save of a singleton stays on the same form.
   await page.waitForFunction(()=>document.querySelector('button:disabled')&&window.saved?.description==='singleton saved');
   assert.equal(await save.isDisabled(),true);
   assert.equal(await unloadPrevented(),false);
   await routeBack();
   await landing.waitFor();
   assert.equal(await title.count(),0);
   cases++;

   await enterForm('&singleton=1&fail=1');
   await input.fill('failed save retained');
   await save.click();
   await page.waitForFunction(()=>window.saved?.description==='failed save retained');
   await routeBack();
   await title.waitFor();
   await stay().click();
   await title.waitFor({state:'hidden'});
   assert.equal(await input.inputValue(),'failed save retained');
   assert.equal(await unloadPrevented(),true);
   cases++;

   await enterForm();
   await input.fill('temporary draft');
   await input.fill('initial');
   await input.press('Tab');
   assert.equal(await save.isDisabled(),true);
   assert.equal(await unloadPrevented(),false);
   await back();
   await landing.waitFor();
   assert.equal(await title.count(),0);
   cases++;
   assert.deepEqual(errors,[]);
   console.log('PASS '+pin.edition+' '+language+': real history POP, beforeunload, cancel/leave, successful and failed save, revert');
   await context.close();
 }
 assert.equal(cases,process.argv.includes('--expect-old')?4:20);
 console.log('PASS '+cases+' browser cases');
}finally{await browser?.close();await server?.close();await rm(fixture,{recursive:true,force:true});}
