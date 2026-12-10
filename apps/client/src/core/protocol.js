import {parseInput,IDS} from '../../../../game/src/rules.js';
import {WEAPONS} from '../../../../game/src/weapons.js';
const VERSION=3;
const phases=['countdown','live','intermission','finished'];
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const weapon=v=>typeof v==='string'&&Object.hasOwn(WEAPONS,v);
const playerOk=(p,id)=>p?.id===id&&finite(p.x,-23,23)&&finite(p.z,-18,18)&&finite(p.y,0,3)&&['vx','vy','vz'].every(k=>finite(p[k],-15,15))&&finite(p.crouch,0,1)&&finite(p.slide,0,.59)&&finite(p.slideCooldown,0,1.61)&&finite(p.yaw,-4,4)&&finite(p.pitch,-1.5,1.5)&&finite(p.hp,0,100)&&weapon(p.weapon)&&['carbine','breaker'].includes(p.primary)&&Number.isInteger(p.ammo)&&finite(p.ammo,0,WEAPONS[p.weapon].mag)&&finite(p.reload,0,2)&&finite(p.cooldown,0,1)&&finite(p.relay,0,5)&&finite(p.pulse,0,14)&&finite(p.recoil,0,.15)&&Number.isSafeInteger(p.ack)&&p.ack>=0&&Object.keys(WEAPONS).every(k=>Number.isInteger(p.magazines?.[k])&&finite(p.magazines[k],0,WEAPONS[k].mag));
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(n=>finite(n,-100,100));
const statOk=s=>!!s&&['shots','hits','damage','kills','captures'].every(k=>Number.isSafeInteger(s[k])&&finite(s[k],0,100000))&&s.hits<=s.shots;
const ledgerOk=l=>Array.isArray(l)&&l.length<=12&&l.every(e=>Number.isSafeInteger(e?.round)&&e.round>0&&(e.winner===null||IDS.includes(e.winner))&&['elimination','relay secured','time limit'].includes(e.reason));
const validEvent=e=>Number.isSafeInteger(e?.id)&&e.id>0&&(
 e.type==='reset'||(e.type==='round'&&(e.winner===null||IDS.includes(e.winner))&&typeof e.reason==='string'&&e.reason.length<40)||
 (e.type==='pulse'&&IDS.includes(e.player)&&Number.isInteger(e.sector)&&finite(e.sector,-1,7))||
 (e.type==='shot'&&IDS.includes(e.player)&&weapon(e.weapon)&&vec(e.from)&&vec(e.to)&&(e.target===null||IDS.includes(e.target))&&finite(e.damage,0,140)));
export function validSnapshot(s){
 return !!s&&Number.isSafeInteger(s.epoch)&&s.epoch>0&&Number.isSafeInteger(s.tick)&&s.tick>=0&&Number.isSafeInteger(s.round)&&s.round>=1&&
 phases.includes(s.phase)&&finite(s.phaseLeft,-.1,3)&&finite(s.time,0,60)&&
 ledgerOk(s.ledger)&&IDS.every(id=>statOk(s.stats?.[id])&&playerOk(s.players?.[id],id)&&Number.isInteger(s.score?.[id])&&finite(s.score[id],0,3))&&
 (s.winner===null||IDS.includes(s.winner))&&typeof s.reason==='string'&&s.reason.length<40&&
 Number.isSafeInteger(s.eventId)&&s.eventId>=0&&Array.isArray(s.events)&&s.events.length<=24&&s.events.every(validEvent);
}
export function encode(type,data){return JSON.stringify({v:VERSION,type,data});}
export function decode(raw){
 if(typeof raw!=='string'||raw.length>48000)return null;
 try{
  const m=JSON.parse(raw);if(!m||m.v!==VERSION)return null;
  if(m.type==='input'){const data=parseInput(m.data);return data?{type:m.type,data:{...data,ready:m.data.ready===true}}:null;}
  if(m.type==='state'&&validSnapshot(m.data))return {type:m.type,data:m.data};
  if(m.type==='rematch')return {type:m.type,data:null};
  return null;
 }catch{return null;}
}
export function packSignal(desc){return btoa(JSON.stringify({v:VERSION,type:desc.type,sdp:desc.sdp}));}
export function unpackSignal(code,expected){
 if(typeof code!=='string'||code.length>180000)throw Error('Connection code is too long.');
 let data;try{data=JSON.parse(atob(code.trim().replace(/\s/g,'')));}catch{throw Error('Invalid connection code. Copy the full code.');}
 if(data?.v!==VERSION||data.type!==expected||typeof data.sdp!=='string'||!data.sdp.startsWith('v=0'))throw Error('Expected a v3 '+expected+' code for DEAD RELAY.');
 return {type:data.type,sdp:data.sdp};
}
