import test from 'node:test';
import assert from 'node:assert/strict';
import {FixedClock} from '../apps/client/src/core/clock.js';
import {Prediction} from '../apps/client/src/core/prediction.js';
import {newMatch,idle} from '../game/src/rules.js';
test('fixed clock steps independently of render cadence',()=>{
 let ticks=0;const c=new FixedClock(()=>ticks++);c.advance(0);for(let t=10;t<=1000;t+=10)c.advance(t);
 assert.equal(ticks,60);
});
test('fixed clock caps catchup after suspension',()=>{let n=0;const c=new FixedClock(()=>n++);c.advance(0);c.advance(2000);assert.equal(n,15);});
test('guest movement prediction reconciles acknowledged inputs',()=>{
 const s=newMatch();s.phase='live';const p=new Prediction();p.receive(s,'bravo',0);
 const start=p.local.x;
 const i={...idle(-Math.PI/2),moveZ:1,seq:1};p.predict(i,1/60);
 assert.ok(p.local.x<start);assert.equal(p.pending.length,1);
 s.tick++;s.players.bravo.ack=1;p.receive(s,'bravo',50);
 assert.equal(p.pending.length,0);assert.equal(p.local.x,s.players.bravo.x);
});
test('remote interpolation uses buffered snapshots',()=>{
 const s=newMatch();s.phase='live';const p=new Prediction();
 p.receive(structuredClone(s),'bravo',0);s.tick=3;s.players.alpha.x+=2;p.receive(structuredClone(s),'bravo',50);
 const out=p.render(s,'bravo',125);assert.ok(Math.abs(out.players.alpha.x-(s.players.alpha.x-1))<.001);
});
