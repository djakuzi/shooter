import {encode,decode,packSignal,unpackSignal} from './protocol.js';
import {iceConfig,gatherCandidates,candidateSummary} from './ice.js';
export class Peer{
 constructor({onStatus=()=>{},onDiagnostics=()=>{},onOpen=()=>{},onMessage=()=>{},onClose=()=>{},ice={}}={}){
  this.callbacks={onStatus,onDiagnostics,onOpen,onMessage,onClose};this.closed=false;this.channels={};this.opened=false;this.rtt=null;
  this.iceMode=ice.mode||'auto';this.gatherInfo=null;this.pc=new RTCPeerConnection(iceConfig(ice));
  this.pc.onconnectionstatechange=()=>{
   if(this.closed)return;
   const state=this.pc.connectionState;
   onStatus(state);this.reportDiagnostics();
   // A guest may start ICE checks before the host has even received its answer.
   // Never destroy pending signaling on failure; let the lobby retain codes and retry explicitly.
   if(state==='closed'||(state==='failed'&&this.opened))this.close('Connection lost.');
  };
  this.pc.oniceconnectionstatechange=()=>{if(!this.closed){this.reportDiagnostics();if(this.pc.iceConnectionState==='failed'&&this.pc.connectionState!=='failed'){onStatus('failed');if(this.opened)this.close('ICE connection lost.');}}};
  this.pc.onicegatheringstatechange=()=>this.reportDiagnostics();
  this.pc.onsignalingstatechange=()=>this.reportDiagnostics();
  this.pc.ondatachannel=e=>{const key=e.channel.label==='dead-relay-control-v3'?'control':e.channel.label==='dead-relay-state-v3'?'state':null;if(key&&!this.channels[key])this.bind(e.channel,key);else e.channel.close();};
 }
 reportDiagnostics(){
  if(this.closed)return;
  const pc=this.pc;
  this.callbacks.onDiagnostics({connection:pc.connectionState,ice:pc.iceConnectionState,gathering:pc.iceGatheringState,signaling:pc.signalingState,local:candidateSummary(pc.localDescription?.sdp),remote:candidateSummary(pc.remoteDescription?.sdp)});
 }
 bind(channel,key){
  this.channels[key]=channel;
  channel.onopen=()=>{if(!this.closed&&!this.opened&&Object.values(this.channels).filter(c=>c.readyState==='open').length===2){this.opened=true;this.callbacks.onOpen();this.statsTimer=setInterval(()=>this.sampleStats(),1000);}};
  channel.onmessage=e=>{if(this.closed)return;const msg=decode(e.data);if(msg&&((key==='control'&&msg.type==='rematch')||(key==='state'&&msg.type!=='rematch')))this.callbacks.onMessage(msg);};
  channel.onclose=()=>{if(!this.closed){if(this.opened)this.close('Peer disconnected.');else this.callbacks.onStatus('failed');}};
  channel.onerror=()=>{if(!this.closed){if(this.opened)this.close('Data channel error.');else this.callbacks.onStatus('failed');}};
  if(channel.readyState==='open')channel.onopen();
 }
 async gather(){
  if(this.closed)throw Error('Connection cancelled.');
  this.gatherInfo=await gatherCandidates(this.pc,{mode:this.iceMode,timeout:this.iceMode==='lan'?5000:18000,onCancel:cancel=>{this.cancelGather=cancel;}});this.reportDiagnostics();
 }
 async offer(){
  this.bind(this.pc.createDataChannel('dead-relay-control-v3',{ordered:true}),'control');
  this.bind(this.pc.createDataChannel('dead-relay-state-v3',{ordered:false,maxRetransmits:0}),'state');
  await this.pc.setLocalDescription(await this.pc.createOffer());await this.gather();
  return packSignal(this.pc.localDescription);
 }
 async answer(code){
  await this.pc.setRemoteDescription(unpackSignal(code,'offer'));
  await this.pc.setLocalDescription(await this.pc.createAnswer());await this.gather();
  return packSignal(this.pc.localDescription);
 }
 async accept(code){
  await this.pc.setRemoteDescription(unpackSignal(code,'answer'));this.reportDiagnostics();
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
