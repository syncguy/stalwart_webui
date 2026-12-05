// Verified local SMTP gateway schema delta, no network and no packaging.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import ts from 'typescript';
import {collectPairs, historicalPins, webuiRuPins} from './check-webuiRu-stage49-pins.mjs';
import {loadWebuiRuStage53Pins} from './lib/webuiRu-stage53-pins.mjs';
import {loadWebuiRuStage56Pins} from './lib/webuiRu-stage56-pins.mjs';
import {loadStage50Runtime,loadStage50Reference} from './lib/webuiRu-stage50-effective.mjs';
import {readJson,sourceModule,at} from './lib/locale-source.mjs';
import {textSafe} from './lib/locale-planner.mjs';

const root=path.resolve(import.meta.dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const json=p=>readJson(read(p),p);
const manifest=json('scripts/data/webuiRu-gateway-schema-manifest.json');
const delta=json('src/i18n/schema/webuiRu-1.2.3-gateway.json');
const source='syncguy/stalwart@win2008r2-smtp-greet:cfdd94fcf3836900520537f1b640768530860359';
assert.equal(manifest.source,source);
assert.equal(delta.meta.source,source);
assert.equal(manifest.version,'1.2.3');
assert.equal(delta.meta.serverVersion,'1.2.3');
assert.equal(manifest.variant,'gateway');
assert.equal(delta.meta.variant,'gateway');
assert.deepEqual(manifest.schemas.map(p=>[p.edition,p.blobSha]),[
  ['enterprise','d8efc286a366ad2c80e2cb8f7fef0606b577f0fd'],
  ['oss','4ff11d2b79c71e7aed205bf895b6a06f5856f33f'],
]);
const pins=manifest.schemas.map(p=>{
  const encoded=read(p.fixture).trim(),gz=Buffer.from(encoded,'base64');
  assert.equal(gz.toString('base64'),encoded);
  assert.equal(gz.length,p.size);
  assert.equal(createHash('sha1').update('blob '+gz.length+'\0').update(gz).digest('hex'),p.blobSha);
  assert.equal(createHash('sha256').update(gz).digest('hex'),p.sha256Gzip);
  assert.equal(createHash('sha256').update(gz).digest('base64url'),p.schemaHash);
  const bytes=gunzipSync(gz);
  assert.equal(bytes.length,p.jsonSize);
  return {...p,data:readJson(bytes.toString('utf8'),p.file)};
});
const prior=loadWebuiRuStage56Pins(), old=[...historicalPins,...webuiRuPins,...loadWebuiRuStage53Pins(),...prior];
const hashes=pins.map(p=>p.schemaHash);
assert.equal(new Set([...old,...pins].map(p=>p.schemaHash)).size,10);
assert.deepEqual(delta.meta.baseHashes,Object.fromEntries(pins.map(p=>[p.schemaHash,p.baseHash])));
const runtime=loadStage50Runtime(root,loadStage50Reference(root));
const languages=['ru','ru-RU','RU_ru','en','de'];
let inherited=0,newBindings=0,withdrawn=0,languageChecks=0,guardChecks=0;
const addedPairs=new Map(),removedPairs=new Map();
const scope=(map,k,h)=>{const a=map.get(k)??[];a.push(h);map.set(k,a);};
const view='x:SpamSettings';
for(const pin of pins){
  const base=prior.find(p=>p.edition===pin.edition),h=pin.schemaHash;
  assert.equal(base.schemaHash,pin.baseHash);
  const before=collectPairs([base]),after=collectPairs([pin]);
  assert.equal(after.size,before.size+2);
  for(const lang of languages)assert.equal(runtime.canTranslateSchema(h,lang),lang!=='en'&&lang!=='de');
  for(const [k,r] of after){
    const fresh=!before.has(k),entry=delta.entries[r.slot];
    if(fresh){
      assert.ok(entry&&entry.original===r.original&&entry.hashes.includes(h),r.slot);
      assert.ok(textSafe(r.original,entry.ru)&&/[А-Яа-яЁё]/u.test(entry.ru),r.slot);
      scope(addedPairs,k,h);newBindings+=r.locations.length;
    }else inherited+=r.locations.length;
    for(const b of r.locations)assert.equal(at(pin.data,b.sourcePointer),r.original);
    for(const lang of languages){
      const ru=lang!=='en'&&lang!=='de';
      const expected=ru?(fresh?entry.ru:runtime.schemaText(base.schemaHash,lang,r.slot,r.original)):r.original;
      assert.equal(runtime.schemaText(h,lang,r.slot,r.original),expected,r.slot+' '+lang);
      if(!fresh)assert.equal(runtime.schemaActionName(h,lang,r.slot,r.original),runtime.schemaActionName(base.schemaHash,lang,r.slot,r.original),r.slot);
      languageChecks+=r.locations.length;
    }
    assert.equal(runtime.schemaText('unknown','ru',r.slot,r.original),r.original);
  }
  for(const [k,r] of before)if(!after.has(k)){
    assert.equal(runtime.schemaText(h,'ru',r.slot,r.original),r.original);
    assert.equal(runtime.schemaActionName(h,'ru',r.slot,r.original),null);
    scope(removedPairs,k,h);withdrawn+=r.locations.length;
  }
  const beforeData=structuredClone(base.data),afterData=structuredClone(pin.data);
  const f=afterData.fields[view];
  assert.equal(f.defaults.enable,false);
  assert.ok(!Object.hasOwn(f.defaults,'spamFilterRulesUrl'));
  assert.ok(!Object.hasOwn(f.defaults,'greylistRetryAfter'));
  assert.deepEqual(f.properties.greylistRetryAfter.type,{type:'number',format:'duration',nullable:true});
  assert.equal(f.properties.greylistRetryAfter.update,'mutable');
  assert.deepEqual(afterData.forms[view].sections.find(s=>s.title==='Greylisting').fields.map(x=>x.name),['greylistFor','greylistRetryAfter']);
  for(const d of [beforeData,afterData]){delete d.fields[view];delete d.forms[view];}
  assert.deepEqual(beforeData,afterData,'Unexpected changes beyond SpamSettings');
}
assert.equal(addedPairs.size,4);assert.equal(removedPairs.size,2);
assert.equal(Object.keys(delta.entries).length,4);assert.equal(Object.keys(delta.removed).length,2);
for(const [slot,e] of Object.entries(delta.entries)){
  assert.deepEqual([...e.hashes].sort(),[...addedPairs.get(slot+'\0'+e.original)].sort());
  for(const h of [...old.map(p=>p.schemaHash),...hashes,'unknown',null,'__proto__']){
    assert.equal(runtime.schemaText(h,'ru',slot,e.original),e.hashes.includes(h)?e.ru:e.original,slot);
    assert.equal(runtime.schemaText(h,'ru',slot,e.original+' __unreviewed__'),e.original+' __unreviewed__',slot);
    assert.equal(runtime.schemaText(h,'en',slot,e.original),e.original,slot);
    guardChecks+=3;
  }
}
for(const [slot,e] of Object.entries(delta.removed))
  assert.deepEqual([...e.hashes].sort(),[...removedPairs.get(slot+'\0'+e.original)].sort());

// Execute production form resolver, duration conversion, widget selector and
// JMAP patch against the pinned singleton schema. Only widget UI components
// are inert test doubles; no server, real user data or browser is involved.
const mod=(p,imports={})=>sourceModule(read(p),p,imports);
const utils=mod('src/lib/jmapUtils.ts'),resolver=mod('src/lib/schemaResolver.ts');
const embedded=mod('src/lib/embeddedSchema.ts',{'@/lib/jmapUtils':utils});
const fieldRules=mod('src/lib/fieldRules.ts',{'@/lib/jmapUtils':utils});
const local=mod('src/lib/localDateTime.ts');
const weekly=mod('src/lib/weeklySchedule.ts',{'@/lib/localDateTime':local,'@/lib/embeddedSchema':embedded});
const registryFile='src/extensions/widgets.ts';
const registrySource=read(registryFile);
const ast=ts.createSourceFile(registryFile,registrySource,ts.ScriptTarget.Latest,true);
const imports={};
for(const statement of ast.statements){
  if(!ts.isImportDeclaration(statement)||statement.importClause?.isTypeOnly)continue;
  const clause=statement.importClause;
  if(!clause)continue;
  const stub={};
  if(clause.name)stub.default=()=>null;
  if(clause.namedBindings&&ts.isNamedImports(clause.namedBindings))
    for(const x of clause.namedBindings.elements)if(!x.isTypeOnly)stub[(x.propertyName??x.name).text]=()=>null;
  imports[statement.moduleSpecifier.text]=stub;
}
const widgets=mod(registryFile,imports);
const form=mod('src/components/forms/formLogic.ts',{
  '@/lib/jmapPatch':mod('src/lib/jmapPatch.ts'),'@/lib/schemaResolver':resolver,
  '@/lib/jmapUtils':utils,'@/lib/embeddedSchema':embedded,'@/lib/fieldRules':fieldRules,
  '@/lib/localDateTime':local,'@/lib/weeklySchedule':weekly,'@/extensions/widgets':widgets,
});
const duration=mod('src/lib/durationFormat.ts');
const plain=value=>JSON.parse(JSON.stringify(value));
let editChecks=0;
for(const pin of pins){
  const resolved={object:resolver.resolveObject(pin.data,view),resolvedSchema:resolver.resolveSchema(pin.data,view)};
  assert.equal(resolved.object.objectType.type,'singleton');
  const fields=resolved.resolvedSchema.fields;
  const formData=resolver.resolveForm(pin.data,view,view,view);
  const sections=form.buildSections(formData,fields,'edit');
  const field=sections.flatMap(s=>s.fields).find(r=>r.formField.name==='greylistRetryAfter').field;
  assert.equal(widgets.widgetKey(field.type),'number:duration');
  assert.equal(form.requiredMarker(field,false),'optional');
  assert.equal(form.requiredMarker(field,true),null);
  assert.ok(form.collectFetchProperties(pin.data,resolved,view).includes('greylistRetryAfter'));
  const original={id:'singleton',enable:false,greylistFor:86400000,greylistRetryAfter:null};
  for(const [amount,unit,ms] of [[40,'s',40000],[60,'min',3600000],[8,'h',28800000]]){
    const value=duration.humanToMs(amount,unit);
    assert.equal(value,ms);
    assert.equal(duration.humanToMs(...Object.values(duration.msToHuman(ms))),ms);
    const modified={...original,greylistRetryAfter:value};
    const patch=plain(form.buildUpdatePatch(original,modified,fields));
    assert.deepEqual(patch,{greylistRetryAfter:ms});
    assert.deepEqual(plain(form.buildUpdatePatch(modified,original,fields)),{greylistRetryAfter:null});
    assert.deepEqual(plain(form.buildUpdatePatch(modified,modified,fields)),{});
    editChecks++;
  }
}
console.log('PASS gateway schema/translation/form contracts: '+JSON.stringify({source,editions:pins.length,knownHashes:10,uniquePairs:collectPairs(pins).size,addedPairs:addedPairs.size,removedPairs:removedPairs.size,inheritedBindings:inherited,newBindings,withdrawnBindings:withdrawn,languageChecks,guardChecks,editChecks}));
