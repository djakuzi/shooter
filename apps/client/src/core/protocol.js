import {parseInput,IDS} from '../../../../game/src/rules.js';
const VERSION=1;
const phases=['countdown','live','intermission','finished'];
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const playerOk=(p,id)=>p?.id===id&&finite(p.x,-23,23)&&finite(p.z,-18,18)&&finite(p.yaw,-4,4)&&finite(p.pitch,-1.5,1.5)&&finite(p.hp,0,100)&&finite(p.ammo,0,6)&&finite(p.reload,0,1.36)&&finite(p.cooldown,0,.31)&&finite(p.relay,0,5);
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(n=>finite(n,-100,100));
const validEvent=e=>Number.isSafeInteger(e?.id)&&e.id>0&&(
 e.type==='reset'||(e.type==='round'&&(e.winner===null||IDS.includes(e.winner))&&typeof e.reason==='string'&&e.reason.length<40)||
 (e.type==='shot'&&IDS.includes(e.player)&&vec(e.from)&&vec(e.to)&&(e.target===null||IDS.includes(e.target))&&finite(e.damage,0,40)));
export function validSnapshot(s){
 return !!s&&Number.isSafeInteger(s.tick)&&s.tick>=0&&Number.isSafeInteger(s.round)&&s.round>=1&&
 phases.includes(s.phase)&&finite(s.phaseLeft,-.1,3)&&finite(s.time,0,60)&&
 IDS.every(id=>playerOk(s.players?.[id],id)&&Number.isInteger(s.score?.[id])&&finite(s.score[id],0,3))&&
 (s.winner===null||IDS.includes(s.winner))&&typeof s.reason==='string'&&s.reason.length<40&&
 Number.isSafeInteger(s.eventId)&&s.eventId>=0&&Array.isArray(s.events)&&s.events.length<=20&&s.events.every(validEvent);
}
export function encode(type,data){return JSON.stringify({v:VERSION,type,data});}
export function decode(raw){
 if(typeof raw!=='string'||raw.length>48000)return null;
 try{
  const m=JSON.parse(raw);
  if(!m||m.v!==VERSION)return null;
  if(m.type==='input'){
   const data=parseInput(m.data);
   return data?{type:m.type,data:{...data,ready:m.data.ready===true}}:null;
  }
  if(m.type==='state'&&validSnapshot(m.data))return {type:m.type,data:m.data};
  if(m.type==='rematch')return {type:m.type,data:null};
  return null;
 }catch{return null;}
}
export function packSignal(desc){
 return btoa(JSON.stringify({v:VERSION,type:desc.type,sdp:desc.sdp}));
}
export function unpackSignal(code,expected){
 if(typeof code!=='string'||code.length>180000)throw Error('Connection code is too long.');
 let data;
 try{data=JSON.parse(atob(code.trim().replace(/\s/g,'')));}catch{throw Error('Invalid connection code. Copy the full code.');}
 if(data?.v!==VERSION||data.type!==expected||typeof data.sdp!=='string'||!data.sdp.startsWith('v=0'))throw Error('Expected a '+expected+' code for DEAD RELAY.');
 return {type:data.type,sdp:data.sdp};
}
