// Generates only on explicit --write; default, CI and repeat verify exact bytes.
// Runtime implementation is compared against the byte-pinned pre-refactor oracle.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { collectPairs, webuiRuPins, historicalPins } from './check-webuiRu-stage49-pins.mjs';
import { json, digest, readJson } from './lib/locale-source.mjs';
import { loadStage50Reference, loadStage50Runtime, generateReviewedEffective, stage50Domains, effectivePath, oraclePath } from './lib/webuiRu-stage50-effective.mjs';
const root=process.cwd();
const reference=loadStage50Reference(root);
const pins=[...historicalPins,...webuiRuPins];
const pairs=[collectPairs(historicalPins),collectPairs(webuiRuPins)];
const {effective:expected,ledger,presentation}=generateReviewedEffective(root,reference,pins,pairs);
const generated=json(expected);
if(process.argv.includes('--write')){
  fs.writeFileSync(effectivePath,generated);
  console.log('Explicitly generated reviewed effective catalogue; review and run verification before use.');
  process.exit(0);
}
const actual=fs.readFileSync(effectivePath,'utf8');
assert.equal(actual,generated,'Effective Stage50 catalogue differs from reviewed oracle; regenerate only after review');
assert.equal(json(generateReviewedEffective(root,reference,pins,pairs).effective),actual,'Nondeterministic effective catalogue');
const effective=readJson(actual,effectivePath);
const {oracle}=reference, runtime=loadStage50Runtime(root,reference,effective);
const {domains,presentations,actionSlots,stageSlots}=stage50Domains(reference,pairs);
assert.equal(Object.keys(effective.entries).length,246+Object.keys(ledger.entries).filter(s=>!domains.has(s)).length);
assert.equal(Object.keys(ledger.entries).length,280);
assert.equal(effective.meta.stage55Editorial.slots,224);
assert.equal(effective.meta.stage55Editorial.bindings,868);
assert.equal(effective.meta.metricsGatewayEditorial.slots,2);
assert.equal(effective.meta.metricsGatewayEditorial.bindings,8);
assert.equal(effective.meta.metricsGatewayEditorial.presentationSlots,1);
for(const [slot,e] of Object.entries(presentation)) {
  assert.deepEqual({original:e.original,ru:e.before}, {original:presentations.get(slot).original,ru:presentations.get(slot).ru});
}
assert.equal(effective.meta.menuEditorial.slots,2);
assert.equal(effective.meta.menuEditorial.bindings,8);
assert.equal(effective.meta.reviewedEditorial.slots,47);
assert.equal(effective.meta.directoryEditorial.slots,5);
assert.equal(effective.meta.directoryEditorial.bindings,20);
assert.equal(effective.meta.reviewedEditorial.bindings,176);
assert.deepEqual(effective.scopes.map(h=>h.length).sort(),[2,2,4]);
const hashes=[...pins.map(p=>p.schemaHash),'unknown-schema',null,''];
const languages=['ru','ru-RU','RU_ru','en','de'];
let bindingCount=0,bindingComparisons=0,domainComparisons=0,actionComparisons=0,presentationComparisons=0,guardChecks=0;
function eq(hash,language,slot,original) {
  const args=[hash,language,slot,original];
  const e=ledger.entries[slot];
  const prior=oracle.schemaText(...args);
  const applied=e?.original===original && e.before===prior && language.split(/[-_]/)[0].toLowerCase()==='ru' && effective.scopes[effective.entries[slot].scope].includes(hash);
  const p=presentation[slot];
  const presentationApplied=p?.original===original && p.before===prior && oracle.canTranslateSchema(hash,language);
  assert.equal(runtime.schemaText(...args),presentationApplied?p.ru:applied?e.ru:prior,JSON.stringify(args));
  const expectedAction=e?.action && language.split(/[-_]/)[0].toLowerCase()==='ru'
    ? (applied?e.action:null) : oracle.schemaActionName(...args);
  assert.equal(runtime.schemaActionName(...args),expectedAction,'action '+JSON.stringify(args));
}
for(const h of hashes)for(const lang of languages)
  assert.equal(runtime.canTranslateSchema(h,lang),oracle.canTranslateSchema(h,lang));
for(const pairMap of pairs)for(const row of pairMap.values())for(const {schemaHash:hash} of row.locations){
  for(const lang of languages){eq(hash,lang,row.slot,row.original);bindingComparisons++;}
  bindingCount++;
}
assert.equal(bindingCount,47131);
// For every distinct schema pair, cross all editions/versions/unknown state.
// This catches inadvertent translations of removed/other-edition rows too.
const allPairs=new Map(pairs.flatMap(p=>[...p.entries()]));
for(const row of allPairs.values())for(const hash of hashes)for(const lang of ['ru','en']){
  eq(hash,lang,row.slot,row.original);domainComparisons++;
}
// Across the complete finite set of originals admitted by the five overlays
// (incl. historical/scoped catalogues), other text is deliberately adversarial.
const adversarial=new Set(['','unknown original','__proto__','constructor']);
for(const [slot,originals] of domains){
  const tests=new Set([...originals,...adversarial,...[...originals].map(s=>s+' changed')]);
  for(const original of tests)for(const hash of hashes)for(const lang of languages){
    eq(hash,lang,slot,original);domainComparisons++;
    if(actionSlots.has(slot))actionComparisons++;
  }
}
// Explicit negative and cross-edition domains for every new exact pair.
let stage52Checks=0;
for(const [slot,e] of Object.entries(ledger.entries)){
  for(const original of [e.original,e.before,e.ru,e.original+' changed','',...adversarial])
    for(const hash of hashes)for(const lang of languages){eq(hash,lang,slot,original);stage52Checks++;}
}
for(const [slot,e] of presentations)for(const original of [e.original,e.ru,e.original+' changed','',...adversarial])for(const hash of hashes)for(const lang of languages){
  eq(hash,lang,slot,original);presentationComparisons++;
}
// Three overlapping histories must preserve the reviewed intermediate transition,
// not merely the last label. All five immutable tables remain executable.
const overlap=[...domains.keys()].filter(slot=>stageSlots.filter(s=>s.includes(slot)).length>1).sort();
assert.deepEqual(overlap,[
  'nav/link/Settings/x:Encryption/EncryptionStorage',
  'nav/link/Settings/x:MtaInboundThrottle',
  'nav/link/Settings/x:MtaOutboundThrottle'
]);
for(const slot of overlap){
  const e=effective.entries[slot];
  for(const h of effective.scopes[e.scope]){
    const stages=['stage49SchemaText','stage50SchemaText','stage50SecondSchemaText','stage50ThirdSchemaText','stage50FourthSchemaText','schemaText'];
    const values=stages.map(fn=>oracle[fn](h,'ru',slot,e.original));
    assert.equal(values[0],e.before);assert.equal(values.at(-1),e.ru);
    assert.equal(new Set(values).size,3);
    eq(h,'ru',slot,e.original);
  }
}
// Independently exercise the lookup's prior-value, scope and original guards
// by tampering only the in-memory effective data, not source/catalogue files.
for(const field of ['before','original','scope']){
  const broken=structuredClone(effective);
  for(const entry of Object.values(broken.entries))entry[field]=field==='scope'?-1:'__wrong_guard__';
  const rejected=loadStage50Runtime(root,reference,broken);
  for(const [slot,e] of Object.entries(effective.entries))for(const h of effective.scopes[e.scope]){
    assert.equal(rejected.schemaText(h,'ru',slot,e.original),oracle.stage49SchemaText(h,'ru',slot,e.original),'Guard '+field+': '+slot);
    guardChecks++;
  }
}
// The historical path stays outside production and no previous stage is called
// by the production resolver; all runtime imports are explicitly mapped above.
const source=fs.readFileSync('src/i18n/webuiRuSchemaText.ts','utf8');
assert.ok(!source.includes('stage50Oracle')&&!source.includes('scripts/')&&!source.includes('stage50SecondSchemaText')&&!source.includes('stage50FourthSchemaText'));
const summary={baseline:'2beb8727d1279e5da325fe86dd2269cf2813faa9',oracleSha256:digest(fs.readFileSync(oraclePath)),effectiveSha256:digest(actual),slots:Object.keys(effective.entries).length,records:249,stage52:effective.meta.reviewedEditorial,stage54:effective.meta.directoryEditorial,menu:effective.meta.menuEditorial,metricsGateway:effective.meta.metricsGatewayEditorial,stage55:effective.meta.stage55Editorial,stage52Checks,scopes:effective.scopes,overlap,bindingCount,bindingComparisons,domainComparisons,actionComparisons,presentationComparisons,guardChecks,limits:'Display/source/synthetic equivalence on pinned schemas; no browser, server, ACL, JMAP, traffic or deployment proof.'};
fs.mkdirSync('.artifacts/webuiRu-stage50-equivalence',{recursive:true});
fs.writeFileSync('.artifacts/webuiRu-stage50-equivalence/summary.json',json(summary));
console.log('PASS effective catalogue / exact Stage50 history and Stage52 editorial delta: '+JSON.stringify(summary));
