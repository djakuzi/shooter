import test from 'node:test';
import assert from 'node:assert/strict';
import {newMatch,step,idle,parseInput,RULES} from '../game/src/rules.js';
import {moveCircle,rayBox,wallDistance} from '../engine/src/geometry.js';
import {findRoute} from '../game/src/navigation.js';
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
 assert.equal(s.players.bravo.hp,60);assert.equal(s.players.alpha.ammo,11);
 step(s,{alpha:i});assert.equal(s.players.alpha.ammo,11);
});
test('walls occlude shots',()=>{
 const s=live();s.players.alpha.x=-12;s.players.alpha.z=-5;s.players.bravo.x=-4;s.players.bravo.z=-5;
 step(s,{alpha:{...idle(Math.PI/2),fire:true}});assert.equal(s.players.bravo.hp,100);
});
test('reload refills only after delay',()=>{
 const s=live(),p=s.players.alpha;p.ammo=2;
 step(s,{alpha:{...idle(),reload:true}});
 for(let i=0;i<30;i++)step(s);assert.equal(p.ammo,2);
 for(let i=0;i<70;i++)step(s);assert.equal(p.ammo,12);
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

test('movement accelerates, decelerates and crouch reduces speed',()=>{
 const s=live(),p=s.players.alpha;p.x=-17;p.z=-5;
 const i={...idle(0),moveZ:1};
 step(s,{alpha:i});assert.ok(p.vz>0&&p.vz<4.7);
 for(let n=0;n<40;n++)step(s,{alpha:i});assert.ok(p.vz>4);
 for(let n=0;n<40;n++)step(s,{alpha:{...i,crouch:true}});assert.ok(p.crouch>.9&&p.vz<2.6);
 for(let n=0;n<40;n++)step(s,{alpha:idle()});assert.ok(Math.abs(p.vz)<.1);
});
test('jump rises, lands and cannot repeat while held',()=>{
 const s=live(),p=s.players.alpha;
 step(s,{alpha:{...idle(),jump:true}});assert.ok(p.y>0);
 let peak=p.y;for(let n=0;n<110;n++){step(s,{alpha:{...idle(),jump:true}});peak=Math.max(peak,p.y);}
 assert.ok(peak>.7);assert.equal(p.y,0);
});
test('loadout selection, weapon swap and magazine persistence',()=>{
 const s=newMatch();step(s,{alpha:{...idle(),loadout:'breaker'}});
 assert.equal(s.players.alpha.weapon,'breaker');assert.equal(s.players.alpha.ammo,4);s.phase='live';
 const p=s.players.alpha;p.ammo=2;step(s,{alpha:{...idle(),slot:2}});assert.equal(p.weapon,'pistol');assert.equal(p.ammo,8);
 step(s,{alpha:{...idle(),slot:1}});assert.equal(p.weapon,'breaker');assert.equal(p.ammo,2);
});
test('pulse gives coarse sector and has a cooldown',()=>{
 const s=live(),p=s.players.alpha;p.x=-5;s.players.bravo.x=5;
 step(s,{alpha:{...idle(),pulse:true}});
 const e=s.events.find(e=>e.type==='pulse');assert.equal(e.sector,2);assert.equal(p.pulse,14);
 step(s);step(s,{alpha:{...idle(),pulse:true}});assert.equal(s.events.filter(e=>e.type==='pulse').length,1);
});
test('recoil increases after fire and recovers',()=>{
 const s=live(),p=s.players.alpha;
 step(s,{alpha:{...idle(),fire:true}});assert.ok(p.recoil>0);
 for(let i=0;i<60;i++)step(s);assert.equal(p.recoil,0);
});

test('descending player lands on a service platform',()=>{
 const s=live(),p=s.players.alpha;
 p.x=-1.7;p.z=12.9;p.y=1.25;p.vy=-1;
 for(let i=0;i<60;i++)step(s);assert.ok(Math.abs(p.y-.72)<.001);assert.equal(p.vy,0);
});
test('bot navigation builds a clear route to relay from either spawn',()=>{
 const s=newMatch();for(const id of ['alpha','bravo']){
  const route=findRoute(s.players[id],{x:0,z:0});
  assert.ok(route.length>3);assert.ok(Math.hypot(route.at(-1).x,route.at(-1).z)<1.5);
 }
});

test('sprint crouch triggers bounded slide and cooldown',()=>{
 const s=live(),p=s.players.alpha;p.x=-18;p.z=-5;
 const run={...idle(0),sprint:true,moveZ:1};
 for(let i=0;i<35;i++)step(s,{alpha:run});
 assert.ok(p.vz>5.2);
 step(s,{alpha:{...run,crouch:true}});assert.ok(p.slide>.5&&p.slideCooldown>1);
 for(let i=0;i<40;i++)step(s,{alpha:{...run,crouch:true}});
 assert.equal(p.slide,0);assert.ok(p.slideCooldown>0);
});
test('match debrief records shots, hits, damage and winning reason',()=>{
 const s=live();s.players.alpha.x=-5;s.players.bravo.x=5;s.players.bravo.hp=40;
 step(s,{alpha:{...idle(Math.PI/2),fire:true}});
 assert.equal(s.stats.alpha.shots,1);assert.equal(s.stats.alpha.hits,1);assert.equal(s.stats.alpha.damage,40);
 assert.equal(s.stats.alpha.kills,1);assert.equal(s.ledger[0].reason,'elimination');
});
test('overhead structure blocks high ray but not ground movement',()=>{
 const p={x:9,z:14};
 const roof={x:9,z:14,w:9.2,d:4.7,base:4.875,h:.25};
 moveCircle(p,1,0,[roof],BOUNDS);assert.ok(p.x>9.9);
 assert.equal(wallDistance([9,1,14],[0,1,0],[roof]),3.875);
 assert.equal(wallDistance([9,1,14],[1,0,0],[roof]),Infinity);
});
