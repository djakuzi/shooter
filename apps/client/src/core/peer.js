import {encode,decode,packSignal,unpackSignal} from './protocol.js';
export class Peer{
 constructor({onStatus=()=>{},onOpen=()=>{},onMessage=()=>{},onClose=()=>{}}={}){
  this.callbacks={onStatus,onOpen,onMessage,onClose};this.closed=false;
  this.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  this.pc.onconnectionstatechange=()=>{
   if(this.closed)return;
   const state=this.pc.connectionState;
   onStatus(state);
   if(state==='failed'||state==='closed')this.close('Connection lost.');
  };
  this.pc.ondatachannel=e=>{if(e.channel.label==='dead-relay-v1'&&!this.channel)this.bind(e.channel);else e.channel.close();};
 }
 bind(channel){
  this.channel=channel;
  channel.onopen=()=>{if(!this.closed)this.callbacks.onOpen();};
  channel.onmessage=e=>{if(this.closed)return;const msg=decode(e.data);if(msg)this.callbacks.onMessage(msg);};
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
  this.bind(this.pc.createDataChannel('dead-relay-v1',{ordered:true}));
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
  const c=this.channel;
  if(this.closed||c?.readyState!=='open'||c.bufferedAmount>65536)return false;
  try{c.send(encode(type,data));return true;}catch{return false;}
 }
 close(reason='Session closed.'){
  if(this.closed)return;this.closed=true;this.cancelGather?.();
  this.channel?.close();this.pc.close();this.callbacks.onClose(reason);
 }
}
