import {encode,decode,packSignal,unpackSignal} from './protocol.js';
export class Peer{
 constructor({onStatus=()=>{},onOpen=()=>{},onMessage=()=>{},onClose=()=>{}}={}){
  this.callbacks={onStatus,onOpen,onMessage,onClose};this.closed=false;this.channels={};this.opened=false;
  this.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  this.pc.onconnectionstatechange=()=>{
   if(this.closed)return;
   const state=this.pc.connectionState;
   onStatus(state);
   if(state==='failed'||state==='closed')this.close('Connection lost.');
  };
  this.pc.ondatachannel=e=>{const kind={'dead-relay-v2-control':'control','dead-relay-v2-state':'state'}[e.channel.label];if(kind&&!this.channels[kind])this.bind(e.channel,kind);else e.channel.close();};
 }
 bind(channel,kind){
  this.channels[kind]=channel;
  channel.onopen=()=>{if(!this.closed&&!this.opened&&Object.values(this.channels).filter(c=>c.readyState==='open').length===2){this.opened=true;this.callbacks.onOpen();}};
  channel.onmessage=e=>{if(this.closed)return;const msg=decode(e.data);if(msg&&((msg.type==='state')===(kind==='state')))this.callbacks.onMessage(msg);};
  channel.onclose=()=>this.close('Peer disconnected.');
  channel.onerror=()=>this.close('Data channel error.');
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
  this.bind(this.pc.createDataChannel('dead-relay-v2-control',{ordered:true}),'control');
  this.bind(this.pc.createDataChannel('dead-relay-v2-state',{ordered:false,maxRetransmits:0}),'state');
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
  const c=this.channels[type==='state'?'state':'control'];
  if(this.closed||c?.readyState!=='open'||c.bufferedAmount>65536)return false;
  try{c.send(encode(type,data));return true;}catch{return false;}
 }
 close(reason='Session closed.'){
  if(this.closed)return;this.closed=true;this.cancelGather?.();
  for(const channel of Object.values(this.channels))channel.close();this.pc.close();this.callbacks.onClose(reason);
 }
}
