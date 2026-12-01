// Stage51B: offline synthetic payload, notices, metrics and OAuth contract.
// Actual production modules with explicit mock imports; no browser or live network.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import i18next from 'i18next';
import ts from 'typescript';
import {sourceModule, readJson} from './lib/locale-source.mjs';
import './lib/offline-guard.mjs';
const read=p=>fs.readFileSync(p,'utf8');
const mod=(p,deps={})=>sourceModule(read(p),p,deps);
const en=readJson(read('src/i18n/en.json'),'en'),ru=readJson(read('src/i18n/ru.json'),'ru');
const app=i18next.createInstance();
await app.init({lng:'ru',fallbackLng:'en',resources:{ru:{translation:ru},en:{translation:en}}});
const notices=mod('src/lib/destroyContents.ts',{'@/i18n':app});
const names={
  Mailbox:['onDestroyRemoveEmails','Every message in it is deleted too.','Все письма из удаляемых папок также будут удалены.'],
  Calendar:['onDestroyRemoveEvents','Every event in it is deleted too.','Все события из удаляемых календарей также будут удалены.'],
  AddressBook:['onDestroyRemoveContents','Every contact in it is deleted too.','Все контакты из удаляемых адресных книг также будут удалены.'],
};
const disconnected=()=>{throw new Error('Network/mutation prohibited')};
// Only import.meta.env.DEV is replaced for the VM; production jmapSetArgs is unchanged.
const file='src/services/jmap/client.ts';
const source=read(file);
assert.equal(source.match(/import\.meta\.env\.DEV/g)?.length,1);
const jmap=sourceModule(source.replace('import.meta.env.DEV','false'),file,{
  '@/stores/authStore':{useAuthStore:{getState:()=>({accounts:{active:{hasManagement:false}},activeAccountId:'active',primaryAccountId:'primary'})}},
  '@/services/api':{apiFetch:disconnected,apiFetchJson:disconnected,getApiBaseUrl:disconnected},
  '@/i18n/schemaText':{extractSchemaHash:disconnected},'@/services/errors':{},'@/lib/debug':{logJmapExchange:disconnected},
});
let payloads=0;
for(const object of [...Object.keys(names),'x:Mailbox','x:Calendar','x:AddressBook','x:Account','Email','unknown'])
for(const accountId of [undefined,'explicit'])
for(const set of [{},{destroy:[]},{create:{a:{name:'raw'}}},{update:{id:{name:'new'}}},{destroy:['ID1']},{create:{a:{name:'raw'}},update:{id:{name:'new'}},destroy:['ID1','ID2']}]) {
  const before=JSON.stringify(set);
  const expected={accountId:accountId??(object.startsWith('x:')?'primary':'active')};
  for(const k of ['create','update','destroy'])if(set[k]&&Object.keys(set[k]).length)expected[k]=set[k];
  if(set.destroy?.length&&names[object])expected[names[object][0]]=true;
  assert.deepEqual(JSON.parse(JSON.stringify(jmap.jmapSetArgs(object,set,accountId))),expected,object);
  assert.equal(JSON.stringify(set),before);payloads++;
}
let texts=0;
for(const language of ['ru','en','ru']) {
  await app.changeLanguage(language);
  for(const [name,[,english,russian]] of Object.entries(names)){
    const expected=language==='ru'?russian:english;
    assert.equal(notices.destroyContentsNotice(name),expected);
    assert.equal(notices.withDestroyContentsNotice('BASE',name),'BASE '+expected);
    assert.equal(notices.destroyContentsNotice('x:'+name),null);
    assert.equal(notices.withDestroyContentsNotice('BASE','x:'+name),'BASE');
    texts++;
  }
  assert.equal(notices.withDestroyContentsNotice('BASE','Email'),'BASE');
}
assert.equal(payloads,108);assert.equal(texts,9);
console.log('PASS Stage51B: '+payloads+' JMAP payload cases, '+texts+' notice/language cases; exact raw object IDs, no network.');
const metrics=mod('src/features/dashboard/types/metrics.ts');
const helpers=mod('src/features/dashboard/helpers.ts',{'./types/metrics':metrics,'@/lib/format':{}});
const from=new Date(0),to=new Date(4000),target={metrics:['raw']};
const sample=(kind,count,time)=>({'@type':kind,metric:'raw',count,sum:count*2,timestamp:new Date(time).toISOString()});
for(const [kind,stacked,expected] of [
  ['Counter',false,[0,3,0,5]],['Counter',true,[0,3,0,5]],
  ['Gauge',false,[null,3,null,5]],['Gauge',true,[0,3,3,5]],
  ['Histogram',false,[null,2,null,2]],['Histogram',true,[0,2,0,2]],
]) {
  const samples=[sample(kind,3,1000),sample(kind,5,3000)];
  const before=JSON.stringify(samples);
  assert.deepEqual(Array.from(helpers.chartBucketValues(target,samples,from,to,4,stacked)),expected,kind+' '+stacked);
  assert.equal(JSON.stringify(samples),before);
}
assert.deepEqual(Array.from(helpers.chartBucketValues(target,[],from,to,4,false)),[0,0,0,0]);
console.log('PASS Stage51B: actual chartBucketValues, counter zero-fill, gauge carry/null, histogram null/zero and empty series.');
// Exact authorization request parameter keys from real TS AST; no auth flow.
const oauth=ts.createSourceFile('oauth.ts',read('src/services/auth/oauth.ts'),ts.ScriptTarget.Latest,true);
let keys;
function visit(node) {
  if(ts.isNewExpression(node)&&node.expression.getText(oauth)==='URLSearchParams'&&node.arguments?.[0]&&ts.isObjectLiteralExpression(node.arguments[0])){
    const p=node.arguments[0].properties.map(x=>x.name?.getText(oauth));
    if(p.includes('code_challenge'))keys=p;
  }
  ts.forEachChild(node,visit);
}
visit(oauth);
assert.deepEqual(keys,['response_type','client_id','redirect_uri','code_challenge','code_challenge_method','state','login_hint']);
console.log('PASS Stage51B: OAuth authorization parameter contract; prompt removed, PKCE/state/login_hint retained (static only).');

// Independent date-editor regression, also exercised by the existing offline job.
await import("./check-webuiRu-dashboard-period.mjs");
