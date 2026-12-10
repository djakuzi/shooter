import {parseInput,IDS} from '../../../../game/src/rules.js';
import {WEAPONS,PRIMARY} from '../../../../game/src/weapons.js';
const VERSION=2;
const phases=['countdown','live','intermission','finished'];
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const uint=v=>Number.isSafeInteger(v)&&v>=0;
const playerOk=(p,id)=>p?.id===id&&finite(p.x,-23,23)&&finite(p.z,-18,18)&&finite(p.y,0,9)&&['vx','vy','vz'].every(k=>finite(p[k],-24,24))&&
 ['grounded','crouched','aiming','sprinting','jumpHeld','pulseHeld'].every(k=>typeof p[k]==='boolean')&&finite(p.yaw,-4,4)&&finite(p.pitch,-1.5,1.5)&&finite(p.hp,0,100)&&
 PRIMARY.includes(p.primary)&&Object.hasOwn(WEAPONS,p.weapon)&&Number.isInteger(p.ammo)&&finite(p.ammo,0,WEAPONS[p.weapon].mag)&&
 Object.keys(WEAPONS).every(k=>Number.isInteger(p.magazines?.[k])&&finite(p.magazines[k],0,WEAPONS[k].mag))&&finite(p.reload,0,1.86)&&finite(p.cooldown,0,.79)&&
 finite(p.switchLeft,0,.29)&&finite(p.recoil,0,.10)&&uint(p.shots)&&finite(p.relay,0,5)&&finite(p.pulseCooldown,0,14)&&finite(p.pulseLeft,0,1.8)&&
 (p.pulseBearing===null||Number.isInteger(p.pulseBearing)&&finite(p.pulseBearing,-4,4));
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(n=>finite(n,-100,100));
const validEvent=e=>uint(e?.id)&&e.id>0&&(
 e.type==='reset'||(e.type==='round'&&(e.winner===null||IDS.includes(e.winner))&&typeof e.reason==='string'&&e.reason.length<40)||
 (e.type==='pulse'&&IDS.includes(e.player))||
 (e.type==='shot'&&IDS.includes(e.player)&&Object.hasOwn(WEAPONS,e.weapon)&&vec(e.from)&&vec(e.to)&&(e.target===null||IDS.includes(e.target))&&finite(e.damage,0,112)&&typeof e.headshot==='boolean'));
export function validSnapshot(s){
 return !!s&&uint(s.epoch)&&s.epoch>0&&uint(s.tick)&&uint(s.ack)&&uint(s.round)&&s.round>=1&&
 phases.includes(s.phase)&&finite(s.phaseLeft,-.1,3)&&finite(s.time,0,60)&&
 IDS.every(id=>playerOk(s.players?.[id],id)&&Number.isInteger(s.score?.[id])&&finite(s.score[id],0,3))&&
 (s.winner===null||IDS.includes(s.winner))&&typeof s.reason==='string'&&s.reason.length<40&&
 uint(s.eventId)&&Array.isArray(s.events)&&s.events.length<=20&&s.events.every(validEvent);
}
export function encode(type,data){return JSON.stringify({v:VERSION,type,data});}
export function decode(raw){
 if(typeof raw!=='string'||raw.length>48000)return null;
 try{
  const m=JSON.parse(raw);
  if(!m||m.v!==VERSION)return null;
  if(m.type==='input'){
   const data=parseInput(m.data);
   return data&&uint(m.data.seq)&&m.data.seq>0&&uint(m.data.epoch)&&m.data.epoch>0&&uint(m.data.round)&&m.data.round>0?{type:m.type,data:{...data,seq:m.data.seq,epoch:m.data.epoch,round:m.data.round,ready:m.data.ready===true}}:null;
  }
  if(m.type==='state'&&validSnapshot(m.data))return {type:m.type,data:m.data};
  if(m.type==='rematch')return {type:m.type,data:null};
  return null;
 }catch{return null;}
}
export function packSignal(desc){return btoa(JSON.stringify({v:VERSION,type:desc.type,sdp:desc.sdp}));}
export function unpackSignal(code,expected){
 if(typeof code!=='string'||code.length>180000)throw Error('Connection code is too long.');
 let data;
 try{data=JSON.parse(atob(code.trim().replace(/\s/g,'')));}catch{throw Error('Invalid connection code. Copy the full code.');}
 if(data?.v!==VERSION||data.type!==expected||typeof data.sdp!=='string'||!data.sdp.startsWith('v=0'))throw Error('Expected a v0.2 '+expected+' code for DEAD RELAY.');
 return {type:data.type,sdp:data.sdp};
}
