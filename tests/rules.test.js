import test from 'node:test';
import assert from 'node:assert/strict';
import {newMatch,step,idle,parseInput,RULES} from '../game/src/rules.js';
import {moveCircle,rayBox} from '../engine/src/geometry.js';
import {moveActor,eyeHeight} from '../game/src/movement.js';
import {WEAPONS} from '../game/src/weapons.js';
import {botInput} from '../game/src/bot.js';
import {BLOCKS,BOUNDS} from '../game/src/arena.js';
const live=()=>{const s=newMatch();s.phase='live';return s;};
const ticks=(s,n,input={})=>{for(let i=0;i<n;i++)step(s,input);};
test('invalid input rejected and finite values clamped',()=>{
 assert.equal(parseInput({moveX:NaN}),null);
 const i=parseInput({...idle(),moveX:99,pitch:4,fire:'yes',slot:9,loadout:'bad'});assert.equal(i.moveX,1);assert.equal(i.pitch,1.45);assert.equal(i.fire,false);assert.equal(i.slot,0);assert.equal(i.loadout,'carbine');
});
test('ray slab and movement wall bounds',()=>{
 assert.equal(rayBox([0,1,0],[1,0,0],[3,0,-1],[4,2,1]),3);
 const p={x:20,z:0};moveCircle(p,20,0,BLOCKS,BOUNDS);assert.ok(p.x<=21.57);
});
test('head hit consumes ammo and enforces cadence',()=>{
 const s=live();s.players.alpha.x=-5;s.players.bravo.x=5;
 const i={...idle(Math.PI/2),fire:true};step(s,{alpha:i});
 assert.equal(s.players.bravo.hp,60);assert.equal(s.players.alpha.ammo,17);
 step(s,{alpha:i});assert.equal(s.players.alpha.ammo,17);
});
test('walls occlude shots',()=>{
 const s=live();s.players.alpha.x=-12;s.players.alpha.z=-5;s.players.bravo.x=-4;s.players.bravo.z=-5;
 step(s,{alpha:{...idle(Math.PI/2),fire:true}});assert.equal(s.players.bravo.hp,100);
});
test('reload refills only after delay',()=>{
 const s=live(),p=s.players.alpha;p.ammo=2;
 step(s,{alpha:{...idle(),reload:true}});
 ticks(s,30);assert.equal(p.ammo,2);ticks(s,70);assert.equal(p.ammo,18);
});
test('contested relay does not progress; sole capture wins',()=>{
 const s=live();s.time=40;s.players.alpha.x=-1;s.players.bravo.x=1;
 ticks(s,60);assert.equal(s.players.alpha.relay,0);s.players.bravo.x=17;
 ticks(s,301);assert.equal(s.score.alpha,1);assert.equal(s.phase,'intermission');
});
test('relay inactive early',()=>{const s=live();s.players.alpha.x=0;ticks(s,120);assert.equal(s.players.alpha.relay,0);});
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
 ticks(s,151);assert.equal(s.phase,'live');
});
test('training bot can finish a round against an idle operator',()=>{
 const s=live();for(let i=0;i<3601&&s.phase==='live';i++)step(s,{alpha:idle(s.players.alpha.yaw),bravo:botInput(s)});
 assert.equal(s.score.bravo,1);
});
test('jump rises and lands, hold does not repeat; crouch lowers eye',()=>{
 const p=live().players.alpha,i={...idle(),jump:true};
 for(let k=0;k<15;k++)moveActor(p,i,RULES.tick);
 assert.ok(p.y>.6&&!p.grounded);
 for(let k=0;k<100;k++)moveActor(p,i,RULES.tick);
 assert.equal(p.y,0);assert.equal(p.grounded,true);
 moveActor(p,{...idle(),crouch:true},RULES.tick);assert.equal(eyeHeight(p),1.02);
});
test('acceleration is bounded and braking settles',()=>{
 const p=live().players.alpha,i={...idle(),moveZ:1};
 moveActor(p,i,RULES.tick);assert.ok(p.vz>0&&p.vz<4.7);
 for(let k=0;k<25;k++)moveActor(p,i,RULES.tick);
 assert.ok(p.vz>4);
 for(let k=0;k<60;k++)moveActor(p,idle(),RULES.tick);
 assert.ok(Math.abs(p.vz)<.01);
});
test('jump onto low cover and remain supported',()=>{
 const p=live().players.alpha;p.x=-10;p.z=-13.6;
 const i={...idle(0),moveZ:1,jump:true};
 for(let k=0;k<24;k++)moveActor(p,i,RULES.tick);
 for(let k=0;k<45;k++)moveActor(p,idle(),RULES.tick);
 assert.ok(p.y>=.63&&p.grounded);
});
test('stair blocks permit a route to elevated platform',()=>{
 const p=live().players.alpha;p.x=-10.2;p.z=12.8;
 for(let k=0;k<90;k++)moveActor(p,{...idle(Math.PI/2),moveZ:1},RULES.tick);
 assert.ok(p.y>=1.39&&p.x>-6);
});
test('weapon switching preserves ammunition and cancels reload',()=>{
 const s=live(),p=s.players.alpha;p.ammo=3;p.reload=1;
 step(s,{alpha:{...idle(),slot:2}});assert.equal(p.weapon,'pistol');assert.equal(p.ammo,8);assert.equal(p.reload,0);
 ticks(s,20);step(s,{alpha:{...idle(),slot:1}});assert.equal(p.weapon,'carbine');assert.equal(p.ammo,3);
});
test('primary loadout is applied during initial countdown',()=>{
 const s=newMatch();step(s,{alpha:{...idle(),loadout:'shotgun'}});assert.equal(s.players.alpha.weapon,'shotgun');assert.equal(s.players.alpha.ammo,WEAPONS.shotgun.mag);
});
test('pulse quantizes direction, cannot spam, expires',()=>{
 const s=live(),p=s.players.alpha;p.x=-5;s.players.bravo.x=5;
 step(s,{alpha:{...idle(),pulse:true}});assert.equal(p.pulseBearing,2);assert.equal(p.pulseCooldown,14);
 ticks(s,120,{alpha:{...idle(),pulse:true}});assert.equal(p.pulseBearing,null);assert.equal(s.events.filter(e=>e.type==='pulse').length,1);
});
test('pulse outside range yields no direction',()=>{
 const s=live();step(s,{alpha:{...idle(),pulse:true}});assert.equal(s.players.alpha.pulseBearing,null);assert.ok(s.players.alpha.pulseLeft>0);
});
