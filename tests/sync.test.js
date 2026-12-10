import test from 'node:test';
import assert from 'node:assert/strict';
import {FixedClock} from '../apps/client/src/core/clock.js';
import {ClientSync} from '../apps/client/src/core/sync.js';
import {newMatch,idle,step} from '../game/src/rules.js';
test('clock advances equally across different frame schedules',()=>{
 let a=0,b=0;const ca=new FixedClock(()=>a++),cb=new FixedClock(()=>b++);
 ca.advance(0);cb.advance(0);
 for(let t=10;t<=1000;t+=10)ca.advance(t);
 for(let t=50;t<=1000;t+=50)cb.advance(t);
 assert.equal(a,60);assert.equal(b,60);
});
test('clock bounds catchup after suspended tab',()=>{
 let n=0;const c=new FixedClock(()=>n++);c.advance(0);c.advance(10000);assert.equal(n,15);
});
test('guest movement prediction reconciles acknowledged inputs',()=>{
 const s=newMatch();s.phase='live';const sync=new ClientSync();sync.receive(structuredClone(s),0);
 const i={...idle(-Math.PI/2),moveZ:1};
 const packets=[];for(let k=0;k<6;k++)sync.input(i,s,p=>{packets.push(p);return true;});
 assert.ok(sync.predicted.x<s.players.bravo.x);assert.equal(sync.pending.length,6);
 for(const p of packets.slice(0,3)){step(s,{bravo:p});s.ack=p.seq;}
 sync.receive(structuredClone(s),50);assert.equal(sync.pending.length,3);
 for(const p of packets.slice(3))step(s,{bravo:p});
 assert.ok(Math.abs(sync.predicted.x-s.players.bravo.x)<1e-8);
});
test('rematch epoch clears old prediction and input sequence',()=>{
 const s=newMatch();s.phase='live';const sync=new ClientSync();sync.receive(s,0);
 sync.input({...idle(),moveZ:1},s,()=>true);assert.equal(sync.pending.length,1);
 sync.receive(newMatch(2),100);assert.equal(sync.pending.length,0);assert.equal(sync.seq,0);
});
