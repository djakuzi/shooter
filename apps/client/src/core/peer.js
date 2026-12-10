import {encode,decode,packSignal,unpackSignal} from './protocol.js';
export class Peer{
 constructor({onStatus=()=>{},onOpen=()=>{},onMessage=()=>{},onClose=()=>{}}={}){
  this.callbacks={onStatus,onOpen,onMessage,onClose};this.closed=false;this.channels={};this.opened=false;this.rtt=null;
  this.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  this.pc.onconnectionstatechange=()=>{
   if(this.closed)return;
   const state=this.pc.connectionState;
   onStatus(state);
   if(state==='failed'||state==='closed')this.close('Connection lost.');
  };
  this.pc.ondatachannel=e=>{const key=e.channel.label==='dead-relay-control-v2'?'control':e.channel.label==='dead-relay-state-v2'?'state':null;if(key&&!this.channels[key])this.bind(e.channel,key);else e.channel.close();};
 }
 bind(channel,key){
  this.channels[key]=channel;
  channel.onopen=()=>{if(!this.closed&&!this.opened&&Object.values(this.channels).filter(c=>c.readyState==='open').length===2){this.opened=true;this.callbacks.onOpen();this.statsTimer=setInterval(()=>this.sampleStats(),1000);}};
  channel.onmessage=e=>{if(this.closed)return;const msg=decode(e.data);if(msg&&((key==='control'&&msg.type==='rematch')||(key==='state'&&msg.type!=='rematch')))this.callbacks.onMessage(msg);};
  channel.onclose=()=>this.close('Peer disconnected.');
  channel.onerror=()=>this.close('Data channel error.');
  if(channel.readyState==='open')channel.onopen();
 }
 async gather(){
  if(this.pc.iceGatheringState==='complete')return;
  await new Promise((resolve,reject)=>{
   const cleanup=()=>{clearTimeout(timer);this.pc.removeEventListener('icegatheringstatechange',changed);this.cancelGather=null;};
   const changed=()=>{if(this.pc.iceGatheringState==='complete'){cleanup();resolve();}};
   const timer=setTimeout(()=>{cleanup();reject(Error('ICE discovery timed out. Check your network and try again.'));},15000);
   this.cancelGather=()=>{cleanup();reject(Error('Connection cancelled.'));};
   this.pc.addEventListener('icegatheringstatechange',changed);changed();
  });
 }
 async offer(){
  this.bind(this.pc.createDataChannel('dead-relay-control-v2',{ordered:true}),'control');
  this.bind(this.pc.createDataChannel('dead-relay-state-v2',{ordered:false,maxRetransmits:0}),'state');
  await this.pc.setLocalDescription(await this.pc.createOffer());await this.gather();
  return packSignal(this.pc.localDescription);
 }
 async answer(code){
  await this.pc.setRemoteDescription(unpackSignal(code,'offer'));
  await this.pc.setLocalDescription(await this.pc.createAnswer());await this.gather();
  return packSignal(this.pc.localDescription);
 }
 async accept(code){
  await this.pc.setRemoteDescription(unpackSignal(code,'answer'));
 }
 send(type,data=null){
  const c=this.channels[type==='rematch'?'control':'state'];
  if(this.closed||c?.readyState!=='open'||c.bufferedAmount>65536)return false;
  try{c.send(encode(type,data));return true;}catch{return false;}
 }
 async sampleStats(){
  try{const stats=await this.pc.getStats();for(const r of stats.values())if(r.type==='candidate-pair'&&r.state==='succeeded'&&(r.nominated||r.selected)&&Number.isFinite(r.currentRoundTripTime))this.rtt=Math.round(r.currentRoundTripTime*1000);}catch{}
 }
 close(reason='Session closed.'){
  if(this.closed)return;this.closed=true;this.cancelGather?.();
  clearInterval(this.statsTimer);for(const c of Object.values(this.channels))c.close();this.pc.close();this.callbacks.onClose(reason);
 }
}
