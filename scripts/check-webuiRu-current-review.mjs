// Apply explicit editorial candidates to an offline draft, never to runtime.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {readJson} from './lib/locale-source.mjs';
import {oldMaps,newMaps,maps,next,expected,labels} from './check-webuiRu-current-migration-preflight.mjs';
const dir=new URL('../.artifacts/webuiRu-current-migration/',import.meta.url);
const data=new URL('./data/',import.meta.url);
const read=(name,base=dir)=>fs.readFileSync(new URL(name,base),'utf8');
const digest=s=>createHash('sha256').update(s).digest('hex');
const key=(...parts)=>JSON.stringify(parts);
const summary=JSON.parse(read('summary.json'));
const ledgerText=read('review.candidate.json'),catalogText=read('catalog.candidate.json');
assert.equal(digest(ledgerText),summary.ledgerSha256);
assert.equal(digest(catalogText),summary.catalogSha256);
const {entries}=readJson(ledgerText,'candidate ledger');
const catalog=readJson(catalogText,'candidate catalog');
const editions=['ee','oss'];
const reviewFiles=fs.readdirSync(data).filter(n=>/^webuiRu-current-review-\d+\.json$/.test(n)).sort();
assert.ok(reviewFiles.length>0);
const unresolved=new Map(entries.filter(r=>['NEW_SLOT','CHANGED_ORIGINAL'].includes(r.status)).map(r=>[key(r.edition,r.slot,r.original),r]));
assert.equal(unresolved.size,4368);
const originalUnresolved=new Set(unresolved.keys());
const rows=editions.map(e=>new Map([...Object.entries(catalog.both),...Object.entries(catalog[e])]));
const originalRows=rows.map(m=>new Map(m));
const decisions=new Map(),reviewedPairs=new Set();
const markers=s=>[...s.matchAll(/{{\s*[^{}]+\s*}}/g)].map(m=>m[0]).sort();
const braceMarkers=s=>[...s.matchAll(/\{\{[^{}]+\}\}|%\{[^{}]+\}%|\{[^{}]+\}/g)].map(m=>m[0]).sort();
const tags=s=>[...s.matchAll(/<\/?[A-Za-z][^>]*>/g)].map(m=>m[0]).sort();
let keep=0,keepTechnical=0,actionForms=0,localePairs=0,localeBindings=0;
const macroMarkers=s=>[...s.matchAll(/%\{[^{}]+\}%/g)].map(m=>m[0]).sort();
for(const name of reviewFiles){
  const batch=readJson(read(name,data),name);
  assert.equal(batch.format,1,name);
  assert.equal(batch.status,'EDITORIAL_CANDIDATE_NOT_ACCEPTED',name);
  assert.equal(batch.censusDigest,expected.oracleDigests.currentCensus,name);
  assert.equal(batch.ledgerSha256,summary.ledgerSha256,name);
  for(const d of batch.entries){
    const {slot,original,ru,action,category}=d;
    assert.ok(typeof slot==='string'&&typeof original==='string'&&typeof ru==='string'&&ru.trim(),slot);
    assert.deepEqual(markers(ru),markers(original),slot);
    assert.deepEqual(tags(ru),tags(original),slot);
    assert.deepEqual(macroMarkers(ru),macroMarkers(original),slot);
    assert.deepEqual(braceMarkers(ru),braceMarkers(original),slot);
    assert.equal(d.consumerReview,'PENDING',slot);
    assert.ok(Array.isArray(d.editions)&&d.editions.length>0&&new Set(d.editions).size===d.editions.length,slot);
    if(ru===original){
      if(d.decision==='KEEP_ORIGINAL_TECHNICAL_LITERAL'){
        assert.equal(category,'form-field-placeholder',slot);keepTechnical++;
      }else{assert.equal(d.decision,'KEEP_ORIGINAL_PRODUCT_NAME',slot);keep++;}
    }else assert.equal(d.decision,'TRANSLATE',slot);
    if(action!==undefined){assert.ok(slot.startsWith('list/')&&slot.endsWith('/singular')&&typeof action==='string'&&action.trim(),slot);actionForms++;}
    const isLocale=slot.startsWith('enum/Locale/');
    if(isLocale){
      const localeId=slot.split('/')[2];
      assert.equal(category,'enum',slot);
      assert.equal(d.editorialBasis,'REUSE_REVIEWED_LOCALE_SAME_ID_AND_MEANING',slot);
      assert.ok(ru.endsWith(' — '+localeId),slot);
      assert.equal(ru,d.previousRu,slot);
      assert.equal(d.editions.length,2,slot);
      localePairs++;
    }
    for(const edition of d.editions){
      const i=editions.indexOf(edition),id=key(edition,slot,original);
      assert.ok(i>=0&&originalUnresolved.has(id)&&unresolved.has(id),id);
      const row=newMaps[i].get(slot);
      assert.equal(row.original,original,id);
      assert.equal(row.category,category,id);
      if(isLocale){
        assert.equal(oldMaps[i].get(slot)?.original,d.previousOriginal,id);
        assert.deepEqual(maps[i].get(slot),[d.previousOriginal,d.previousRu],id);
        localeBindings++;
      }
      assert.ok(!rows[i].has(slot),id);
      rows[i].set(slot,action===undefined?[original,ru]:[original,ru,action]);
      decisions.set(id,{...d,edition});
      unresolved.delete(id);
    }
    reviewedPairs.add(key(slot,original));
  }
}
// Astra 033: bounded display corrections to previously retained originals.
const finalReview=readJson(read('webuiRu-current-astra-033.json',data),'Astra 033 headings');
assert.equal(finalReview.review,'webui-ru-schema-review-033');
assert.equal(finalReview.entries.length,15);
const corrected=new Map();
for(const {slot,before,after} of finalReview.entries){
  assert.ok(/^form\/x:[^/]+\/section\/section-\d+$/.test(slot)&&!corrected.has(slot),slot);
  assert.equal(before.length,2);assert.equal(after.length,2);
  assert.equal(before[0],before[1]);assert.equal(after[0],before[0]);assert.notEqual(after[1],before[1]);
  for(let i=0;i<2;i++){
    assert.equal(newMaps[i].get(slot)?.original,before[0],slot);
    assert.deepEqual(rows[i].get(slot),before,slot);
    rows[i].set(slot,after);
  }
  corrected.set(slot,after);
}
const role=r=>JSON.stringify([r.category,r.renderer,r.rendererEvidence,r.view,r.mode,r.availability]);
const roles=(i,slot)=>newMaps[i].has(slot)?role(newMaps[i].get(slot)):Object.hasOwn(labels,slot)?'local-presentation':null;
const result={format:1,hashes:catalog.hashes,both:Object.create(null),ee:Object.create(null),oss:Object.create(null)};
for(const slot of [...new Set([...rows[0].keys(),...rows[1].keys()])].sort()){
  const a=rows[0].get(slot),b=rows[1].get(slot);
  if(a&&b&&JSON.stringify(a)===JSON.stringify(b)&&roles(0,slot)===roles(1,slot))result.both[slot]=a;
  else{if(a)result.ee[slot]=a;if(b)result.oss[slot]=b;}
}
function lookup(hash,language,slot,original){
  if(language.split(/[-_]/)[0].toLowerCase()!=='ru')return [original,original];
  const edition=hash===result.hashes.ee?'ee':hash===result.hashes.oss?'oss':null;
  const r=edition&&(Object.hasOwn(result.both,slot)?result.both[slot]:Object.hasOwn(result[edition],slot)?result[edition][slot]:null);
  return r&&r[0]===original?[r[1],r[2]??null]:[original,null];
}
for(const slot of Object.keys(result.both))assert.ok(!Object.hasOwn(result.ee,slot)&&!Object.hasOwn(result.oss,slot));
let checks=0;
for(let i=0;i<2;i++){
  for(const [slot,t] of originalRows[i])assert.deepEqual(rows[i].get(slot),corrected.get(slot)??t,'Prior tuple changed: '+slot);
  const all=new Map([...newMaps[i],...Object.entries(labels)]);
  for(const [slot,r] of all){
    const original=r.original,t=rows[i].get(slot);
    const h=next[i].schemaHash;
    assert.deepEqual(lookup(h,'ru',slot,original),t?[t[1],t[2]??null]:[original,null],slot);
    assert.deepEqual(lookup(h,'ru',slot,original+' [changed]'),[original+' [changed]',null]);
    assert.deepEqual(lookup('unknown','ru',slot,original),[original,null]);
    assert.deepEqual(lookup(h,'en',slot,original),[original,original]);
    checks+=4;
    if(!rows[1-i].has(slot)||rows[1-i].get(slot)[0]!==original){
      assert.deepEqual(lookup(next[1-i].schemaHash,'ru',slot,original),[original,null]);
      checks++;
    }
  }
}
const output=JSON.stringify(result)+'\n';
const remainingPairs=new Set([...unresolved.values()].map(r=>key(r.slot,r.original)));
assert.equal(reviewedPairs.size,2429,'Every changed/new pair must have an explicit editorial decision');
assert.equal(decisions.size,4368,'Every changed/new edition binding must have an explicit editorial decision');
assert.equal(unresolved.size,0,'No unresolved changed/new edition binding may remain');
assert.equal(remainingPairs.size,0,'No unresolved changed/new pair may remain');
const report={status:'EDITORIAL_CANDIDATE_NOT_ACCEPTED',reviewFiles,reviewedPairs:reviewedPairs.size,reviewedBindings:decisions.size,
  keepOriginalProductNames:keep,keepOriginalTechnicalLiterals:keepTechnical,actionForms,localePairs,localeBindings,remainingPairs:remainingPairs.size,remainingBindings:unresolved.size,
  checks,astra033HeadingCorrections:corrected.size,baseCatalogSha256:summary.catalogSha256,reviewedCatalogSha256:digest(output)};
fs.writeFileSync(new URL('catalog.editorial-candidate.json',dir),output);
fs.writeFileSync(new URL('editorial-summary.json',dir),JSON.stringify(report,null,2)+'\n');
fs.writeFileSync(new URL('editorial-remaining.json',dir),JSON.stringify([...unresolved.values()],null,2)+'\n');
console.log(JSON.stringify(report,null,2));
