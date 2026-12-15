// Reproducible source/evidence handoff, not a build or source write.
// The text framing allows a connector that cannot read report ZIP bytes to
// verify and recover the exact tested catalogue and remaining review worklist.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import ts from 'typescript';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir=path.join(root,'.artifacts/webuiRu-current-migration');
const read=name=>fs.readFileSync(path.join(dir,name));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const report=JSON.parse(read('editorial-summary.json'));
const resolver=JSON.parse(read('flat-resolver-summary.json'));
assert.equal(report.remainingBindings,0);
assert.equal(report.reviewedCatalogSha256,resolver.catalogSha256);
const files=[
  ['exact-review','exact-review-queue.json',null],
];
const handoff=[];
for(const [id,name,expected] of files){
  const raw=read(name),hash=digest(raw);
  if(expected)assert.equal(hash,expected);
  const zipped=gzipSync(raw,{level:9});
  assert.deepEqual(gunzipSync(zipped),raw);
  const encoded=zipped.toString('base64'),chunks=encoded.match(/.{1,8000}/g);
  const meta={id,name,bytes:raw.length,sha256:hash,gzipSha256:digest(zipped),gzipBytes:zipped.length,chunks:chunks.length};
  handoff.push(meta);
  console.log('CURRENT_HANDOFF_META '+JSON.stringify(meta));
  for(const [index,chunk] of chunks.entries()) console.log('CURRENT_HANDOFF '+id+' '+index+' '+chunk);
}

const walk=base=>fs.readdirSync(base,{withFileTypes:true}).flatMap(e=>{
  const p=path.join(base,e.name);
  return e.isDirectory()?walk(p):/\.tsx?$/.test(p)?[p]:[];
}).sort();
const sourcePaths=walk(path.join(root,'src'));
const relative=p=>path.relative(root,p).split(path.sep).join('/');
const oldModules=new Set(['schemaText','webuiRuSchemaText','webuiRuPresentationText','schemaPermissionText','schemaOptionLabels']);
const imports=[],lazyTargets=[],registries=[],currentImports=[],legacyRuntimeImports=[];
const expectedRegistries=['pages.ts','pages.sel.ts','lazy.tsx','widgets.ts','forms.ts','enums.ts','listViews.ts','listCells.ts','itemActions.ts','placeholders.ts','derivedValues.ts','queries.ts'];
const exists=p=>['','.ts','.tsx','.json','/index.ts','/index.tsx'].some(ext=>fs.existsSync(p+ext)&&fs.statSync(p+ext).isFile());
for(const file of sourcePaths){
  const rel=relative(file),raw=fs.readFileSync(file,'utf8');
  const ast=ts.createSourceFile(rel,raw,ts.ScriptTarget.Latest,true);
  assert.equal(ast.parseDiagnostics.length,0,rel);
  const registry=rel.startsWith('src/extensions/')&&expectedRegistries.includes(path.basename(rel));
  if(registry)registries.push({path:rel,sha256:digest(raw)});
  function visit(node){
    if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier&&ts.isStringLiteral(node.moduleSpecifier)){
      const spec=node.moduleSpecifier.text,base=spec.split('/').pop();
      if(oldModules.has(base))imports.push({path:rel,module:spec,import:node.getText(ast)});
      if(base==='webuiRuCurrentText'||base==='schemaIdentity'||base==='webuiRuFlatResolver')currentImports.push({path:rel,module:spec});
      const historicalJson=/\/schema\/(?:ru|permission_ru|webuiRu-(?!current\.json)[^/]+)\.json$/.test(spec);
      const oracle=rel==='src/i18n/webuiRuSchemaText.ts'||rel==='src/i18n/schemaText.ts'||rel==='src/i18n/schemaPermissionText.ts';
      if(!oracle&&(oldModules.has(base)||historicalJson))legacyRuntimeImports.push({path:rel,module:spec});
      if(registry&&(spec.startsWith('@/')||spec.startsWith('.'))){
        const p=spec.startsWith('@/')?path.join(root,'src',spec.slice(2)):path.resolve(path.dirname(file),spec);
        assert.ok(exists(p),rel+' unresolved '+spec);
      }
    }
    if(registry&&ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword){
      const arg=node.arguments[0];
      assert.ok(arg&&ts.isStringLiteral(arg),rel+' nonliteral lazy target requires review');
      const spec=arg.text,p=spec.startsWith('@/')?path.join(root,'src',spec.slice(2)):path.resolve(path.dirname(file),spec);
      assert.ok(exists(p),rel+' unresolved lazy target '+spec);
      lazyTargets.push({path:rel,module:spec});
    }
    ts.forEachChild(node,visit);
  }
  visit(ast);
}
assert.equal(registries.length,expectedRegistries.length);
assert.deepEqual(legacyRuntimeImports,[],'Runtime must not import historical catalogues or display helpers');
for(const [file,mod] of [['src/hooks/useSchemaText.ts','webuiRuCurrentText'],['src/stores/schemaStore.ts','webuiRuCurrentText'],['src/services/jmap/client.ts','schemaIdentity']])
  assert.ok(currentImports.some(x=>x.path===file&&x.module.endsWith('/'+mod)),file+' missing current import');
const inventory={status:'SOURCE_INVENTORY_NOT_CONSUMER_ACCEPTANCE',registries,legacyImports:imports,legacyRuntimeImports,currentImports,lazyTargets};
fs.writeFileSync(path.join(dir,'consumer-import-inventory.json'),JSON.stringify(inventory,null,2)+'\n');
for(const i of imports)console.log('LEGACY_IMPORT '+JSON.stringify(i));
const summary={status:'CURRENT_RUNTIME_IMPORTS_VERIFIED',handoff,sourceFiles:sourcePaths.length,registries:registries.length,lazyTargets:lazyTargets.length,legacyImports:imports.length,legacyRuntimeImports:legacyRuntimeImports.length,currentImports:currentImports.length};
fs.writeFileSync(path.join(dir,'current-handoff-summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary,null,2));
