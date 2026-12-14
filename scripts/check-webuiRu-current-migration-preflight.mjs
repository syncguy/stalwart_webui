// One-time migration preflight. Run from the unchanged historical source plus
// the current schema fixtures. No network, source writes, or application build.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readJson, sourceModule } from './lib/locale-source.mjs';
import { collectPairs } from './lib/webuiRu-current-collect.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const bytes=p=>fs.readFileSync(path.join(root,p));
const read=p=>bytes(p).toString('utf8');
const json=p=>readJson(read(p),p);
const sha=(b,alg='sha256',encoding='hex')=>createHash(alg).update(b).digest(encoding);
const blob=b=>sha(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1');
const expected=json('scripts/data/webuiRu-current-preflight.json');
for(const [p,h] of Object.entries(expected.sourceBlobs)) assert.equal(blob(bytes(p)),h,'Baseline source drift: '+p);
function pin(p){
  const raw=read(p.fixture).trim(),gz=Buffer.from(raw,'base64');
  assert.equal(gz.toString('base64'),raw,p.fixture);
  assert.equal(gz.length,p.size);
  assert.equal(blob(gz),p.blobSha);
  assert.equal(sha(gz),p.sha256Gzip);
  assert.equal(sha(gz,'sha256','base64url'),p.schemaHash);
  const decoded=gunzipSync(gz);
  assert.equal(decoded.length,p.jsonSize);
  return {...p,data:readJson(decoded.toString('utf8'),p.file)};
}
const gatewayManifest=json('scripts/data/webuiRu-gateway-schema-manifest.json');
const currentManifest=json('scripts/data/webuiRu-current-schema-manifest.json');
assert.equal(expected.oldSource,'985bff539bd3cafeccb9946eb3727a767edc4de0');
assert.equal(expected.serverSource,'283bbb2ac71ec9c94fc9d784f85f12bb97ba8a3f');
assert.equal(expected.webuiUpstream,'94e17f1d713829b85e85d8a0660c9a4fb653db3d');
assert.equal(expected.collectorSourceBlob,blob(bytes('scripts/check-webuiRu-stage49-pins.mjs')));
assert.equal(gatewayManifest.source,expected.gatewaySource);
assert.equal(currentManifest.format,1);
assert.equal(currentManifest.source,'syncguy/stalwart@win2008r2:'+expected.serverSource);
assert.equal(currentManifest.webuiBaseline,expected.oldSource);
assert.equal(currentManifest.webuiUpstream,expected.webuiUpstream);
const old=gatewayManifest.schemas.map(pin);
const next=currentManifest.schemas.map(pin);
for(const p of [old,next]) assert.deepEqual(p.map(x=>x.edition),['enterprise','oss']);
const load=(f,imports={})=>sourceModule(read('src/i18n/'+f),f,imports);
const historical=load('schemaText.ts',{'./schema/ru.json':json('src/i18n/schema/ru.json')});
const presentation=load('webuiRuPresentationText.ts');
const resolver=load('webuiRuSchemaText.ts',{
  './schemaText':historical,
  './webuiRuPresentationText':presentation,
  ...Object.fromEntries(['webuiRu-1.2','webuiRu-permission-1.2','webuiRu-stage50-effective','webuiRu-1.2.2','webuiRu-1.2.3','webuiRu-1.2.3-gateway'].map(n=>['./schema/'+n+'.json',json('src/i18n/schema/'+n+'.json')]))
});
// Export the already-defined local presentation registry in the isolated oracle only.
const labels=sourceModule(read('src/i18n/webuiRuPresentationText.ts')+'\nexport { labels };','presentation-oracle.ts').labels;
function bySlot(p){
  const m=new Map();
  for(const r of collectPairs([p]).values()){
    assert.ok(!m.has(r.slot),'Conflicting source slot: '+r.slot);
    for(const l of r.locations) {
      const v=l.sourcePointer.split('/').slice(1).reduce((a,k)=>a?.[k.replaceAll('~1','/').replaceAll('~0','~')],p.data);
      assert.equal(v,r.original,l.sourcePointer);
    }
    m.set(r.slot,r);
  }
  return m;
}
// Independent reviewed output pins: counts alone cannot detect a renamed slot.
const censusLines=pins=>[...collectPairs(pins).values()].flatMap(r=>r.locations.map(l=>
  JSON.stringify([l.edition,r.slot,r.original,l.sourcePointer]))).sort();
const lineDigest=lines=>sha(Buffer.from([...lines].sort().join('\n')+'\n','utf8'));
const flatDigest=table=>sha(Buffer.from(JSON.stringify(table)+'\n','utf8'));
const gatewayLines=censusLines(old),currentLines=censusLines(next);
assert.equal(lineDigest(gatewayLines),expected.oracleDigests.gatewayCensus,'Gateway census identity');
assert.equal(lineDigest(currentLines),expected.oracleDigests.currentCensus,'1.3.0 census identity');
assert.equal(lineDigest(censusLines([...old].reverse())),expected.oracleDigests.gatewayCensus);
assert.equal(lineDigest(censusLines([...next].reverse())),expected.oracleDigests.currentCensus);
// Negative controls reproduce review 031's two same-count slot substitutions.
function renamed(lines,slot){
  let changed=0;
  const result=lines.map(line=>{
    const tuple=JSON.parse(line);
    if(tuple[1]===slot){tuple[1]+='-other';changed++;}
    return JSON.stringify(tuple);
  });
  assert.equal(changed,2,slot);
  return result;
}
assert.notEqual(lineDigest(renamed(gatewayLines,'list/x:MemoryLookupKeyValue/singular')),expected.oracleDigests.gatewayCensus);
assert.notEqual(lineDigest(renamed(currentLines,'field/x:Poll/slug/patternHint')),expected.oracleDigests.currentCensus);
const oldMaps=old.map(bySlot),newMaps=next.map(bySlot);
const stats=newMaps.map((m,i)=>{
  const p=oldMaps[i];let same=0,changed=0,added=0,removed=0,newHints=0;
  for(const [slot,r] of m){
    if(!p.has(slot)) added++;else if(p.get(slot).original===r.original)same++;else changed++;
    if(r.category==='variant-explanation'||r.category==='field-pattern-hint')newHints++;
  }
  for(const slot of p.keys())if(!m.has(slot))removed++;
  return {edition:next[i].edition,before:p.size,after:m.size,same,changed,added,removed,newHints};
});
assert.deepEqual(stats,expected.target.editionStats);
assert.equal(collectPairs(next).size,expected.target.union);
const maps=oldMaps.map((m,i)=>{
  const h=old[i].schemaHash;
  const all=new Map(m);
  for(const [slot,r] of Object.entries(labels)){assert.ok(!all.has(slot));all.set(slot,r);}
  return new Map([...all].map(([slot,r])=>{
    const ru=resolver.schemaText(h,'ru',slot,r.original),action=resolver.schemaActionName(h,'ru',slot,r.original);
    return [slot,action===null?[r.original,ru]:[r.original,ru,action]];
  }));
});
const flat={format:1,hashes:{ee:old[0].schemaHash,oss:old[1].schemaHash},both:{},ee:{},oss:{}};
for(const slot of [...new Set([...maps[0].keys(),...maps[1].keys()])].sort()){
  const a=maps[0].get(slot),b=maps[1].get(slot);
  if(a&&b&&JSON.stringify(a)===JSON.stringify(b))flat.both[slot]=a;
  else {if(a)flat.ee[slot]=a;if(b)flat.oss[slot]=b;}
}
assert.equal(flatDigest(flat),expected.oracleDigests.gatewayFlat,'Gateway effective text/action identity');
// Removing an action without changing row counts must fail the pinned digest.
const changedFlat=JSON.parse(JSON.stringify(flat));
const actionEntry=Object.values(changedFlat.both).find(r=>r.length===3);
assert.ok(actionEntry);
actionEntry.pop();
assert.notEqual(flatDigest(changedFlat),expected.oracleDigests.gatewayFlat);
function lookup(hash,language,slot,original){
  if(language.split(/[-_]/)[0].toLowerCase()!=='ru')return [original,original];
  const edition=hash===flat.hashes.ee?'ee':hash===flat.hashes.oss?'oss':null;
  const r=edition&&(Object.hasOwn(flat.both,slot)?flat.both[slot]:Object.hasOwn(flat[edition],slot)?flat[edition][slot]:null);
  return r&&r[0]===original?[r[1],r[2]??null]:[original,null];
}
let comparisons=0,negative=0,cross=0,legacyCross=0;
for(let i=0;i<2;i++){
  const h=old[i].schemaHash,other=old[1-i].schemaHash;
  for(const [slot,r] of maps[i]){
    for(const lang of ['ru','ru-RU','RU_ru','en','de']){
      assert.deepEqual(lookup(h,lang,slot,r[0]),[resolver.schemaText(h,lang,slot,r[0]),resolver.schemaActionName(h,lang,slot,r[0])],slot);comparisons++;
    }
    for(const [hash,s,o] of [[null,slot,r[0]],['unknown',slot,r[0]],[next[i].schemaHash,slot,r[0]],[h,slot,r[0]+' [changed]'],[h,slot+'/unknown',r[0]]]){
      assert.deepEqual(lookup(hash,'ru',s,o),[o,null]);negative++;
    }
    if(!maps[1-i].has(slot)||maps[1-i].get(slot)[0]!==r[0]){
      assert.deepEqual(lookup(other,'ru',slot,r[0]),[r[0],null]);cross++;
      if(resolver.schemaText(other,'ru',slot,r[0])!==r[0])legacyCross++;
    }
  }
}
const result={editionCounts:maps.map(m=>m.size),presentationCount:Object.keys(labels).length,flatSections:Object.fromEntries(['both','ee','oss'].map(k=>[k,Object.keys(flat[k]).length])),comparisons,negative,cross,legacyCross};
assert.deepEqual(result,expected.baseline);
console.log(JSON.stringify({status:'GATEWAY_ORACLE_AND_CURRENT_CENSUS_PASS',baseline:result,target:stats,union:collectPairs(next).size,oracleDigests:expected.oracleDigests},null,2));
// This is a one-time oracle/census; the final current-pair gate must use the
// merged consumer graph and reviewed ledger, not historical imports.

export {oldMaps,newMaps,maps,labels,next,expected};
