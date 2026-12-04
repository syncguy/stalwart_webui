// Independent 1.2.2 version gate. Do not rewrite the accepted Stage49 census.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { collectPairs, webuiRuPins, historicalPins } from './check-webuiRu-stage49-pins.mjs';
import { inputs, report as priorReport, runtimeSchema as schema, currentPairs } from './check-webuiRu-stage49.mjs';
import { loadWebuiRuStage53Pins } from './lib/webuiRu-stage53-pins.mjs';
import { readJson, json, digest, at } from './lib/locale-source.mjs';
import { classify, compactReport, textSafe } from './lib/locale-planner.mjs';
import { loadStage44Packet, stage44Graph } from './lib/locale-stage44.mjs';
import { webuiRuStage49Graph } from './lib/webuiRu-stage49-graph.mjs';
import { grammarReviewCandidates } from './lib/webuiRu-grammar-review.mjs';

const catalogPath='src/i18n/schema/webuiRu-1.2.2.json';
const delta=readJson(fs.readFileSync(catalogPath,'utf8'),catalogPath);
const pins=loadWebuiRuStage53Pins();
const nextPairs=collectPairs(pins);
const key=r=>r.slot+'\0'+r.original;
const allOld=[...historicalPins,...webuiRuPins].map(p=>p.schemaHash);
const newHashes=pins.map(p=>p.schemaHash);
assert.equal(delta.meta.serverVersion,'1.2.2');
assert.deepEqual(delta.meta.baseHashes,Object.fromEntries(pins.map(p=>[p.schemaHash,p.baseHash])));
assert.equal(new Set([...allOld,...newHashes]).size,6);
assert.equal(currentPairs.size,12677);assert.equal(nextPairs.size,12842);
// Astra 023-02: exact two wording corrections; restore the accepted Stage53
// catalogue byte-for-byte to prove no other entries, keys or scopes changed.
const identityCorrections = [
  ['field/x:Jmap/maxSignatureSize/description',
    'Maximum size in bytes of the text and HTML signatures of a JMAP Identity',
    'Максимальный размер в байтах текстовой и HTML-подписей идентификатора JMAP',
    'Максимальный размер в байтах текстовой и HTML-подписей профиля отправителя JMAP'],
  ['form/x:Jmap/JmapLimits/section/section-5',
    'Identity Limits', 'Ограничения идентификаторов', 'Ограничения профилей отправителя'],
];
const previousIdentityCatalog=structuredClone(delta);
for(const [slot,original,oldRu,newRu] of identityCorrections){
  const entry=delta.entries[slot];
  assert.equal(entry.original,original);
  assert.equal(entry.ru,newRu);
  assert.deepEqual([...entry.hashes].sort(),[...newHashes].sort());
  previousIdentityCatalog.entries[slot].ru=oldRu;
  for(const pin of pins){
    assert.equal(schema.schemaText(pin.schemaHash,'ru',slot,original),newRu);
    assert.equal(schema.schemaText(pin.schemaHash,'en',slot,original),original);
    assert.equal(schema.schemaText(pin.schemaHash,'ru',slot,original+' changed'),original+' changed');
  }
  assert.equal(schema.schemaText('unknown','ru',slot,original),original);
}
assert.equal(digest(json(previousIdentityCatalog)),'e138116bf018407a6dc88fed64912b33dd3eb1f78ca5b6be71447cc1fdcf3c34',
  '023-02 changed more than the two reviewed RU text values');
console.log('PASS Astra 023-02: two exact JMAP Identity translations, both editions, EN/unknown/original guards, byte-identical reconstructed prior catalogue.');

const addScopes=new Map(),removeScopes=new Map();
const languages=['ru','ru-RU','RU_ru','en','de'];
let inherited=0,newBindings=0,removedBindings=0,guardChecks=0,languageChecks=0;
const oldRows=new Map(priorReport.rows.map(r=>[key(r),r]));
for(const pin of pins){
  const h=pin.schemaHash;
  const base=webuiRuPins.find(p=>p.edition===pin.edition);
  assert.equal(base.schemaHash,pin.baseHash);
  const before=collectPairs([base]),after=collectPairs([pin]);
  const added=[...after].filter(([k])=>!before.has(k)),removed=[...before].filter(([k])=>!after.has(k));
  assert.deepEqual([before.size,after.size,added.length,removed.length],pin.edition==='enterprise'?[12675,12840,175,10]:[11319,11452,142,9]);
  for(const lang of languages)assert.equal(schema.canTranslateSchema(h,lang),lang!=='en'&&lang!=='de');
  for(const [k,r] of after){
    for(const b of r.locations)assert.equal(at(pin.data,b.sourcePointer),r.original);
    const isNew=!before.has(k);
    const entry=Object.hasOwn(delta.entries,r.slot)?delta.entries[r.slot]:undefined;
    if(isNew){
      assert.ok(entry&&entry.original===r.original&&entry.hashes.includes(h),r.slot);
      assert.ok(entry.ru.trim()&&textSafe(r.original,entry.ru),r.slot);
      assert.deepEqual([...entry.ru.matchAll(/\{account\}|refresh_token|client_credentials|COMPRESS=DEFLATE|XOAUTH2|OAUTHBEARER|RFC 4978/g)].map(m=>m[0]).sort(),[...r.original.matchAll(/\{account\}|refresh_token|client_credentials|COMPRESS=DEFLATE|XOAUTH2|OAUTHBEARER|RFC 4978/g)].map(m=>m[0]).sort(),r.slot);
      const a=addScopes.get(k)??[];a.push(h);addScopes.set(k,a);
      newBindings+=r.locations.length;
    } else inherited+=r.locations.length;
    for(const lang of languages){
      const ru=lang!=='en'&&lang!=='de';
      const expected=ru?(isNew?entry.ru:schema.schemaText(base.schemaHash,lang,r.slot,r.original)):r.original;
      assert.equal(schema.schemaText(h,lang,r.slot,r.original),expected,r.slot+' '+h+' '+lang);
      if(!isNew)assert.equal(schema.schemaActionName(h,lang,r.slot,r.original),schema.schemaActionName(base.schemaHash,lang,r.slot,r.original),r.slot);
      languageChecks+=r.locations.length;
    }
    assert.equal(schema.schemaText('unknown','ru',r.slot,r.original),r.original);
  }
  for(const [k,r] of removed){
    assert.equal(schema.schemaText(h,'ru',r.slot,r.original),r.original);
    assert.equal(schema.schemaActionName(h,'ru',r.slot,r.original),null);
    const a=removeScopes.get(k)??[];a.push(h);removeScopes.set(k,a);
    removedBindings+=r.locations.length;
  }
}
assert.equal(addScopes.size,175);assert.equal(removeScopes.size,10);
assert.equal(Object.keys(delta.entries).length,175);assert.equal(Object.keys(delta.removed).length,10);
for(const [slot,e] of Object.entries(delta.entries)){
  assert.deepEqual([...e.hashes].sort(),[...(addScopes.get(slot+'\0'+e.original)??[])].sort(),slot);
  if(e.ru===e.original)assert.match(slot,/\/placeholder$/);
  else assert.match(e.ru,/[А-Яа-яЁё]/u);
  for(const h of [...allOld,...newHashes,'unknown',null,'__proto__']){
    if(newHashes.includes(h)&&e.hashes.includes(h))assert.equal(schema.schemaText(h,'ru',slot,e.original),e.ru,slot);
    else if(newHashes.includes(h))assert.equal(schema.schemaText(h,'ru',slot,e.original),e.original,slot);
    else if(!allOld.includes(h))assert.equal(schema.schemaText(h,'ru',slot,e.original),e.original,slot);
    assert.equal(schema.schemaText(h,'ru',slot,e.original+' __unreviewed__'),e.original+' __unreviewed__',slot);
    assert.equal(schema.schemaText(h,'en',slot,e.original),e.original,slot);guardChecks++;
  }
}
for(const [slot,e] of Object.entries(delta.removed))
  assert.deepEqual([...e.hashes].sort(),[...(removeScopes.get(slot+'\0'+e.original)??[])].sort(),slot);
assert.equal(inherited+newBindings,24292);

// Rebuild the reviewed static graph on the new schema rather than treating old
// exclusions as automatically accepted. Keep historical graph/reports untouched.
const catalog=structuredClone(inputs.catalog), policy=structuredClone(inputs.policy);
catalog.meta.schemaHashes=newHashes;policy.schemaHashes=newHashes;
const mapHash=h=>pins.find(p=>p.baseHash===h)?.schemaHash;
catalog.scopedEntries=catalog.scopedEntries.map(e=>({...e,schemaHash:mapHash(e.schemaHash)}));
policy.contextCandidates=policy.contextCandidates.map(e=>({...e,...(e.schemaHash?{schemaHash:mapHash(e.schemaHash)}:{})}));
for(const property of ['keepOriginal','technical'])policy[property]=policy[property].map(e=>({...e,...(e.schemaHash?{schemaHash:mapHash(e.schemaHash)}:{})}));
for(const [slot,e] of Object.entries(delta.removed))if(!Object.hasOwn(delta.entries,slot))delete catalog.entries[slot];
for(const [slot,e] of Object.entries(delta.entries)){
  catalog.entries[slot]={original:e.original,ru:e.ru};
  if(e.ru===e.original)policy.technical.push({slot,original:e.original,reason:'Exact 1.2.2 example URI/email, keep raw'});
}
// Seven operator-approved compact menu captions intentionally equal the original.
// Require their exact effective-catalogue evidence and new/old pair identity.
const effective=readJson(fs.readFileSync('src/i18n/schema/webuiRu-stage50-effective.json','utf8'),'effective');
const compactOriginals=[
  ['nav/link/Settings/x:Jmap/JmapWebsocket','WebSocket'],
  ['nav/link/Settings/x:MtaSts','MTA-STS'],
  ['nav/link/Settings/x:DsnReportSettings','DSN'],
  ['nav/container/Settings/Spam Filter/DNSBL','DNSBL'],
  ['nav/link/Settings/x:Metrics/CollectorOtel','OpenTelemetry'],
  ['nav/link/Settings/x:Metrics/CollectorPrometheus','Prometheus'],
  ['nav/link/Management/x:ArfExternalReport','ARF'],
];
for(const [slot,original] of compactOriginals){
  const e=effective.entries[slot];
  assert.equal(e.original,original);assert.equal(e.ru,original);assert.notEqual(e.before,original);
  const row=nextPairs.get(slot+'\0'+original);
  assert.ok(row&&currentPairs.has(key(row)));
  for(const b of row.locations){
    assert.ok(effective.scopes[e.scope].includes(pins.find(p=>p.schemaHash===b.schemaHash).baseHash));
    assert.equal(schema.schemaText(b.schemaHash,'ru',slot,original),original);
  }
  policy.keepOriginal.push({slot,original,reason:'Operator-approved compact protocol/product name in effective Stage50 menu catalogue'});
}
const stage55=readJson(fs.readFileSync('scripts/data/stage55-editorial-review.json','utf8'),'stage55');
for(const [slot,e] of Object.entries(stage55.entries)){
  if(!e.keepOriginal)continue;
  const row=nextPairs.get(slot+'\0'+e.original);
  assert.ok(row&&currentPairs.has(key(row)),slot);
  assert.equal(effective.entries[slot].ru,e.original,slot);
  for(const b of row.locations)assert.equal(schema.schemaText(b.schemaHash,'ru',slot,e.original),e.original,slot);
  policy.keepOriginal.push({slot,original:e.original,reason:'Operator-approved exact product or protocol name'});
}
const live={...inputs,pins,schema,catalog,policy,inventory:{...inputs.inventory,rows:[...nextPairs.values()]}};
const packet=structuredClone(loadStage44Packet(process.cwd()));
for(const r of packet.rows){
  const next=nextPairs.get(key(r));assert.ok(next,'Historical reviewed pair changed: '+r.slot);
  r.bindings=next.locations.map(b=>({...r.bindings.find(old=>old.edition===b.edition),...b}));
}
const graph=webuiRuStage49Graph(live,stage44Graph(live,packet));
const report=classify(live,graph);
const summary={};
for(const row of report.rows)summary[row.classification]=(summary[row.classification]??0)+1;
const diagnostics=report.rows.filter(r=>['missing','needs-review','renderer-unwired'].includes(r.classification));
const usageMap=rows=>new Map(rows.map(r=>[key(r),r.usages]));
const grammar=grammarReviewCandidates(currentPairs,nextPairs,usageMap(priorReport.rows),usageMap(report.rows));
// Single newly observed grammar context is search, not a generated action name.
// DataBackup is a singleton with its own nonempty title, verified also by SSR.
assert.equal(grammar.length,1);
assert.equal(grammar[0].slot,'object/x:DataRetention/description');
assert.equal(grammar[0].bindings.length,2);
assert.equal(grammar[0].newConsumers.length,2);
for(const c of grammar[0].newConsumers)assert.deepEqual([c.screen,c.mode,c.renderer],['x:DataRetention/DataBackup','search','schemaStore.searchIndex']);
for(const p of pins){
  const r=inputs.resolver.resolveObject(p.data,'x:DataRetention/DataBackup');
  assert.equal(r.objectName,'x:DataRetention');
  assert.equal(r.objectType.type,'singleton');
  assert.equal(p.data.forms['x:DataRetention/DataBackup'].title,'Backup');
}
grammar[0].decision='search-only; singleton form title has an exact translation; no new action grammar';
const changed=report.rows.filter(r=>oldRows.has(key(r))&&oldRows.get(key(r)).classification!==r.classification)
  .map(r=>({slot:r.slot,original:r.original,prior:oldRows.get(key(r)).classification,current:r.classification,reasons:r.reasons}));
const folder='.artifacts/webuiRu-stage53';fs.mkdirSync(folder,{recursive:true});
fs.writeFileSync(folder+'/classification.json',json(compactReport({stage:53,versions:['1.2.2'],summary,...report})));
fs.writeFileSync(folder+'/diagnostic.json',json(diagnostics));
fs.writeFileSync(folder+'/grammar-candidates.json',json(grammar));
const evidence={source:'9944df8083af24022c64d586dd6ac949781ad6e2',catalogSha256:digest(fs.readFileSync(catalogPath)),pins:pins.map(({data,...p})=>p),pairs:nextPairs.size,newPairs:addScopes.size,removedPairs:removeScopes.size,inheritedBindings:inherited,newBindings,removedBindings,languageChecks,guardChecks,summary,classificationChanges:changed,grammarReviewed:grammar.length,grammarQueue:0,limits:'Source and static renderer contracts only; real browser/server/ACL/JMAP/egress/backup/rollback separate.'};
fs.writeFileSync(folder+'/summary.json',json(evidence));
console.log('Stage53 '+JSON.stringify({...evidence,classificationChanges:changed.length}));
assert.equal(diagnostics.length,0,'New static renderer diagnostics; see '+folder+'/diagnostic.json');
assert.ok(grammar.every(r=>r.decision),'New grammatical consumers require review');
console.log('PASS 1.2.2 delta, inherited exact bindings, raw original/unknown/EN/edition guards and static graph.');

export { live, report, nextPairs, packet };
