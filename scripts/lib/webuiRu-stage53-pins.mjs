// Exact upstream compressed schemas for 1.2.2. No network, mutable repin or runtime use.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readJson, digest } from './locale-source.mjs';

export function loadWebuiRuStage53Pins() {
  const path = 'scripts/data/webuiRu-stage53-schema-manifest.json';
  const manifest = readJson(fs.readFileSync(path,'utf8'),path);
  assert.equal(manifest.source,'syncguy/stalwart@main:9944df8083af24022c64d586dd6ac949781ad6e2');
  assert.equal(manifest.version,'1.2.2');
  assert.deepEqual(manifest.schemas.map(p=>[p.edition,p.blobSha]),[
    ['enterprise','ecf516542018251e095080737e886ee2d04fbaeb'],
    ['oss','22d49ca2cd9266237be3c7584fb5bf67ce134a74'],
  ]);
  return manifest.schemas.map(pin=>{
    const encoded=fs.readFileSync(pin.fixture,'utf8').trim();
    const gz=Buffer.from(encoded,'base64');
    assert.equal(gz.toString('base64'),encoded);
    assert.equal(gz.length,pin.size);
    assert.equal(createHash('sha1').update(Buffer.from('blob '+gz.length+'\0')).update(gz).digest('hex'),pin.blobSha);
    assert.equal(digest(gz),pin.sha256Gzip);
    assert.equal(createHash('sha256').update(gz).digest('base64url'),pin.schemaHash);
    const bytes=gunzipSync(gz);
    assert.equal(bytes.length,pin.jsonSize);
    return {...pin,data:readJson(bytes.toString('utf8'),pin.file)};
  });
}
