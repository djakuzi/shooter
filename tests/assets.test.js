import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {generateRelay} from '../scripts/generate-relay.mjs';
test('committed glTF matches reproducible original asset source',async()=>{
 const actual=JSON.parse(await readFile(new URL('../engine/src/render/assets/relay.gltf',import.meta.url),'utf8'));
 assert.deepEqual(actual,generateRelay());assert.equal(actual.asset.version,'2.0');
 const raw=Buffer.from(actual.buffers[0].uri.split(',')[1],'base64');assert.equal(raw.length,actual.buffers[0].byteLength);
 for(const a of actual.accessors){assert.ok(a.count>0&&a.count%3===0);const v=actual.bufferViews[a.bufferView];assert.equal(v.byteLength,a.count*12);assert.ok(v.byteOffset+v.byteLength<=raw.length);}
});
