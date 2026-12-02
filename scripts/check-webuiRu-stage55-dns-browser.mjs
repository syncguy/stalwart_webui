// Isolated real Chromium regression. Uses existing driver, no product dependency.
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';
import { loadWebuiRuStage53Pins } from './lib/webuiRu-stage53-pins.mjs';

const root = path.resolve(import.meta.dirname, '..');
const driver = process.env.WEBUI_RU_PLAYWRIGHT;
const executablePath = process.env.WEBUI_RU_CHROMIUM;
assert(driver && executablePath, 'Set WEBUI_RU_PLAYWRIGHT and WEBUI_RU_CHROMIUM');
const module = await import(pathToFileURL(path.resolve(driver)).href);
const chromium = module.chromium ?? module.default.chromium;
const fixture = await mkdtemp(path.join(root,'.webuiRu-dns-browser-'));
let browser, server;
try {
  const pins = loadWebuiRuStage53Pins();
  await writeFile(path.join(fixture,'pins.json'),JSON.stringify(pins.map(p=>({hash:p.schemaHash,variants:p.data.schemas['x:DnsServer'].variants}))));
  await writeFile(path.join(fixture,'index.html'),'<!doctype html><html><head><meta charset="UTF-8"></head><body><div id="root"></div><script type="module" src="./fixture.tsx"></script></body></html>');
  await writeFile(path.join(fixture,'fixture.tsx'),`
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import i18n from '@/i18n';
import '@/index.css';
import { VariantSelect } from '@/components/forms/VariantSelect';
import { FormContext } from '@/components/forms/formContext';
import { useSchemaStore } from '@/stores/schemaStore';
import pins from './pins.json';
const pin = pins[Number(new URLSearchParams(location.search).get('edition'))];
useSchemaStore.setState({schemaHash:pin.hash});
await i18n.changeLanguage('ru');
function Fixture() {
  const [value,setValue]=useState('Tsig');
  const [locked,setLocked]=useState(false);
  return <FormContext.Provider value={{schema:{} as any,mode:'create',readOnly:false,hideEnterprise:false,isCommunity:false,idPrefix:'fixture',recordLabel:'',baseline:{},tenantId:null}}>
  <main style={{padding:48,maxWidth:720}}>
    <VariantSelect label="Провайдер" variantScope="x:DnsServer" variants={pin.variants} value={value} onChange={setValue} readOnly={locked}/>
    <output id="raw">{value}</output>
    <button id="language" onClick={()=>void i18n.changeLanguage(i18n.language==='ru'?'en':'ru')}>Language</button>
    <button id="lock" onClick={()=>setLocked(true)}>Lock</button>
  </main></FormContext.Provider>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
`);
  server=await createServer({root,mode:'webuiRu-browser-fixture',define:{'import.meta.env.VITE_API_BASE_URL':JSON.stringify('')},server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,ws:false}});
  await server.listen();
  const url='http://127.0.0.1:'+server.httpServer.address().port;
  browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
  for(const [i,pin] of pins.entries()){
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>route.request().url().startsWith(url+'/')?route.continue():route.abort());
    await page.goto(url+'/'+path.basename(fixture)+'/index.html?edition='+i);
    const trigger=page.locator('button[role=combobox]');
    await trigger.waitFor();
    assert.equal((await trigger.innerText()).trim(),'RFC2136 (TSIG)');
    await trigger.click();
    const input=page.locator('[cmdk-input]');
    await input.waitFor();
    assert.equal(await page.getByRole('option').count(),pin.data.schemas['x:DnsServer'].variants.length);
    await input.fill('cloudFLARE');
    await page.getByRole('option',{name:'Cloudflare',exact:true}).waitFor();
    assert.equal(await page.getByRole('option').count(),1);
    await input.press('ArrowDown');
    await input.press('Enter');
    await input.waitFor({state:'hidden'});
    assert.equal(await page.locator('#raw').innerText(),'Cloudflare');
    assert.equal((await trigger.innerText()).trim(),'Cloudflare');
    await trigger.click();
    await input.fill('no-such-provider-123');
    assert.equal(await page.getByRole('option').count(),0);
    await input.fill('rfc2136');
    await page.getByRole('option',{name:'RFC2136 (TSIG)',exact:true}).click();
    assert.equal(await page.locator('#raw').innerText(),'Tsig');
    await page.locator('#language').click();
    assert.equal((await trigger.innerText()).trim(),'RFC2136 (TSIG)');
    await page.locator('#lock').click();
    assert.equal(await trigger.isDisabled(),true);
    assert.deepEqual(errors,[]);
    console.log('PASS Chromium '+pin.edition+': '+pin.data.schemas['x:DnsServer'].variants.length+' providers, live filter, keyboard and mouse selection, raw IDs, language, read-only.');
    await page.close();
  }
} finally {
  await browser?.close();
  await server?.close();
  await rm(fixture,{recursive:true,force:true});
}
