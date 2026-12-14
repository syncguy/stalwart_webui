// Offline review worklist only; suggestions are never accepted automatically.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {oldMaps,newMaps,maps,labels,next,expected} from './check-webuiRu-current-migration-preflight.mjs';
const dir=new URL('../.artifacts/webuiRu-current-migration/',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,dir),'utf8');
const digest=s=>createHash('sha256').update(s).digest('hex');
const summary=JSON.parse(read('summary.json'));
const ledgerText=read('review.candidate.json');
assert.equal(digest(ledgerText),summary.ledgerSha256);
assert.equal(digest(read('catalog.candidate.json')),summary.catalogSha256);
const {entries}=JSON.parse(ledgerText);
const editions=['ee','oss'];
const key=(...parts)=>JSON.stringify(parts);
const priorIndex=new Map();
for(let i=0;i<2;i++){
  for(const [slot,r] of oldMaps[i]){
    const tuple=maps[i].get(slot);
    assert.ok(tuple&&tuple[0]===r.original);
    if(tuple[1]===tuple[0])continue;
    const id=key(r.category,r.original);
    if(!priorIndex.has(id))priorIndex.set(id,new Map());
    const choices=priorIndex.get(id);
    const tk=key(...tuple);
    if(!choices.has(tk))choices.set(tk,{tuple,examples:[]});
    const candidate=choices.get(tk);
    candidate.examples.push({edition:editions[i],slot});
  }
}
const sorted=a=>[...a].sort((x,y)=>x<y?-1:x>y?1:0);
const compare=(a,b)=>a<b?-1:a>b?1:0;
const groups=new Map();
const unresolved=entries.filter(r=>r.status==='NEW_SLOT'||r.status==='CHANGED_ORIGINAL');
assert.equal(unresolved.length,4368);
for(const r of unresolved){
  const id=key(r.slot,r.original);
  if(!groups.has(id))groups.set(id,{slot:r.slot,original:r.original,bindings:[]});
  const i=editions.indexOf(r.edition);
  assert.ok(i>=0);
  const current=newMaps[i].get(r.slot);
  assert.equal(current.original,r.original);
  const old=oldMaps[i].get(r.slot);
  const choices=[...(priorIndex.get(key(r.category,r.original))?.values()??[])].map(c=>({
    tuple:c.tuple,examples:c.examples.slice(0,4),exampleCount:c.examples.length,
  })).sort((a,b)=>compare(key(...a.tuple),key(...b.tuple)));
  groups.get(id).bindings.push({edition:r.edition,category:r.category,renderer:r.renderer,
    pointers:r.pointers,status:r.status,previous:old?maps[i].get(r.slot):null,
    exactTextSameCategorySuggestions:choices});
}
assert.equal(groups.size,2429);
const work=[...groups.values()].sort((a,b)=>compare(key(a.slot,a.original),key(b.slot,b.original)));
const inventory=Object.create(null);
for(const w of work){
  const cat=sorted(new Set(w.bindings.map(b=>b.category))).join('+');
  const item=inventory[cat]??={pairs:0,bindings:0,withSuggestions:0,ambiguous:0};
  item.pairs++;item.bindings+=w.bindings.length;
  if(w.bindings.some(b=>b.exactTextSameCategorySuggestions.length))item.withSuggestions++;
  if(w.bindings.some(b=>b.exactTextSameCategorySuggestions.length>1))item.ambiguous++;
}
const exactReview=entries.filter(r=>r.status==='EXACT_ORIGINAL_REVIEW'||r.pointerChanged||r.roleChanged||r.status==='PRESENTATION_REVIEW')
  .filter(r=>r.status!=='NEW_SLOT'&&r.status!=='CHANGED_ORIGINAL');
const result={status:'REVIEW_REQUIRED',schemaHashes:next.map(x=>x.schemaHash),
  censusDigest:expected.oracleDigests.currentCensus,sourceLedgerSha256:summary.ledgerSha256,
  pairs:work.length,bindings:unresolved.length,inventory,exactReviewBindings:exactReview.length};
const write=(name,obj)=>fs.writeFileSync(new URL(name,dir),JSON.stringify(obj,null,2)+'\n');
write('translation-queue.json',{...result,work});
write('exact-review-queue.json',{status:'REVIEW_REQUIRED',sourceLedgerSha256:summary.ledgerSha256,entries:exactReview});
console.log(JSON.stringify(result,null,2));
// Compact source-only batches for reviewers who read CI logs through a connector.
// Keep contexts separate; even one suggestion is not proof of equivalent meaning.
for(let i=0;i<work.length;i+=100){
  console.log('REVIEW_BATCH '+(i/100+1)+' '+JSON.stringify(work.slice(i,i+100).map(w=>[
    w.slot,w.original,w.bindings.map(b=>[b.edition,b.category,b.previous,b.exactTextSameCategorySuggestions.map(c=>c.tuple)])
  ])));
}
