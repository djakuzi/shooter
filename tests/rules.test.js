import test from 'node:test';
import assert from 'node:assert/strict';
import {newMatch,step,idle,parseInput,RULES} from '../game/src/rules.js';
import {moveCircle,rayBox} from '../engine/src/geometry.js';
import {botInput} from '../game/src/bot.js';
import {BLOCKS,BOUNDS} from '../game/src/arena.js';
const live=()=>{const s=newMatch();s.phase='live';return s;};
test('invalid input rejected and finite values clamped',()=>{
 assert.equal(parseInput({moveX:NaN}),null);
 const i=parseInput({...idle(),moveX:99,pitch:4,fire:'yes'});assert.equal(i.moveX,1);assert.equal(i.pitch,1.45);assert.equal(i.fire,false);
});
test('ray slab and movement wall bounds',()=>{
 assert.equal(rayBox([0,1,0],[1,0,0],[3,0,-1],[4,2,1]),3);
 const p={x:20,z:0};moveCircle(p,20,0,BLOCKS,BOUNDS);assert.ok(p.x<=21.57);
});
test('head hit consumes ammo and enforces cadence',()=>{
 const s=live();s.players.alpha.x=-5;s.players.bravo.x=5;
 const i={...idle(Math.PI/2),fire:true};step(s,{alpha:i});
 assert.equal(s.players.bravo.hp,60);assert.equal(s.players.alpha.ammo,5);
 step(s,{alpha:i});assert.equal(s.players.alpha.ammo,5);
});
test('walls occlude shots',()=>{
 const s=live();s.players.alpha.x=-12;s.players.alpha.z=-5;s.players.bravo.x=-4;s.players.bravo.z=-5;
 step(s,{alpha:{...idle(Math.PI/2),fire:true}});assert.equal(s.players.bravo.hp,100);
});
test('reload refills only after delay',()=>{
 const s=live(),p=s.players.alpha;p.ammo=2;
 step(s,{alpha:{...idle(),reload:true}});
 for(let i=0;i<30;i++)step(s);assert.equal(p.ammo,2);
 for(let i=0;i<60;i++)step(s);assert.equal(p.ammo,6);
});
test('contested relay does not progress; sole capture wins',()=>{
 const s=live();s.time=40;s.players.alpha.x=-1;s.players.bravo.x=1;
 for(let i=0;i<60;i++)step(s);assert.equal(s.players.alpha.relay,0);
 s.players.bravo.x=17;
 for(let i=0;i<301;i++)step(s);assert.equal(s.score.alpha,1);assert.equal(s.phase,'intermission');
});
test('relay inactive early',()=>{const s=live();s.players.alpha.x=0;for(let i=0;i<120;i++)step(s);assert.equal(s.players.alpha.relay,0);});
test('third round ends match; simultaneous elimination ties',()=>{
 const s=live();s.score.alpha=2;s.players.alpha.x=-5;s.players.bravo.x=5;s.players.bravo.hp=40;
 step(s,{alpha:{...idle(Math.PI/2),fire:true}});assert.equal(s.phase,'finished');
 const t=live();t.players.alpha.x=-5;t.players.bravo.x=5;t.players.alpha.hp=t.players.bravo.hp=40;
 step(t,{alpha:{...idle(Math.PI/2),fire:true},bravo:{...idle(-Math.PI/2),fire:true}});
 assert.equal(t.winner,null);assert.equal(t.phase,'intermission');
});
test('timeout compares health and tie does not award a point',()=>{
 const s=live();s.time=.01;s.players.alpha.hp=75;step(s);assert.equal(s.winner,'bravo');
 const t=live();t.time=.01;step(t);assert.equal(t.winner,null);assert.equal(t.score.alpha,0);
});
test('countdown locks motion and resets round state',()=>{
 const s=newMatch(),x=s.players.alpha.x;
 step(s,{alpha:{...idle(),moveZ:1}});assert.equal(s.players.alpha.x,x);
 for(let i=0;i<151;i++)step(s);assert.equal(s.phase,'live');
});

test('training bot can finish a round against an idle operator',()=>{
 const s=live();for(let i=0;i<3601&&s.phase==='live';i++)step(s,{alpha:idle(s.players.alpha.yaw),bravo:botInput(s)});
 assert.equal(s.score.bravo,1);
});
