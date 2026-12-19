// Exact Stalwart 1.3.1 current-pair validation; old 1.3.0 remains a historical oracle.
// No network, server changes, package build or mutation of the production schema.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { collectPairs } from './lib/webuiRu-current-collect.mjs';
import { sourceModule } from './lib/locale-source.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const digest=(v,enc='hex')=>createHash('sha256').update(v).digest(enc);
const oldManifest=JSON.parse(read('scripts/data/webuiRu-current-schema-manifest.json'));
const manifest=JSON.parse(read('scripts/data/webuiRu-1.3.1-schema-manifest.json'));
assert.equal(manifest.format,1);
assert.equal(manifest.source,'syncguy/stalwart@win2008r2:74d6ae8beaea245d2c4b431fd35b61fd35963903');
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
assert.deepEqual(expectedChange,{path:'/fields/x:Calendar/defaults/maxAttendees',from:20,to:100});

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
  assert.deepEqual(diff(old[i].data,next[i].data),[expectedChange],next[i].edition+' sole server delta');
}
const catalogText=read('src/i18n/schema/webuiRu-current.json');
const catalog=JSON.parse(catalogText);
const oldHashes={ee:old[0].schemaHash,oss:old[1].schemaHash};
const newHashes={ee:next[0].schemaHash,oss:next[1].schemaHash};
assert.deepEqual(catalog.hashes,newHashes);
const historicalCatalog=catalogText
  .replace(newHashes.ee,oldHashes.ee)
  .replace(newHashes.oss,oldHashes.oss);
assert.equal(digest(historicalCatalog),'9512ce6a73c2606ca4f5a091305ed301ebc244b51b34c24f28d87bdd806a89c0',
  'Previously reviewed RU catalogue content must remain byte-identical except for 1.3.1 hashes');
const flat=sourceModule(read('src/i18n/webuiRuFlatResolver.ts'),'webuiRuFlatResolver.ts');
const resolver=flat.createFlatResolver(catalog);
for(const h of Object.values(oldHashes)) assert.equal(resolver.schemaEdition(h),null,'Historical 1.3.0 hash must not be trusted');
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
    assert.equal(item.original,prior.original,slot);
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
    negative+=4;
  }
  sizes.push({edition:next[i].edition,slots:newRows.size});
  assert.notEqual(other,hash);
}
const en=JSON.parse(read('src/i18n/en.json')),ru=JSON.parse(read('src/i18n/ru.json'));
assert.equal(en.brand.previewSignIn,'Sign in');
assert.equal(ru.brand.previewSignIn,'Вход');
assert.ok(!en.brand.previewSignIn.includes('{{')&&!ru.brand.previewSignIn.includes('{{'));
const form=read('src/components/forms/DynamicForm.tsx');
assert.ok(form.includes('flushSync(() => active.blur())'),'Active field blur must flush before Save');
assert.ok(form.includes('onClick={save}'),'Save button must use the active-field handler');
const result={status:'STALWART_1_3_1_WEBUI_RU_2_3_1_SOURCE_CHECK',source:manifest.source,
  oldHashes,newHashes,expectedChange,sizes,positive,negative,translated,
  catalogueHistoricalSha256:digest(historicalCatalog),catalogueNewSha256:digest(catalogText),
  limitations:'Offline exact schema semantic-delta and preserved catalogue checks; no actual mounted Save, browser, JMAP, Windows or deployment acceptance'};
const target=path.join(root,'.artifacts/webuiRu-current-migration');
fs.mkdirSync(target,{recursive:true});
fs.writeFileSync(path.join(target,'current-pair-131-summary.json'),JSON.stringify(result,null,2)+String.fromCharCode(10));
console.log(JSON.stringify(result,null,2));
