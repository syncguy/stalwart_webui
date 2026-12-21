// Exact Stalwart 1.3.2 current-pair validation against the immutable 1.3.1 pair.
// No network, server changes, package build or mutation of the production schema.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { collectPairs } from './lib/webuiRu-current-collect.mjs';
import { createFlatResolver } from '../src/i18n/webuiRuFlatResolver.ts';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const digest=(v,enc='hex')=>createHash('sha256').update(v).digest(enc);
const oldManifest=JSON.parse(read('scripts/data/webuiRu-1.3.1-schema-manifest.json'));
const manifest=JSON.parse(read('scripts/data/webuiRu-1.3.2-schema-manifest.json'));
assert.equal(manifest.format,1);
assert.equal(manifest.source,'syncguy/stalwart@win2008r2:d71a6bbd7dbea4a8ab19a5946b61cf6f19ef3c1b');
assert.equal(oldManifest.source,'syncguy/stalwart@win2008r2:74d6ae8beaea245d2c4b431fd35b61fd35963903');
assert.equal(manifest.webuiUpstream,'82f2907ffdc7f05d88d7fd7ae1d9418f7ab694a4');
assert.deepEqual(manifest.schemas.map(x=>x.edition),['enterprise','oss']);
assert.deepEqual(oldManifest.schemas.map(x=>x.edition),['enterprise','oss']);

function pin(meta){
  const str=read(meta.fixture).trim();
  const raw=Buffer.from(str,'base64');
  assert.equal(raw.toString('base64'),str,meta.fixture);
  assert.equal(raw.length,meta.size,meta.fixture);
  const git=Buffer.concat([Buffer.from('blob '+raw.length+String.fromCharCode(0)),raw]);
  assert.equal(createHash('sha1').update(git).digest('hex'),meta.blobSha,meta.fixture);
  assert.equal(digest(raw,'base64url'),meta.schemaHash,meta.fixture);
  if(meta.sha256Gzip) assert.equal(digest(raw),meta.sha256Gzip,meta.fixture);
  const data=JSON.parse(gunzipSync(raw).toString('utf8'));
  return {...meta,data};
}
const old=oldManifest.schemas.map(pin);
const next=manifest.schemas.map(pin);
const expectedChange=manifest.expectedDelta;
const targetSlot="field/x:Email/maxHeaderSize/description";
const oldRow=["Maximum size in bytes of the header section of a message","Максимальный размер секции заголовков сообщения в байтах"];
const newRow=["Maximum size in bytes of the header section of a message. Values above 1 MiB count as 1 MiB","Максимальный размер секции заголовков сообщения в байтах. Значения больше 1 МиБ считаются равными 1 МиБ"];
assert.deepEqual(expectedChange,[
  {path:'/fields/x:Email/properties/maxHeaderSize/description',from:oldRow[0],to:newRow[0]},
  {path:'/fields/x:Exchange/defaults/maxRequestSize',from:52428800,to:67108864},
]);

function diff(a,b,ptr='',changes=[]){
  if(Object.is(a,b))return changes;
  if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b)){
    changes.push({path:ptr,from:a,to:b});return changes;
  }
  const keys=new Set([...Object.keys(a),...Object.keys(b)]);
  for(const k of [...keys].sort()){
    const child=ptr+'/'+k.replaceAll('~','~0').replaceAll('/','~1');
    if(!Object.hasOwn(a,k)||!Object.hasOwn(b,k))changes.push({path:child,from:a[k],to:b[k]});
    else diff(a[k],b[k],child,changes);
  }
  return changes;
}
for(let i=0;i<2;i++){
  assert.deepEqual(diff(old[i].data,next[i].data),expectedChange,next[i].edition+' exact server deltas');
}
const catalogText=read('src/i18n/schema/webuiRu-current.json');
const catalog=JSON.parse(catalogText);
const oldHashes={ee:old[0].schemaHash,oss:old[1].schemaHash};
const newHashes={ee:next[0].schemaHash,oss:next[1].schemaHash};
assert.deepEqual(catalog.hashes,newHashes);
const historicalCatalog=catalogText
  .replace(newHashes.ee,oldHashes.ee)
  .replace(newHashes.oss,oldHashes.oss)
  .replace(JSON.stringify(targetSlot)+':'+JSON.stringify(newRow),JSON.stringify(targetSlot)+':'+JSON.stringify(oldRow));
assert.deepEqual(catalog.both[targetSlot],newRow);
assert.equal(digest(historicalCatalog),'af846be96fc22db210ba488863a3a61283526083ff19d57cd5cc10ae0be4b362',
  'Previously reviewed RU catalogue content must remain byte-identical except for the two hashes and the approved description');
const resolver=createFlatResolver(catalog);
const unknownHash='unknown-schema';
for(const h of Object.values(oldHashes)) assert.equal(resolver.schemaEdition(h),null,'Historical 1.3.1 hash must not be trusted');
for(const h of Object.values(newHashes)) assert.ok(resolver.schemaEdition(h));

const census=p=>{
  const bySlot=new Map();
  for(const item of collectPairs([p]).values()){
    assert.ok(!bySlot.has(item.slot),'Conflicting slot '+item.slot);
    bySlot.set(item.slot,item);
  }
  return bySlot;
};
let positive=0,negative=0,translated=0;
const editions=['ee','oss'];
const sizes=[];
for(let i=0;i<2;i++){
  const oldRows=census(old[i]),newRows=census(next[i]);
  assert.deepEqual([...oldRows.keys()].sort(),[...newRows.keys()].sort(),next[i].edition+' slot census');
  const hash=next[i].schemaHash,edition=editions[i],other=newHashes[editions[1-i]];
  for(const [slot,item] of newRows){
    const prior=oldRows.get(slot);
    assert.equal(item.original,slot===targetSlot ? newRow[0] : prior.original,slot);
    if(slot===targetSlot) assert.equal(prior.original,oldRow[0],slot);
    assert.equal(item.category,prior.category,slot);
    assert.deepEqual(item.locations.map(l=>l.sourcePointer).sort(),prior.locations.map(l=>l.sourcePointer).sort(),slot);
    const row=Object.hasOwn(catalog.both,slot)?catalog.both[slot]:catalog[edition][slot];
    assert.ok(row,'Missing current text slot '+edition+' '+slot);
    assert.equal(row[0],item.original,slot);
    if(row[1]!==row[0])translated++;
    for(const lang of ['ru','ru-RU']){
      assert.equal(resolver.schemaText(hash,lang,slot,item.original),row[1],slot);
      assert.equal(resolver.schemaActionName(hash,lang,slot,item.original),row[2]??null,slot);
      positive+=2;
    }
    assert.equal(resolver.schemaText(hash,'en',slot,item.original),item.original,slot);
    assert.equal(resolver.schemaText(null,'ru',slot,item.original),item.original,slot);
    assert.equal(resolver.schemaText(hash,'ru',slot,item.original+' changed'),item.original+' changed',slot);
    assert.equal(resolver.schemaActionName(hash,'ru',slot,item.original+' changed'),null,slot);
    for(const h of [unknownHash,...Object.values(oldHashes)]) {
      assert.equal(resolver.schemaText(h,'ru',slot,item.original),item.original,slot);
      assert.equal(resolver.schemaActionName(h,'ru',slot,item.original),null,slot);
    }
    negative+=10;
  }
  sizes.push({edition:next[i].edition,slots:newRows.size});
  assert.notEqual(other,hash);
}
// Regression guards retained from the 1.3.1 acceptance (#40 / Astra #036).
// These reject the two confirmed silent failures found by Astra #041 in 1.3.2.
// They are SOURCE guards: browser/JMAP request and readback remain separate.
const clientEn=JSON.parse(read('src/i18n/en.json'));
const clientRu=JSON.parse(read('src/i18n/ru.json'));
assert.equal(clientEn.brand.previewSignIn,'Sign in','English sign-in preview title');
assert.equal(clientRu.brand.previewSignIn,'Вход','Russian sign-in preview title');
assert.ok(!clientEn.brand.previewSignIn.includes('{{')&&!clientRu.brand.previewSignIn.includes('{{'),
  'sign-in preview title must not contain interpolation markers');
const dynamicForm=read('src/components/forms/DynamicForm.tsx');
assert.ok(dynamicForm.includes('flushSync(() => active.blur())'),
  'Save must flush the focused field before writing');
assert.ok(dynamicForm.includes('onClick={save}'),
  'Save button must invoke the field-flushing handler');
assert.ok(dynamicForm.includes('void saveRef.current()'),
  'Save handler must invoke the current form model save');
const result={status:'STALWART_1_3_2_WEBUI_RU_2_3_1_SOURCE_CHECK',source:manifest.source,
  oldHashes,newHashes,expectedChange,sizes,positive,negative,translated,
  catalogueHistoricalSha256:digest(historicalCatalog),catalogueNewSha256:digest(catalogText),
  limitations:'Offline exact schema semantic-delta and preserved catalogue checks; no actual mounted Save, browser, JMAP, Windows or deployment acceptance'};
const target=path.join(root,'.artifacts/webuiRu-current-migration');
fs.mkdirSync(target,{recursive:true});
fs.writeFileSync(path.join(target,'current-pair-132-summary.json'),JSON.stringify(result,null,2)+String.fromCharCode(10));
console.log(JSON.stringify(result,null,2));
