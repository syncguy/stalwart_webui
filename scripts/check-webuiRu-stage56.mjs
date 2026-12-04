// Exact 1.2.3 addition, complete edition-bound delta, historical replay and
// static display graph. Never contacts a server.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {collectPairs, historicalPins, webuiRuPins} from './check-webuiRu-stage49-pins.mjs';
import {loadWebuiRuStage53Pins} from './lib/webuiRu-stage53-pins.mjs';
import {loadWebuiRuStage56Pins} from './lib/webuiRu-stage56-pins.mjs';
import {live as previous, report as oldReport, nextPairs as oldPairs, packet as oldPacket} from './check-webuiRu-stage53.mjs';
import {json, digest, at} from './lib/locale-source.mjs';
import {classify, compactReport, textSafe} from './lib/locale-planner.mjs';
import {stage44Graph} from './lib/locale-stage44.mjs';
import {webuiRuStage49Graph} from './lib/webuiRu-stage49-graph.mjs';
import {grammarReviewCandidates} from './lib/webuiRu-grammar-review.mjs';

const path='src/i18n/schema/webuiRu-1.2.3.json';
const delta=JSON.parse(fs.readFileSync(path,'utf8'));
const pins=loadWebuiRuStage56Pins(), old=loadWebuiRuStage53Pins();
const hashes=pins.map(p=>p.schemaHash);
const {schema}=previous;
const key=r=>r.slot+'\0'+r.original;
const newPairs=collectPairs(pins);
assert.equal(delta.meta.serverVersion,'1.2.3');
assert.equal(delta.meta.source,'syncguy/stalwart@win2008r2-smtp-greet:9cf4bc7aab9993b4b8fc722ed1c03097f7729587');
assert.deepEqual(delta.meta.baseHashes,Object.fromEntries(pins.map(p=>[p.schemaHash,p.baseHash])));
const allHashes=[...historicalPins,...webuiRuPins,...old,...pins].map(p=>p.schemaHash);
assert.equal(new Set(allHashes).size,8);
assert.equal(newPairs.size,12859);
const added=new Map(), removed=new Map(), languages=['ru','ru-RU','RU_ru','en','de'];
let inheritedBindings=0,newBindings=0,removedBindings=0,languageChecks=0,guardChecks=0;
const scope=(m,k,h)=>{const a=m.get(k)??[];a.push(h);m.set(k,a);};
for(const pin of pins){
  const h=pin.schemaHash, base=old.find(p=>p.edition===pin.edition);
  assert.equal(base.schemaHash,pin.baseHash);
  const before=collectPairs([base]),after=collectPairs([pin]);
  const additions=[...after].filter(([k])=>!before.has(k));
  const removals=[...before].filter(([k])=>!after.has(k));
  assert.deepEqual([before.size,after.size,additions.length,removals.length],pin.edition==='enterprise'?[12840,12857,23,6]:[11452,11461,9,0]);
  for(const lang of languages)assert.equal(schema.canTranslateSchema(h,lang),lang.startsWith('ru')||lang==='RU_ru');
  for(const [k,r] of after){
    const fresh=!before.has(k);
    const entry=delta.entries[r.slot];
    if(fresh){
      assert.ok(entry&&entry.original===r.original&&entry.hashes.includes(h),r.slot);
      assert.ok(entry.ru.trim()&&textSafe(r.original,entry.ru),r.slot);
      const markers=text=>[...new Set(text.match(/\b(?:MX|SPF|DMARC|MTA-STS|DNS|RSA|TLS|Sieve)\b/g)??[])].sort();
      assert.deepEqual(markers(entry.ru),markers(r.original),r.slot);
      scope(added,k,h);newBindings+=r.locations.length;
    }else inheritedBindings+=r.locations.length;
    for(const b of r.locations)assert.equal(at(pin.data,b.sourcePointer),r.original);
    for(const lang of languages){
      const ru=lang!=='en'&&lang!=='de';
      const expected=ru?(fresh?entry.ru:schema.schemaText(base.schemaHash,lang,r.slot,r.original)):r.original;
      assert.equal(schema.schemaText(h,lang,r.slot,r.original),expected,r.slot+' '+h+' '+lang);
      if(!fresh)assert.equal(schema.schemaActionName(h,lang,r.slot,r.original),schema.schemaActionName(base.schemaHash,lang,r.slot,r.original),r.slot);
      languageChecks+=r.locations.length;
    }
    assert.equal(schema.schemaText('unknown','ru',r.slot,r.original),r.original);
  }
  for(const [k,r] of removals){
    assert.equal(schema.schemaText(h,'ru',r.slot,r.original),r.original);
    assert.equal(schema.schemaActionName(h,'ru',r.slot,r.original),null);
    scope(removed,k,h);removedBindings+=r.locations.length;
  }
}
assert.equal(added.size,23);assert.equal(removed.size,6);
assert.equal(Object.keys(delta.entries).length,23);assert.equal(Object.keys(delta.removed).length,6);
for(const [slot,e] of Object.entries(delta.entries)){
  assert.deepEqual([...e.hashes].sort(),[...(added.get(slot+'\0'+e.original)??[])].sort(),slot);
  if(e.ru===e.original)assert.equal(slot,'form/x:DataRetention/ArchivingRetention/field/archiveDeletedScriptsFor');
  else assert.match(e.ru,/[А-Яа-яЁё]/u);
  for(const h of [...hashes,'unknown',null,'__proto__']){
    assert.equal(schema.schemaText(h,'ru',slot,e.original),e.hashes.includes(h)?e.ru:e.original,slot);
    assert.equal(schema.schemaText(h,'ru',slot,e.original+' __unreviewed__'),e.original+' __unreviewed__',slot);
    assert.equal(schema.schemaText(h,'en',slot,e.original),e.original,slot);
    guardChecks+=3;
  }
}
for(const [slot,e] of Object.entries(delta.removed))assert.deepEqual([...e.hashes].sort(),[...(removed.get(slot+'\0'+e.original)??[])].sort(),slot);

// Recompute, not merely carry forward, the complete 1.2.3 renderer census.
// Each historical exclusion must still have its reviewed exact pair.
const catalog=structuredClone(previous.catalog),policy=structuredClone(previous.policy);
const mapHash=h=>pins.find(p=>p.baseHash===h)?.schemaHash;
catalog.meta.schemaHashes=hashes;policy.schemaHashes=hashes;
catalog.scopedEntries=catalog.scopedEntries.map(e=>({...e,schemaHash:mapHash(e.schemaHash)}));
for(const prop of ['contextCandidates','keepOriginal','technical'])policy[prop]=policy[prop].map(e=>({...e,...(e.schemaHash?{schemaHash:mapHash(e.schemaHash)}:{})}));
for(const [slot,e] of Object.entries(delta.removed))if(!Object.hasOwn(delta.entries,slot))delete catalog.entries[slot];
for(const [slot,e] of Object.entries(delta.entries)){
  catalog.entries[slot]={original:e.original,ru:e.ru};
  if(e.ru===e.original)policy.keepOriginal.push({slot,original:e.original,reason:'Sieve is an exact protocol/product name'});
}
const live={...previous,pins,schema,catalog,policy,inventory:{...previous.inventory,rows:[...newPairs.values()]}};
const packet=structuredClone(oldPacket);
for(const r of packet.rows){
  const next=newPairs.get(key(r));assert.ok(next,'Historical reviewed pair changed: '+r.slot);
  r.bindings=next.locations.map(b=>({...r.bindings.find(old=>old.edition===b.edition),...b}));
}
const graph=webuiRuStage49Graph(live,stage44Graph(live,packet));
const report=classify(live,graph);
const summary={};for(const r of report.rows)summary[r.classification]=(summary[r.classification]??0)+1;
const diagnostics=report.rows.filter(r=>['missing','needs-review','renderer-unwired'].includes(r.classification));
const usageMap=rows=>new Map(rows.map(r=>[key(r),r.usages]));
const grammar=grammarReviewCandidates(oldPairs,newPairs,usageMap(oldReport.rows),usageMap(report.rows));
const oldRows=new Map(oldReport.rows.map(r=>[key(r),r]));
const changed=report.rows.filter(r=>oldRows.has(key(r))&&oldRows.get(key(r)).classification!==r.classification)
  .map(r=>({slot:r.slot,original:r.original,prior:oldRows.get(key(r)).classification,current:r.classification,reasons:r.reasons}));
const folder='.artifacts/webuiRu-stage56';fs.mkdirSync(folder,{recursive:true});
fs.writeFileSync(folder+'/classification.json',json(compactReport({stage:56,versions:['1.2.3'],summary,...report})));
fs.writeFileSync(folder+'/diagnostic.json',json(diagnostics));
fs.writeFileSync(folder+'/grammar-candidates.json',json(grammar));
const evidence={source:delta.meta.source,catalogSha256:digest(fs.readFileSync(path)),pins:pins.map(({data,...p})=>p),pairs:newPairs.size,newPairs:added.size,removedPairs:removed.size,inheritedBindings,newBindings,removedBindings,languageChecks,guardChecks,summary,classificationChanges:changed,grammarQueue:grammar.length,limits:'Source and static renderer contracts only; browser/server/ACL/JMAP/egress/rollback separate.'};
fs.writeFileSync(folder+'/summary.json',json(evidence));
console.log('Stage56 '+JSON.stringify({...evidence,classificationChanges:changed.length}));
assert.equal(diagnostics.length,0,'New static renderer diagnostics');
assert.equal(grammar.length,0,'New grammar consumers require review');
console.log('PASS 1.2.3 exact delta, previous translations, edition/EN/unknown/removed guards and static graph.');
