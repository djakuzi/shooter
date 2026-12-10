import test from 'node:test';
import assert from 'node:assert/strict';
import {encode,decode,packSignal,unpackSignal,validSnapshot} from '../apps/client/src/core/protocol.js';
import {newMatch,idle} from '../game/src/rules.js';
test('valid state round trips',()=>{const s=newMatch();assert.equal(validSnapshot(s),true);assert.deepEqual(decode(encode('state',s)).data,s);});
test('rejects malformed or oversized packets',()=>{for(const x of ['bad','null','x'.repeat(48001),'{"v":99,"type":"rematch"}',encode('state',{}),encode('input',{moveX:0})])assert.equal(decode(x),null);});
test('rejects invalid snapshots and normalizes remote input',()=>{
 const s=newMatch();s.players.alpha.x=1000;assert.equal(decode(encode('state',s)),null);
 const m=decode(encode('input',{...idle(),moveX:200}));assert.equal(m.data.moveX,1);
});
test('SDP exchange type and version are checked',()=>{
 const desc={type:'offer',sdp:'v=0\r\n'};
 const code=packSignal(desc);assert.deepEqual(unpackSignal(code,'offer'),desc);
 assert.throws(()=>unpackSignal(code,'answer'));assert.throws(()=>unpackSignal('garbage','offer'));
});

test('v2 snapshots reject invalid epoch, recoil and weapon bounds',()=>{
 const s=newMatch();s.epoch=0;assert.equal(validSnapshot(s),false);
 const a=newMatch();a.players.alpha.ammo=13;assert.equal(validSnapshot(a),false);
 const b=newMatch();b.players.alpha.recoil=.5;assert.equal(validSnapshot(b),false);
});
test('protocol rejects v1 signaling and preserves input sequence and controls',()=>{
 assert.throws(()=>unpackSignal(btoa(JSON.stringify({v:1,type:'offer',sdp:'v=0'})),'offer'));
 const d=decode(encode('input',{...idle(),seq:42,jump:true,pulse:true,slot:2,loadout:'breaker'})).data;
 assert.equal(d.seq,42);assert.equal(d.jump,true);assert.equal(d.pulse,true);assert.equal(d.slot,2);assert.equal(d.loadout,'breaker');
});

test('v3 rejects invalid statistics and preserves input epoch and view tick',()=>{
 const s=newMatch();s.stats.alpha.hits=1;assert.equal(validSnapshot(s),false);
 const a=newMatch();a.players.alpha.slide=1;assert.equal(validSnapshot(a),false);
 const i=decode(encode('input',{...idle(),epoch:5,viewTick:42})).data;
 assert.equal(i.epoch,5);assert.equal(i.viewTick,42);
 assert.throws(()=>unpackSignal(btoa(JSON.stringify({v:2,type:'offer',sdp:'v=0'})),'offer'));
});
