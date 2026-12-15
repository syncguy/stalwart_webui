// Exercise the actual proposed TypeScript resolver against independently assembled
// per-edition expectations, not the generator's own lookup implementation.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {readJson,sourceModule} from './lib/locale-source.mjs';
import {oldMaps,newMaps,maps,next,labels} from './check-webuiRu-current-migration-preflight.mjs';

const root=new URL('../',import.meta.url);
const dir=new URL('.artifacts/webuiRu-current-migration/',root);
const data=new URL('scripts/data/',root);
const read=(name,base=root)=>fs.readFileSync(new URL(name,base),'utf8');
const json=(name,base=root)=>readJson(read(name,base),name);
const digest=s=>createHash('sha256').update(s).digest('hex');
const catalogText=read('catalog.editorial-candidate.json',dir);
const report=json('editorial-summary.json',dir);
assert.equal(digest(catalogText),report.reviewedCatalogSha256);
assert.equal(report.remainingBindings,0);
const catalog=readJson(catalogText,'flat catalogue');
const mod=sourceModule(read('src/i18n/webuiRuFlatResolver.ts'),'webuiRuFlatResolver.ts');
const materialized=read('src/i18n/schema/webuiRu-current.json');
assert.equal(digest(materialized),report.reviewedCatalogSha256,'Committed catalogue must equal independently generated catalogue');
assert.equal(materialized,catalogText);
const resolver=sourceModule(read('src/i18n/webuiRuCurrentText.ts'),'webuiRuCurrentText.ts',{
  './schema/webuiRu-current.json':readJson(materialized,'committed catalogue'),
  './webuiRuFlatResolver':mod,
});
const identity=sourceModule(read('src/i18n/schemaIdentity.ts'),'schemaIdentity.ts');
for(const h of Object.values(catalog.hashes)){
  assert.equal(identity.extractSchemaHash('https://mail.example/api/schema/'+h,'https://mail.example'),h);
  for(const url of ['https://other.example/api/schema/'+h,'https://mail.example/api/schema/'+h+'/extra','https://mail.example/api/schema','invalid'])
    assert.equal(identity.extractSchemaHash(url,'https://mail.example'),null,url);
}
const options=sourceModule(read('src/i18n/schemaOptionLabels.ts'),'historical-options.ts');
const permission=sourceModule(read('src/i18n/schemaPermissionText.ts'),'historical-permission.ts',{
  './schema/permission_ru.json':json('src/i18n/schema/permission_ru.json'),
});
let postprocessingChecks=0;
for(const edition of ['ee','oss']){
  for(const [slot,tuple] of Object.entries({...catalog.both,...catalog[edition]})){
    const m=/^enum\/(Permission|HeaderProtection|StorageQuota|TenantStorageQuota)\/([^/]+)\/label$/.exec(slot);
    if(!m)continue;
    const label=resolver.schemaText(catalog.hashes[edition],'ru',slot,tuple[0]);
    const previous=m[1]==='Permission'?permission.permissionDisplayLabel(m[2],label)
      :m[1]==='HeaderProtection'?options.headerProtectionOptionLabel(label):options.quotaOptionLabel(label);
    assert.equal(label,previous,'Removing legacy postprocessing changes display: '+slot);
    postprocessingChecks++;
  }
}

const editions=['ee','oss'];
const byEdition=editions.map(()=>new Map());
for(const file of fs.readdirSync(data).filter(n=>/^webuiRu-current-review-\d+\.json$/.test(n)).sort()){
  for(const entry of json(file,data).entries){
    for(const edition of entry.editions){
      const dest=byEdition[editions.indexOf(edition)];
      assert.ok(!dest.has(entry.slot),entry.slot);
      dest.set(entry.slot,entry.action===undefined?[entry.original,entry.ru]:[entry.original,entry.ru,entry.action]);
    }
  }
}
const corrections=json('webuiRu-current-astra-033.json',data);
assert.equal(corrections.review,'webui-ru-schema-review-033');
assert.equal(corrections.entries.length,15);
const headingCorrections=new Map();
for(const {slot,before,after} of corrections.entries){
  assert.ok(/^form\/x:[^/]+\/section\/section-\d+$/.test(slot)&&!headingCorrections.has(slot),slot);
  assert.equal(before.length,2);assert.equal(after.length,2);
  assert.equal(before[0],before[1]);assert.equal(after[0],before[0]);assert.notEqual(after[1],before[1]);
  headingCorrections.set(slot,{before,after});
}
let exact=0,edited=0,presentation=0,positive=0,negative=0,crossEdition=0,removed=0;
const expectedMaps=editions.map((_,i)=>{
  const dest=new Map();
  for(const [slot,row] of newMaps[i]){
    const prior=oldMaps[i].get(slot);
    const tuple=prior?.original===row.original?maps[i].get(slot):byEdition[i].get(slot);
    assert.ok(tuple&&tuple[0]===row.original,slot);
    if(prior?.original===row.original)exact++;else edited++;
    const correction=headingCorrections.get(slot);
    if(correction)assert.deepEqual(tuple,correction.before,slot);
    dest.set(slot,correction?.after??tuple);
  }
  for(const slot of Object.keys(labels)){assert.ok(!dest.has(slot));dest.set(slot,maps[i].get(slot));presentation++;}
  return dest;
});
assert.equal(exact,23641);
assert.equal(edited,4368);
assert.equal(presentation,74);
assert.equal(mod.schemaEdition(null),null);
assert.equal(mod.schemaEdition('constructor'),null);
assert.equal(mod.schemaEdition('toString'),null);
for(let i=0;i<2;i++){
  const hash=next[i].schemaHash,other=next[1-i].schemaHash,edition=editions[i];
  assert.equal(mod.schemaEdition(hash),edition);
  assert.equal(resolver.canTranslateSchema(hash,'ru-RU'),true);
  assert.equal(resolver.canTranslateSchema(hash,'en'),false);
  const entries=new Map([...Object.entries(catalog.both),...Object.entries(catalog[edition])]);
  assert.equal(entries.size,expectedMaps[i].size);
  const fallback=(h,l,s,o)=>{
    assert.equal(resolver.schemaText(h,l,s,o),o,s);
    assert.equal(resolver.schemaActionName(h,l,s,o),l==='en'?o:null,s);
    negative+=2;
  };
  for(const [slot,tuple] of expectedMaps[i]){
    const [original,ru,action]=tuple;
    assert.deepEqual(entries.get(slot),tuple,slot);
    for(const lang of ['ru','ru-RU','RU_ru']){
      assert.equal(resolver.schemaText(hash,lang,slot,original),ru,slot);
      assert.equal(resolver.schemaActionName(hash,lang,slot,original),action??null,slot);
      positive+=2;
    }
    fallback(hash,'ru',slot,original+' [different original]');
    fallback(hash,'ru',slot+' [different slot]',original);
    fallback(null,'ru',slot,original);
    fallback(hash+'x','ru',slot,original);
    fallback(hash,'en',slot,original);
    const otherTuple=expectedMaps[1-i].get(slot);
    if(otherTuple?.[0]!==original){fallback(other,'ru',slot,original);crossEdition++;}
  }
  for(const [slot,prior] of oldMaps[i]){
    if(newMaps[i].get(slot)?.original!==prior.original){fallback(hash,'ru',slot,prior.original);removed++;}
  }
  for(const slot of ['__proto__','constructor','toString','hasOwnProperty'])fallback(hash,'ru',slot,'prototype');
}
assert.throws(()=>mod.createFlatResolver({...catalog,hashes:{...catalog.hashes,ee:catalog.hashes.oss}}),/identity/);
assert.throws(()=>mod.createFlatResolver({...catalog,both:{...catalog.both,broken:['x']}}),/entry/);
assert.throws(()=>mod.createFlatResolver({...catalog,ee:{...catalog.ee,...Object.fromEntries(Object.entries(catalog.both).slice(0,1))}}),/Overlapping/);
const fixture={format:1,hashes:catalog.hashes,both:{},ee:{sample:['English','Русский','Форма']},oss:{}};
const isolated=mod.createFlatResolver(fixture);
fixture.ee.sample[1]='modified';
assert.equal(isolated.schemaText(catalog.hashes.ee,'ru','sample','English'),'Русский');
assert.equal(isolated.schemaActionName(catalog.hashes.oss,'ru','sample','English'),null);

const queue=json('exact-review-queue.json',dir);
assert.equal(queue.sourceLedgerSha256,json('summary.json',dir).ledgerSha256);
assert.equal(queue.entries.length,4101);
const categoryCounts=Object.create(null), reasons=Object.create(null), unique=new Set();
for(const row of queue.entries){
  const i=editions.indexOf(row.edition);
  assert.ok(i>=0);
  const id=JSON.stringify([row.edition,row.slot,row.original]);
  assert.ok(!unique.has(id),id);unique.add(id);
  assert.deepEqual(headingCorrections.get(row.slot)?.before??expectedMaps[i].get(row.slot),row.candidate,id);
  const category=row.category??'local-presentation';
  categoryCounts[category]=(categoryCounts[category]??0)+1;
  for(const reason of [row.status,row.pointerChanged?'POINTER_CHANGED':null,row.roleChanged?'ROLE_CHANGED':null].filter(Boolean)){
    reasons[reason]=(reasons[reason]??0)+1;
  }
}
assert.equal(digest(read('exact-review-queue.json',dir)),'c745771b92969eff655bbbcf260b3bbf74e5a9424a49d4bc65b4179320c6eef1','Astra 033 reviewed baseline queue changed');
const result={status:'CURRENT_DISPATCHER_CANDIDATE_ACTIVE',postprocessingChecks,catalogSha256:digest(catalogText),exact,edited,presentation,positive,negative,crossEdition,removed,astra033HeadingCorrections:headingCorrections.size,exactReview:{status:'BASELINE_REVIEWED_ASTRA_033',bindings:queue.entries.length,categoryCounts,reasons}};
fs.writeFileSync(new URL('flat-resolver-summary.json',dir),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
