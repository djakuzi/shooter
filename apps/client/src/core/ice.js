export const DEFAULT_STUN=Object.freeze(['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']);
export function iceConfig({mode='auto',url='',username='',credential=''}={}){
 if(mode==='lan')return {iceServers:[]};
 if(mode==='turn'){
  url=url.trim();
  if(!/^turns?:[^\s,/?#@]+(?:\?transport=(?:udp|tcp))?$/i.test(url)||!username.trim()||!credential)throw Error('Enter a valid TURN URL, username and temporary credential.');
  return {iceServers:[{urls:url,username:username.trim(),credential}],iceTransportPolicy:'relay'};
 }
 if(mode!=='auto')throw Error('Unknown ICE mode.');
 return {iceServers:DEFAULT_STUN.map(urls=>({urls}))};
}
export function candidateSummary(sdp=''){
 const counts={host:0,srflx:0,prflx:0,relay:0};
 for(const line of sdp.split(/\r?\n/)){
  const type=/^a=candidate:.*\styp\s(host|srflx|prflx|relay)(?:\s|$)/i.exec(line)?.[1]?.toLowerCase();
  if(type)counts[type]++;
 }
 return {...counts,total:Object.values(counts).reduce((a,b)=>a+b,0)};
}
export function gatherCandidates(pc,{timeout=18000,mode='auto',onCancel=()=>{}}={}){
 return new Promise((resolve,reject)=>{
  let timer,settled=false;
  const cleanup=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',changed);onCancel(null);};
  const finish=timedOut=>{
   if(settled)return;settled=true;cleanup();
   const counts=candidateSummary(pc.localDescription?.sdp);
   if(mode==='turn'&&!counts.relay){reject(Error('No TURN relay candidate. Check the TURN URL, temporary credentials and network.'));return;}
   if(!counts.total){reject(Error('No ICE candidates available. Try another network, allow WebRTC, or configure TURN.'));return;}
   resolve({...counts,timedOut,mode});
  };
  const changed=()=>{if(pc.iceGatheringState==='complete')finish(false);};
  const cancel=()=>{if(settled)return;settled=true;cleanup();reject(Error('Connection cancelled.'));};
  pc.addEventListener('icegatheringstatechange',changed);
  timer=setTimeout(()=>finish(true),timeout);onCancel(cancel);changed();
 });
}
export function describeGather(info){
 const prefix=info.timedOut?'PARTIAL ICE / ':'ICE READY / ';
 if(info.relay)return prefix+'RELAY ROUTE AVAILABLE';
 if(info.srflx||info.prflx)return prefix+'PUBLIC ROUTE AVAILABLE';
 if(info.mode==='lan')return prefix+'LAN ONLY';
 return prefix+'HOST ROUTES ONLY · INTERNET LINK MAY REQUIRE TURN';
}
