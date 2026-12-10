import test from 'node:test';
import assert from 'node:assert/strict';
import {RewindHistory,MAX_REWIND} from '../game/src/rewind.js';
import {newMatch,step,idle} from '../game/src/rules.js';
test('rewind history bounds requests to 200ms and resets between rounds',()=>{
 const h=new RewindHistory(),s=newMatch();s.phase='live';
 for(let i=0;i<30;i++){s.tick=i;s.players.alpha.x=i;h.record(s);}
 assert.equal(h.target(s,'alpha',0).x,s.tick-MAX_REWIND);
 assert.equal(h.target(s,'alpha',24).x,24);
 assert.equal(h.target(s,'alpha',99).x,29);
 s.round=2;assert.equal(h.target(s,'alpha',24).x,29);
});
test('shot resolves historical target from a bounded tick, not supplied position',()=>{
 const s=newMatch();s.phase='live';s.players.alpha.x=-5;s.players.alpha.z=0;s.players.bravo.x=5;s.players.bravo.z=0;
 for(let i=0;i<6;i++)step(s);
 const seen=s.tick;
 for(let i=0;i<10;i++)step(s,{bravo:{...idle(0),moveZ:1}});
 assert.ok(s.players.bravo.z>.42);
 step(s,{alpha:{...idle(Math.PI/2),fire:true,viewTick:seen}});
 assert.equal(s.players.bravo.hp,60);
});
test('no rewind by default; current target position controls hit',()=>{
 const s=newMatch();s.phase='live';s.players.alpha.x=-5;s.players.bravo.x=5;
 for(let i=0;i<6;i++)step(s);
 s.players.bravo.z=3;
 step(s,{alpha:{...idle(Math.PI/2),fire:true}});
 assert.equal(s.players.bravo.hp,100);
});
