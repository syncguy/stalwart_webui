// Stage51A: exact Stage50 ledger -> deterministic effective display catalogue.
// The accepted original resolver is read only by offline tooling, never by src.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { sourceModule, digest, compare, readJson, registry, json } from './locale-source.mjs';

export const oraclePath = 'scripts/data/webuiRu-stage50-oracle.ts.txt';
export const effectivePath = 'src/i18n/schema/webuiRu-stage50-effective.json';
const oracleDigest = '96ff393511d32dd1a4981b89af6b9b8ade29ed88c9ed1fc5d51b8f292c149173';
// Refactoring proof is tied to the exact reviewed Stage49 base, not just the
// Stage50 oracle. A changed version/catalogue requires a new reviewed pin.
const baseDigests = {
  'src/i18n/schemaText.ts':'f63a410927d0a47c86965a83e5314fe0829387dadb52c389f3d102bd70282804',
  'src/i18n/schema/ru.json':'2e854c73f7146577b895738097709a9f22cf03b0d276d070890d94e4167342b6',
  'src/i18n/schema/webuiRu-1.2.json':'4dfd84bdf77fcbab0767f3ee5fbfe8fd822d03cd64987b853a1eb5fa442ca42b',
  'src/i18n/schema/webuiRu-permission-1.2.json':'3e0bb1cad42ecffa16709f4558dd5e262c2f5b1a2e08c92b7ec650ca4c7a19e2',
};

export const stage50Layers = ['webuiRuStage50Editorial','webuiRuStage50Editorial2','webuiRuStage50Editorial3','webuiRuStage50Editorial4','webuiRuStage50Editorial5'];
export const presentationLayers = ['webuiRuSieveNavLabels','webuiRuEncryptionNavLabels','webuiRuFifthPresentationLabels'];

export function loadStage50Reference(root) {
  const read = p => fs.readFileSync(path.join(root,p),'utf8');
  const parse = p => readJson(read(p),p);
  for(const [p,h] of Object.entries(baseDigests)) assert.equal(digest(read(p)),h,'Reviewed base drift: '+p);
  const source = read(oraclePath);
  assert.equal(digest(source),oracleDigest,'Stage50 accepted oracle changed; reopen review');
  const historicalText = read('src/i18n/schemaText.ts');
  const historicalCatalog = parse('src/i18n/schema/ru.json');
  const historical = sourceModule(historicalText,'schemaText.ts',{'./schema/ru.json':historicalCatalog});
  const delta = parse('src/i18n/schema/webuiRu-1.2.json');
  const permission = parse('src/i18n/schema/webuiRu-permission-1.2.json');
  const imports = {'./schemaText':historical,'./schema/webuiRu-1.2.json':delta,'./schema/webuiRu-permission-1.2.json':permission};
  const oracle = sourceModule(source,oraclePath,imports);
  return {oracle,source,historicalText,historicalCatalog,delta,permission,imports};
}

export function loadStage50Runtime(root, reference, effective = null, baseOverrides = {}) {
  const read = p => fs.readFileSync(path.join(root,p),'utf8');
  const presentation = sourceModule(read('src/i18n/webuiRuPresentationText.ts'),'webuiRuPresentationText.ts');
  return sourceModule(read('src/i18n/webuiRuSchemaText.ts'),'webuiRuSchemaText.ts',{
    ...reference.imports,...baseOverrides,
    './schema/webuiRu-stage50-effective.json':effective ?? readJson(read(effectivePath),effectivePath),
    './schema/webuiRu-1.2.2.json':readJson(read('src/i18n/schema/webuiRu-1.2.2.json'),'src/i18n/schema/webuiRu-1.2.2.json'),
    './schema/webuiRu-1.2.3.json':readJson(read('src/i18n/schema/webuiRu-1.2.3.json'),'src/i18n/schema/webuiRu-1.2.3.json'),
    './schema/webuiRu-1.2.3-gateway.json':readJson(read('src/i18n/schema/webuiRu-1.2.3-gateway.json'),'src/i18n/schema/webuiRu-1.2.3-gateway.json'),
    './webuiRuPresentationText':presentation,
  });
}

// Exact finite candidate originals: base catalogues (including scoped entries),
// version additions, pinned census, and explicit guard originals. The first
// Stage50 layer tests prior != original and equality to its reviewed RU before;
// only the base resolver can translate an arbitrary original there. Its
// task/index fallback is confined to fixed prefixes, and its finite keys are
// included as well. Later layers explicitly test the original. No wildcard
// translations are inferred from the pinned census or an unknown hash.
export function stage50Domains(reference, pairMaps) {
  const {oracle,historicalCatalog,delta,permission,historicalText,source} = reference;
  const domains = new Map();
  const stageSlots = stage50Layers.map(name => Object.keys(oracle[name]));
  assert.deepEqual(stageSlots.map(keys=>keys.length),[49,96,27,9,68]);
  for (const keys of stageSlots) for (const slot of keys) domains.set(slot,new Set());
  assert.equal(domains.size,246);
  const add = (slot,original) => { if(typeof original==='string') domains.get(slot)?.add(original); };
  for(const catalog of [historicalCatalog,delta,permission]) {
    for(const [slot,entry] of Object.entries(catalog.entries)) add(slot,entry.original);
    for(const entry of catalog.scopedEntries??[]) add(entry.slot,entry.original);
  }
  for(const pairs of pairMaps) for(const row of pairs.values()) add(row.slot,row.original);
  for(const name of stage50Layers)for(const [slot,entry] of Object.entries(oracle[name])) {
    add(slot,entry.original);
    add(slot,entry.before); // also test Russian strings supplied as source originals
    add(slot,entry.ru);
  }
  for(const slot of stageSlots[0]){
    const labels = slot.startsWith('list/x:IndexQueueStatus/column/') ? 'indexingColumnLabels'
      : /^(form|field|variant)\/x:Task/.test(slot) ? 'taskDisplayLabels' : null;
    if(labels) for(const original of Object.keys(registry(historicalText,'schemaText.ts',labels))) add(slot,original);
    // Inherited fallback dispatch is unchanged in src; the reviewed oracle never
    // applies a first-layer edit without a translation of the base original.
  }
  const presentations = new Map();
  for(const name of presentationLayers) for(const [slot,entry] of Object.entries(oracle[name])) {
    assert.ok(!domains.has(slot)&&!presentations.has(slot),'Presentation slot overlap: '+slot);
    presentations.set(slot,entry);
  }
  const actionSlots = new Set([
    'list/x:NetworkListener/singular','list/x:MtaConnectionStrategy/singular',
    ...Object.keys(registry(source,oraclePath,'webuiRuStage50Action2')),
    ...Object.keys(registry(source,oraclePath,'webuiRuFifthActionForms')),
  ]);
  assert.equal(actionSlots.size,12);
  assert.equal(presentations.size,19);
  for(const slot of actionSlots)assert.ok(domains.has(slot),'Missing action guard domain '+slot);
  return {domains,stageSlots,presentations,actionSlots};
}

export function generateStage50Effective(reference, pins, pairMaps) {
  const {oracle} = reference;
  const domain = stage50Domains(reference,pairMaps);
  const hashes = pins.map(p=>p.schemaHash).sort(compare);
  assert.equal(new Set(hashes).size,4);
  const entries = Object.create(null);
  const scopes = [];
  for(const slot of [...domain.domains.keys()].sort(compare)) {
    const byValue = new Map();
    for(const original of [...domain.domains.get(slot)].sort(compare)) for(const hash of hashes) {
      assert.equal(oracle.canTranslateSchema(hash,'ru'),true);
      const before = oracle.stage49SchemaText(hash,'ru',slot,original);
      const ru = oracle.schemaText(hash,'ru',slot,original);
      if(ru===before)continue;
      assert.equal(typeof before,'string');
      assert.equal(typeof ru,'string');
      const key=JSON.stringify([original,before,ru]);
      const entry=byValue.get(key)??{original,before,ru,hashes:[]};
      entry.hashes.push(hash);
      byValue.set(key,entry);
    }
    assert.equal(byValue.size,1,'Multiple or missing effective originals/results require renewed design review: '+slot);
    const {hashes:entryHashes,...entry}=[...byValue.values()][0];
    let scope=scopes.findIndex(s=>JSON.stringify(s)===JSON.stringify(entryHashes));
    if(scope<0){scope=scopes.length;scopes.push(entryHashes);}
    entries[slot]={...entry,scope};
  }
  return {meta:{sourceOracleSha256:oracleDigest,schemaHashes:hashes,orderedRecords:249,uniqueSlots:246},scopes,entries};
}

// Stage52 is an offline, exact editorial ledger, not another runtime layer.
// Fold its approved changes into the existing guarded catalogue. Retain the
// Stage50 generator/oracle unchanged so its historical output is reproducible.
export function generateReviewedEffective(root, reference, pins, pairMaps) {
  const effective = generateStage50Effective(reference, pins, pairMaps);
  assert.equal(digest(json(effective)), 'ab04d3781ff48a97f6aba91b26de71f072c8cc25852f207fdbefbf9d9d91c91e',
    'Historical Stage50 generated output drift');
  const ledgerPath = 'scripts/data/webuiRu-stage52-recipients.json';
  const bytes = fs.readFileSync(path.join(root,ledgerPath),'utf8');
  const ledger = readJson(bytes,ledgerPath);
  assert.equal(ledger.stage,52);
  assert.equal(ledger.base,'5881d45a56fc5df18650c8293d8c751eae976cb9');
  const fold = entries => {
    let bindings = 0;
    for (const [slot,e] of Object.entries(entries)) {
      const locations = pairMaps.flatMap(p=>p.get(slot+'\0'+e.original)?.locations??[]);
      assert.equal(locations.length,e.bindings,slot);
      assert.ok(locations.length && e.ru !== e.before,slot);
      assert.equal(e.ru === e.original, e.keepOriginal === true, slot);
      const hashes = [...new Set(locations.map(b=>b.schemaHash))].sort(compare);
      const base = new Set(hashes.map(h=>reference.oracle.stage49SchemaText(h,'ru',slot,e.original)));
      assert.equal(base.size,1,slot);
      for(const h of hashes) assert.equal(reference.oracle.schemaText(h,'ru',slot,e.original),e.before,slot);
      const prior = effective.entries[slot];
      if (prior) {
        assert.equal(prior.original,e.original,slot);
        assert.equal(prior.ru,e.before,slot);
        assert.deepEqual(effective.scopes[prior.scope],hashes,slot);
      } else assert.equal([...base][0],e.before,slot);
      let scope=effective.scopes.findIndex(s=>JSON.stringify(s)===JSON.stringify(hashes));
      if(scope<0){scope=effective.scopes.length;effective.scopes.push(hashes);}
      effective.entries[slot]={original:e.original,before:[...base][0],ru:e.ru,scope};
      bindings+=locations.length;
    }
    return bindings;
  };
  const bindings = fold(ledger.entries);
  effective.entries=Object.fromEntries(Object.entries(effective.entries).sort(([a],[b])=>compare(a,b)));
  effective.meta.reviewedEditorial={stage:52,ledgerSha256:digest(bytes),slots:Object.keys(ledger.entries).length,bindings};
  effective.meta.uniqueSlots=Object.keys(effective.entries).length;
  assert.equal(digest(json(effective)), '22899ec94bdbd03e818199e22e3f9e60b19f3e6c6acc5243781075f412b332cb',
    'Historical Stage52 generated output drift');
  const directoryPath = 'scripts/data/stage54-directory-review.json';
  const directoryBytes = fs.readFileSync(path.join(root,directoryPath),'utf8');
  const directory = readJson(directoryBytes,directoryPath);
  assert.equal(directory.stage,54);
  assert.equal(directory.base,'d3d6153f518d7e8700259c38dd7fea6edf3b7d5c');
  assert.equal(Object.keys(directory.entries).length,5);
  for(const slot of Object.keys(directory.entries)) assert.ok(!Object.hasOwn(ledger.entries,slot),slot);
  const directoryBindings = fold(directory.entries);
  effective.entries=Object.fromEntries(Object.entries(effective.entries).sort(([a],[b])=>compare(a,b)));
  effective.meta.directoryEditorial={stage:54,ledgerSha256:digest(directoryBytes),slots:Object.keys(directory.entries).length,bindings:directoryBindings};
  effective.meta.uniqueSlots=Object.keys(effective.entries).length;
  assert.equal(digest(json(effective)), '8cc9bc45045f99967a8ac5e69c861b0bba287d3dd075df17de5157192e698dd5',
    'Historical Stage54 Directory generated output drift');
  const menuPath='scripts/data/stage54-menu-review.json';
  const menuBytes=fs.readFileSync(path.join(root,menuPath),'utf8');
  const menu=readJson(menuBytes,menuPath);
  assert.equal(menu.stage,54);
  assert.equal(menu.base,'31bb16a616a186c9877400e49e2c1f1749eed56d');
  assert.deepEqual(Object.keys(menu.entries).sort(),['nav/link/Management/x:ArfExternalReport','nav/link/Settings/x:Http']);
  for(const slot of Object.keys(menu.entries)) assert.ok(!Object.hasOwn(ledger.entries,slot)&&!Object.hasOwn(directory.entries,slot),slot);
  const menuBindings=fold(menu.entries);
  effective.entries=Object.fromEntries(Object.entries(effective.entries).sort(([a],[b])=>compare(a,b)));
  effective.meta.menuEditorial={stage:54,ledgerSha256:digest(menuBytes),slots:Object.keys(menu.entries).length,bindings:menuBindings};
  effective.meta.uniqueSlots=Object.keys(effective.entries).length;
  assert.equal(digest(json(effective)), '6430942b081d4219c07c86637466513fae01c48ac61982cd8d119b66738979bb',
    'Historical Stage54 HTTP/ARF generated output drift');
  const followPath='scripts/data/stage54-metrics-gateway-review.json';
  const followBytes=fs.readFileSync(path.join(root,followPath),'utf8');
  const follow=readJson(followBytes,followPath);
  assert.equal(follow.stage,54);
  assert.equal(follow.base,'ea9814b431a4ebc1754aba382c4f206b55f05a18');
  assert.deepEqual(Object.keys(follow.entries),['nav/link/Settings/x:Metrics','nav/link/Settings/x:ReportSettings']);
  for(const slot of Object.keys(follow.entries)) assert.ok(!Object.hasOwn(ledger.entries,slot)&&!Object.hasOwn(directory.entries,slot)&&!Object.hasOwn(menu.entries,slot),slot);
  assert.deepEqual(follow.presentation,{'webuiRu.encryptionNav.settings':{original:'Settings',before:'Настройки',ru:'Общие настройки'}});
  const followBindings=fold(follow.entries);
  effective.entries=Object.fromEntries(Object.entries(effective.entries).sort(([a],[b])=>compare(a,b)));
  effective.meta.metricsGatewayEditorial={stage:54,ledgerSha256:digest(followBytes),slots:Object.keys(follow.entries).length,bindings:followBindings,presentationSlots:Object.keys(follow.presentation).length};
  effective.meta.uniqueSlots=Object.keys(effective.entries).length;
  assert.equal(digest(json(effective)), '34a6725bdba4b8684e8bd6dedd76d1477d0be716861a3698abb33cb0c8a722e9',
    'Historical Stage54 generated output drift');
  const nextPath='scripts/data/stage55-editorial-review.json';
  const nextBytes=fs.readFileSync(path.join(root,nextPath),'utf8');
  const next=readJson(nextBytes,nextPath);
  assert.equal(next.stage,55);
  assert.equal(next.base,'2c499b758ab4dc14f0cf5b0a7849f456f789c9d9');
  for(const slot of Object.keys(next.entries)) assert.ok(!Object.hasOwn(effective.entries,slot),slot);
  const nextBindings=fold(next.entries);
  effective.entries=Object.fromEntries(Object.entries(effective.entries).sort(([a],[b])=>compare(a,b)));
  effective.meta.stage55Editorial={stage:55,ledgerSha256:digest(nextBytes),slots:Object.keys(next.entries).length,bindings:nextBindings};
  effective.meta.uniqueSlots=Object.keys(effective.entries).length;
  return {effective,ledger:{entries:{...ledger.entries,...directory.entries,...menu.entries,...follow.entries,...next.entries}},directory,presentation:follow.presentation};
}
