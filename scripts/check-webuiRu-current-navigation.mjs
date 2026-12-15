// Run the actual navigation adapter against both pinned current server layouts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sourceModule,readJson} from './lib/locale-source.mjs';
import {next,labels} from './check-webuiRu-current-migration-preflight.mjs';

const root=new URL('../',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,root),'utf8');
const load=(name,imports={})=>sourceModule(read(name),name,imports);
const flat=load('src/i18n/webuiRuFlatResolver.ts');
const resolver=flat.createFlatResolver(readJson(read('.artifacts/webuiRu-current-migration/catalog.editorial-candidate.json'),'current catalogue'));
const tree=load('src/components/layout/navTree.ts');
const nav=load('src/components/layout/webuiRuNavPresentation.ts',{'@/i18n/webuiRuFlatResolver':flat});
const transform=(layout,nodes,hash)=>nav.webuiRuNavPresentation(layout,nodes,hash);
const storage=nodes=>nodes.find(n=>n.displaySlot==='nav/container/Settings/Storage');
const rawStorage=layout=>layout.items.find(n=>n.container?.name==='Storage').container;
const leafList=nodes=>Array.from(nodes).flatMap(n=>n.kind==='link'?[n]:leafList(n.children));
const allNodes=nodes=>Array.from(nodes).flatMap(n=>n.kind==='link'?[n]:[n,...allNodes(n.children)]);
const identity=(layout,nodes)=>leafList(nodes).map(n=>JSON.stringify([n.viewName,n.icon??null,tree.viewPath(layout.name,n.viewName)])).sort();
const result=[];
for(let i=0;i<next.length;i++){
  const {data,schemaHash}=next[i],edition=flat.schemaEdition(schemaHash),other=next[1-i].schemaHash;
  let layouts=0,leaves=0,presentationLabels=0,negative=0;
  for(const layout of data.layouts){
    const before=JSON.stringify(layout),nodes=tree.layoutNavNodes(layout),snapshot=JSON.stringify(nodes);
    const changed=transform(layout,nodes,schemaHash);
    assert.deepEqual(identity(layout,changed),identity(layout,nodes),layout.name);
    assert.equal(JSON.stringify(layout),before,'Raw layout mutated');
    assert.equal(JSON.stringify(nodes),snapshot,'Input nodes mutated');
    for(const node of allNodes(changed)){
      if(!node.displaySlot.startsWith('webuiRu.'))continue;
      const label=labels[node.displaySlot];
      assert.ok(label,node.displaySlot);
      assert.equal(label.original,node.name,node.displaySlot);
      assert.equal(resolver.schemaText(schemaHash,'ru',node.displaySlot,node.name),label.ru,node.displaySlot);
      assert.equal(resolver.schemaText(schemaHash,'en',node.displaySlot,node.name),node.name,node.displaySlot);
      presentationLabels++;
    }
    for(const hash of [null,'unknown','oLqEFcJg7RaPAj9d1ZE1xTSXbBw2j9hxPXMmvoLUPyw','EcVM8mQ6kU75IP847jlrU1pKJ9pjMOocOTjbemNR9J4']){
      assert.equal(transform(layout,nodes,hash),nodes);negative++;
    }
    layouts++;leaves+=leafList(nodes).length;
  }
  const layout=data.layouts.find(l=>l.name==='Settings');
  assert.ok(layout);
  const nodes=tree.layoutNavNodes(layout),before=storage(nodes),after=storage(transform(layout,nodes,schemaHash));
  assert.ok(before&&after);
  assert.notEqual(after,before,'Storage presentation must be restored');
  const group=after.children.find(n=>n.displaySlot==='webuiRu.dataStoreNav.root');
  assert.ok(group&&group.kind==='container');
  assert.equal(group.children.length,2);
  assert.equal(group.children[0].viewName,'x:DataStore');
  assert.equal(group.children[1].viewName,'x:DataRetention/DataBackup');
  assert.equal(resolver.schemaText(schemaHash,'ru',group.displaySlot,group.name),'Хранилище данных');
  assert.equal(resolver.schemaText(schemaHash,'ru',group.children[0].displaySlot,group.children[0].name),'Основные настройки');
  assert.equal(resolver.schemaText(schemaHash,'ru',group.children[1].displaySlot,group.children[1].name),'Резервирование');
  const retention=after.children.find(n=>n.displaySlot==='nav/container/Settings/Storage/Data Retention');
  assert.ok(retention&&retention.kind==='container');
  assert.ok(!leafList(retention.children).some(n=>n.viewName==='x:DataRetention/DataBackup'));
  assert.equal(leafList(after.children).filter(n=>n.viewName==='x:DataRetention/DataBackup').length,1);
  const route=tree.viewPath('Settings','x:DataRetention/DataBackup');
  assert.equal(tree.activeViewName([after],route,'Settings'),'x:DataRetention/DataBackup');
  assert.equal(storage(transform(layout,nodes,other)),before,'Other edition must fail closed');negative++;
  for(const mutate of [
    raw=>{raw.icon='changed';},
    raw=>{raw.items.reverse();},
    raw=>{raw.items[0].name+=' changed';},
    raw=>{raw.items.push({...raw.items[0]});},
    raw=>{raw.items.find(n=>n.type==='container'&&n.name==='Data Retention').items[2].viewName+='Changed';},
    raw=>{raw.items[0].extra='unexpected';},
  ]){
    const copy=structuredClone(layout);mutate(rawStorage(copy));
    const rawNodes=tree.layoutNavNodes(copy);
    assert.equal(storage(transform(copy,rawNodes,schemaHash)),storage(rawNodes),'Changed raw Storage tree must remain untouched');
    negative++;
  }
  const changedNodes=JSON.parse(JSON.stringify(nodes));
  storage(changedNodes).children[0].viewName+='Changed';
  assert.equal(storage(transform(layout,changedNodes,schemaHash)),storage(changedNodes),'Changed presentation tree must remain untouched');
  negative++;
  result.push({edition,layouts,leaves,presentationLabels,negative,backupRoute:route});
}
const report={status:'CURRENT_NAVIGATION_CANDIDATE',result,scope:'Actual layout transformation and raw leaf/route identity; not live ACL, browser or server acceptance'};
fs.writeFileSync(new URL('.artifacts/webuiRu-current-migration/navigation-summary.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
