// Exact upstream compressed schemas for 1.2.3. No network, mutable repin or runtime use.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readJson, digest } from './locale-source.mjs';

export function loadWebuiRuStage56Pins() {
  const path = 'scripts/data/webuiRu-stage56-schema-manifest.json';
  const manifest = readJson(fs.readFileSync(path,'utf8'),path);
  assert.equal(manifest.source,'syncguy/stalwart@win2008r2-smtp-greet:9cf4bc7aab9993b4b8fc722ed1c03097f7729587');
  assert.equal(manifest.version,'1.2.3');
  assert.deepEqual(manifest.schemas.map(p=>[p.edition,p.blobSha]),[
    ['enterprise','8fdf56082b76e58410a79be6d3be538ef2354d87'],
    ['oss','f4d67f9c4fc9db2167527d1459461572d2adc5e3'],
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
