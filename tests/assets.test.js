import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {generateRelay} from '../scripts/generate-relay.mjs';
test('committed glTF matches reproducible original asset source within float precision',async()=>{
 const actual=JSON.parse(await readFile(new URL('../engine/src/render/assets/relay.gltf',import.meta.url),'utf8')),expected=generateRelay();
 assert.equal(actual.asset.version,'2.0');
 const raw=Buffer.from(actual.buffers[0].uri.split(',')[1],'base64'),generated=Buffer.from(expected.buffers[0].uri.split(',')[1],'base64');
 assert.equal(raw.length,actual.buffers[0].byteLength);assert.equal(raw.length,generated.length);
 let maxError=0;
 for(let i=0;i<raw.length;i+=4){const a=raw.readFloatLE(i),b=generated.readFloatLE(i);assert.ok(Number.isFinite(a)&&Number.isFinite(b));maxError=Math.max(maxError,Math.abs(a-b));}
 assert.ok(maxError<1e-5,'max float difference '+maxError);
 const normalize=g=>({...g,buffers:g.buffers.map(({uri,...b})=>b),accessors:g.accessors.map(a=>({...a,...(a.min?{min:a.min.map(x=>Math.round(x*1e6)/1e6||0),max:a.max.map(x=>Math.round(x*1e6)/1e6||0)}:{})}))});
 assert.deepEqual(normalize(actual),normalize(expected));
 for(const a of actual.accessors){assert.ok(a.count>0&&a.count%3===0);const v=actual.bufferViews[a.bufferView];assert.equal(v.byteLength,a.count*12);assert.ok(v.byteOffset+v.byteLength<=raw.length);}
});
