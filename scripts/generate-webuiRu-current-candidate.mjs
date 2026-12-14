// Offline staging only: never modifies runtime dictionaries or grants trust.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {oldMaps,newMaps,maps,labels,next,expected} from './check-webuiRu-current-migration-preflight.mjs';

const editions=['ee','oss'], sorted=xs=>[...xs].sort();
const role=r=>JSON.stringify([r.category,r.renderer,r.rendererEvidence,r.view,r.mode,r.availability]);
const pointers=r=>sorted(r.locations.map(l=>l.sourcePointer));
const rows=editions.map(()=>new Map()),roles=editions.map(()=>new Map());
const review=[], matched=new Set(),gaps=new Set();
let exactBindings=0,unresolvedBindings=0;
for(let i=0;i<2;i++){
  for(const slot of sorted(newMaps[i].keys())){
    const r=newMaps[i].get(slot),prior=oldMaps[i].get(slot);
    const id=JSON.stringify([slot,r.original]),exact=prior?.original===r.original;
    const tuple=exact?maps[i].get(slot):null;
    if(exact){
      assert.ok(tuple&&tuple[0]===r.original,slot);
      rows[i].set(slot,tuple);roles[i].set(slot,role(r));matched.add(id);exactBindings++;
    }else{gaps.add(id);unresolvedBindings++;}
    review.push({edition:editions[i],slot,original:r.original,
      status:exact?(tuple[1]===tuple[0]?'EXACT_ORIGINAL_REVIEW':'EXACT_REUSE_REVIEW'):(prior?'CHANGED_ORIGINAL':'NEW_SLOT'),
      candidate:tuple,previousOriginal:prior?.original??null,previousPointers:prior?pointers(prior):[],
      pointers:pointers(r),category:r.category,renderer:r.renderer??null,
      roleChanged:prior?role(prior)!==role(r):null,
      pointerChanged:prior?JSON.stringify(pointers(prior))!==JSON.stringify(pointers(r)):null,
      consumerReview:'PENDING'});
  }
  for(const slot of sorted(Object.keys(labels))){
    assert.ok(!newMaps[i].has(slot),slot);
    const tuple=maps[i].get(slot);
    assert.ok(tuple&&tuple[0]===labels[slot].original,slot);
    rows[i].set(slot,tuple);roles[i].set(slot,'local-presentation');
    review.push({edition:editions[i],slot,original:tuple[0],status:'PRESENTATION_REVIEW',candidate:tuple,consumerReview:'PENDING'});
  }
}
assert.equal(exactBindings,23641);assert.equal(unresolvedBindings,4368);
assert.equal(exactBindings+unresolvedBindings,28009);
assert.equal(new Set([...matched,...gaps]).size,expected.target.union);
const catalog={format:1,hashes:{ee:next[0].schemaHash,oss:next[1].schemaHash},both:Object.create(null),ee:Object.create(null),oss:Object.create(null)};
assert.notEqual(catalog.hashes.ee,catalog.hashes.oss);
for(const slot of sorted(new Set([...rows[0].keys(),...rows[1].keys()]))){
  const a=rows[0].get(slot),b=rows[1].get(slot);
  if(a&&b&&JSON.stringify(a)===JSON.stringify(b)&&roles[0].get(slot)===roles[1].get(slot))catalog.both[slot]=a;
  else{if(a)catalog.ee[slot]=a;if(b)catalog.oss[slot]=b;}
}
function lookup(hash,lang,slot,original){
  if(lang.split(/[-_]/)[0].toLowerCase()!=='ru')return [original,original];
  const edition=hash===catalog.hashes.ee?'ee':hash===catalog.hashes.oss?'oss':null;
  const row=edition&&(Object.hasOwn(catalog.both,slot)?catalog.both[slot]:Object.hasOwn(catalog[edition],slot)?catalog[edition][slot]:null);
  return row&&row[0]===original?[row[1],row[2]??null]:[original,null];
}
for(const slot of Object.keys(catalog.both))assert.ok(!Object.hasOwn(catalog.ee,slot)&&!Object.hasOwn(catalog.oss,slot),slot);
let lookupChecks=0;
for(let i=0;i<2;i++){
  const h=next[i].schemaHash;
  for(const [slot,r] of newMaps[i]){
    const tuple=rows[i].get(slot),original=r.original;
    assert.deepEqual(lookup(h,'ru',slot,original),tuple?[tuple[1],tuple[2]??null]:[original,null],slot);
    assert.deepEqual(lookup(h,'ru',slot,original+' [changed]'),[original+' [changed]',null]);
    assert.deepEqual(lookup('unknown','ru',slot,original),[original,null]);
    assert.deepEqual(lookup(h,'en',slot,original),[original,original]);lookupChecks+=4;
  }
  for(const slot of Object.keys(labels)){
    const t=rows[i].get(slot);
    assert.deepEqual(lookup(h,'ru',slot,t[0]),[t[1],t[2]??null],slot);lookupChecks++;
  }
}
const serialized=JSON.stringify(catalog)+'\n';
const ledger=JSON.stringify({status:'DRAFT_NOT_ACCEPTED',entries:review},null,2)+'\n';
const digest=s=>createHash('sha256').update(s).digest('hex');
const summary={status:'DRAFT_NOT_ACCEPTED',exactBindings,unresolvedBindings,matchedPairs:matched.size,unresolvedPairs:gaps.size,lookupChecks,presentationLabels:Object.keys(labels).length,sections:Object.fromEntries(['both','ee','oss'].map(k=>[k,Object.keys(catalog[k]).length])),catalogSha256:digest(serialized),ledgerSha256:digest(ledger)};
if(process.argv.includes('--write')){
  const dir=fileURLToPath(new URL('../.artifacts/webuiRu-current-migration/',import.meta.url));
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'catalog.candidate.json'),serialized);
  fs.writeFileSync(path.join(dir,'review.candidate.json'),ledger);
  fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify(summary,null,2)+'\n');
}
console.log(JSON.stringify(summary,null,2));
