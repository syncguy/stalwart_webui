// Exact 1.4.0 EE/OSS adaptation against the reviewed 1.3.2 pair. Offline only.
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
const digest=(data,enc='hex')=>createHash('sha256').update(data).digest(enc);
const oldManifest=JSON.parse(read('scripts/data/webuiRu-1.3.2-schema-manifest.json'));
const manifestText=read('scripts/data/webuiRu-1.4.0-schema-manifest.json');
const manifest=JSON.parse(manifestText);
assert.equal(digest(manifestText),'947af595d69a4db3ebf4902231afe126db50e631aa0987ff19a103f88c49caa3','Exact reviewed 1.4.0 manifest');
assert.equal(manifest.format,1);
assert.equal(manifest.source,'syncguy/stalwart@win2008r2:d831ce9e1f1357786f35139679bb006476c3ea60');
assert.equal(oldManifest.source,'syncguy/stalwart@win2008r2:d71a6bbd7dbea4a8ab19a5946b61cf6f19ef3c1b');
assert.equal(manifest.previousPair.source,oldManifest.source);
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
  assert.equal(digest(raw),meta.sha256Gzip,meta.fixture);
  return {...meta,data:JSON.parse(gunzipSync(raw).toString('utf8'))};
}
const old=oldManifest.schemas.map(pin);
const next=manifest.schemas.map(pin);
const oldHashes={ee:old[0].schemaHash,oss:old[1].schemaHash};
const newHashes={ee:next[0].schemaHash,oss:next[1].schemaHash};
const deltaText=read(manifest.catalogueDelta);
assert.equal(digest(deltaText),'b7ace631ae9c50d8ea7d7d4973ce3d9b065585eae4e04a25cbec2d4e726eeebd','Exact reviewed editorial delta');
const delta=JSON.parse(deltaText);
assert.equal(delta.format,1);
assert.equal(delta.source,manifest.source);
assert.equal(delta.previousSource,oldManifest.source);
const changes=new Map(delta.records.map(x=>[x.slot,x]));
assert.equal(delta.records.length,80);
assert.equal(changes.size,80,'Unique translated slots');
assert.equal(delta.records.filter(x=>x.previous===null).length,72);
assert.equal(delta.records.filter(x=>x.previous!==null).length,8);
const catalogText=read('src/i18n/schema/webuiRu-current.json');
const catalog=JSON.parse(catalogText);
assert.equal(digest(catalogText),'e65c6b53ceec5de59cd271e7dc75a1dc06e63a485d1781e4fbffc226d5093929','Exact reviewed current catalogue');
assert.deepEqual(catalog.hashes,newHashes);
const historical=structuredClone(catalog);
for(const x of delta.records){
  assert.deepEqual(catalog.both[x.slot],x.current,x.slot);
  assert.ok(!Object.hasOwn(catalog.ee,x.slot)&&!Object.hasOwn(catalog.oss,x.slot),'Common slot '+x.slot);
  if(x.previous===null)delete historical.both[x.slot];else historical.both[x.slot]=x.previous;
}
historical.hashes=oldHashes;
const historicalCatalogue=JSON.stringify(historical)+'\n';
assert.equal(digest(historicalCatalogue),'831e03919413833d0e3b43fcd6f01018f822a2af6e412b69e20498b85ee2c143',
  'Reversing the approved 80 rows and hash pair must recover the reviewed 1.3.2 catalogue byte-for-byte');
const resolver=createFlatResolver(catalog);
assert.throws(()=>createFlatResolver(historical),'Old catalogue identity must fail closed');
for(const h of Object.values(oldHashes))assert.equal(resolver.schemaEdition(h),null);
for(const [edition,h] of Object.entries(newHashes))assert.equal(resolver.schemaEdition(h),edition);
const census=p=>{
  const bySlot=new Map();
  for(const row of collectPairs([p]).values()){
    assert.ok(!bySlot.has(row.slot),'Conflicting slot '+row.slot);
    bySlot.set(row.slot,row);
  }
  return bySlot;
};
const editions=['ee','oss'];
const sizes=[];
let positive=0,negative=0,translated=0,grammar=0,bindings=0;
const unknownHashes=['unknown-schema',...Object.values(oldHashes),
  'oLqEFcJg7RaPAj9d1ZE1xTSXbBw2j9hxPXMmvoLUPyw','EcVM8mQ6kU75IP847jlrU1pKJ9pjMOocOTjbemNR9J4'];
for(let i=0;i<2;i++){
  const prior=census(old[i]),current=census(next[i]);
  const edition=editions[i], hash=newHashes[edition],other=newHashes[editions[1-i]];
  const added=[...current.keys()].filter(k=>!prior.has(k)).sort();
  const removed=[...prior.keys()].filter(k=>!current.has(k)).sort();
  const updated=[...current.keys()].filter(k=>prior.has(k)&&prior.get(k).original!==current.get(k).original).sort();
  assert.deepEqual(added,delta.records.filter(x=>x.previous===null).map(x=>x.slot).sort(),edition+' added slots');
  assert.deepEqual(updated,delta.records.filter(x=>x.previous!==null).map(x=>x.slot).sort(),edition+' updated slots');
  assert.deepEqual(removed,[],edition+' removed slots');
  assert.equal(prior.size,i===0?14930:13079);
  assert.equal(current.size,i===0?15002:13151);
  for(const [slot,item] of current){
    const change=changes.get(slot);
    if(change){
      assert.equal(item.original,change.current[0],slot);
      assert.deepEqual(item.locations.map(x=>x.sourcePointer).sort(),change.pointers[edition].slice().sort(),slot);
      if(change.previous!==null)assert.equal(prior.get(slot).original,change.previous[0],slot);
    }else{
      assert.equal(item.original,prior.get(slot).original,slot);
      assert.equal(item.category,prior.get(slot).category,slot);
    }
  }
  // Every previously reviewed layout must survive exactly, allowing only the new
  // CalendarLink leaf. Historical navigation tests use these same raw layouts.
  const layouts=structuredClone(next[i].data.layouts);
  let removedLinkCount=0;
  for(const layout of layouts)for(const item of layout.items)if(item.container){
    const strip=items=>items.filter(x=>{
      if(x.type==='link'&&x.viewName==='x:CalendarLink'){
        assert.equal(layout.name,'Account');
        assert.equal(x.name,'Calendar Links');
        removedLinkCount++;
        return false;
      }
      if(x.type==='container')x.items=strip(x.items);
      return true;
    });
    item.container.items=strip(item.container.items);
  }
  assert.equal(removedLinkCount,1);
  assert.deepEqual(layouts,old[i].data.layouts,edition+' unchanged previous navigation');
  const all={...catalog.both,...catalog[edition]};
  const localKeys=Object.keys(all).filter(k=>!current.has(k));
  assert.equal(localKeys.length,37,edition+' local-only bindings');
  for(const key of localKeys)assert.ok(key.startsWith('webuiRu.'),key);
  for(const [slot,item] of current)assert.equal(all[slot]?.[0],item.original,slot);
  let localGrammar=0;
  for(const [slot,row] of Object.entries(all)){
    assert.ok(row.length===2||row.length===3,slot);
    assert.ok(row[1].trim(),slot);
    if(row[1]!==row[0])translated++;
    if(row.length===3){assert.ok(row[2].trim(),slot);localGrammar++;}
    for(const lang of ['ru','ru-RU']){
      assert.equal(resolver.schemaText(hash,lang,slot,row[0]),row[1],slot);
      assert.equal(resolver.schemaActionName(hash,lang,slot,row[0]),row[2]??null,slot);
      positive+=2;
    }
    assert.equal(resolver.schemaText(hash,'en',slot,row[0]),row[0],slot);
    assert.equal(resolver.schemaText(null,'ru',slot,row[0]),row[0],slot);
    assert.equal(resolver.schemaText(hash,'ru',slot,row[0]+' changed'),row[0]+' changed',slot);
    assert.equal(resolver.schemaActionName(hash,'ru',slot,row[0]+' changed'),null,slot);
    negative+=4;
    for(const h of unknownHashes){
      assert.equal(resolver.schemaText(h,'ru',slot,row[0]),row[0],slot);
      assert.equal(resolver.schemaActionName(h,'ru',slot,row[0]),null,slot);
      negative+=2;
    }
    if(!Object.hasOwn(catalog.both,slot)){
      const otherRow=catalog[editions[1-i]][slot];
      assert.equal(resolver.schemaText(other,'ru',slot,row[0]),otherRow?.[0]===row[0]?otherRow[1]:row[0],slot);
      assert.equal(resolver.schemaActionName(other,'ru',slot,row[0]),otherRow?.[0]===row[0]?otherRow[2]??null:null,slot);
      negative+=2;
    }
  }
  assert.equal(localGrammar,i===0?95:83);
  grammar+=localGrammar;
  bindings+=Object.keys(all).length;
  assert.equal(resolver.schemaActionName(hash,'ru','list/x:CalendarLink/singular','calendar link'),'ссылку на календарь');
  sizes.push({edition:next[i].edition,slots:current.size,local:localKeys.length,grammar:localGrammar});
}
assert.equal(bindings,28227);assert.equal(grammar,178);
// Preserve #043 source guards; actual browser Save/JMAP request and read-back
// (including the ordering negative control) remains a separate mounted test.
const clientEn=JSON.parse(read('src/i18n/en.json'));
const clientRu=JSON.parse(read('src/i18n/ru.json'));
assert.equal(clientEn.brand.previewSignIn,'Sign in','English sign-in preview title');
assert.equal(clientRu.brand.previewSignIn,'Вход','Russian sign-in preview title');
assert.ok(!clientEn.brand.previewSignIn.includes('{{')&&!clientRu.brand.previewSignIn.includes('{{'),
  'sign-in preview title must not contain interpolation markers');
const dynamicForm=read('src/components/forms/DynamicForm.tsx');
assert.ok(dynamicForm.includes('flushSync(() => active.blur())'),'Save must flush the focused field before writing');
assert.ok(dynamicForm.includes('onClick={save}'),'Save button must invoke the field-flushing handler');
assert.ok(dynamicForm.includes('void saveRef.current()'),'Save handler must invoke the current form model save');
const result={status:'STALWART_1_4_0_WEBUI_RU_2_3_1_SOURCE_CHECK',source:manifest.source,
  oldHashes,newHashes,delta:{added:72,updated:8,removed:0},sizes,bindings,grammar,positive,negative,translated,
  catalogueHistoricalSha256:digest(historicalCatalogue),catalogueNewSha256:digest(catalogText),
  limitations:'Offline pinned semantic census and catalogue checks; mounted Save, real browser, real JMAP, Windows and deployment acceptance are separate'};
const target=path.join(root,'.artifacts/webuiRu-current-migration');
fs.mkdirSync(target,{recursive:true});
fs.writeFileSync(path.join(target,'current-pair-140-summary.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
