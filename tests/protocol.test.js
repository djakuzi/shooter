import test from 'node:test';
import assert from 'node:assert/strict';
import {encode,decode,packSignal,unpackSignal,validSnapshot} from '../apps/client/src/core/protocol.js';
import {newMatch,idle} from '../game/src/rules.js';
test('valid state round trips',()=>{const s=newMatch();assert.equal(validSnapshot(s),true);assert.deepEqual(decode(encode('state',s)).data,s);});
test('rejects malformed or oversized packets',()=>{for(const x of ['bad','null','x'.repeat(48001),'{"v":99,"type":"rematch"}','{"v":1,"type":"rematch"}',encode('state',{}),encode('input',{moveX:0}),encode('input',idle())])assert.equal(decode(x),null);});
test('rejects invalid snapshots and normalizes sequenced remote input',()=>{
 const s=newMatch();s.players.alpha.x=1000;assert.equal(decode(encode('state',s)),null);
 const m=decode(encode('input',{...idle(),moveX:200,seq:3,epoch:1,round:1}));assert.equal(m.data.moveX,1);assert.equal(m.data.seq,3);
});
test('SDP exchange type and version are checked',()=>{
 const desc={type:'offer',sdp:'v=0\r\n'};
 const code=packSignal(desc);assert.deepEqual(unpackSignal(code,'offer'),desc);
 assert.throws(()=>unpackSignal(code,'answer'));assert.throws(()=>unpackSignal('garbage','offer'));
 assert.throws(()=>unpackSignal(btoa(JSON.stringify({...desc,v:1})),'offer'));
});
