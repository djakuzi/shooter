import {chromium,firefox} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['scripts/serve.mjs'],{stdio:'inherit'});
const url='http://127.0.0.1:8080';
let chrome,fox;
try{
 for(let i=0;i<80;i++){try{if((await fetch(url+'/tests/network-harness.html')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 chrome=await chromium.launch({headless:true});
 fox=await firefox.launch({headless:true,firefoxUserPrefs:{'media.peerconnection.ice.obfuscate_host_addresses':false}});
 console.log('Chromium '+chrome.version()+' / Firefox '+fox.version());
 const a=await chrome.newPage(),b=await fox.newPage();
 for(const p of [a,b]){
  await p.goto(url+'/tests/network-harness.html');
  await p.evaluate(async()=>{
   const Native=window.RTCPeerConnection;
   window.RTCPeerConnection=class extends Native{constructor(config){super({...config,iceServers:[]});}};
   const {Peer}=await import('/apps/client/src/core/peer.js');
   window.received=[];window.linkOpen=false;window.linkClosed=false;
   window.peer=new Peer({onOpen:()=>{window.linkOpen=true;},onMessage:m=>window.received.push(m),onClose:()=>{window.linkClosed=true;}});
  });
 }
 const offer=await a.evaluate(()=>window.peer.offer());
 const answer=await b.evaluate(code=>window.peer.answer(code),offer);
 await a.evaluate(code=>window.peer.accept(code),answer);
 await Promise.all([a,b].map(p=>p.waitForFunction(()=>window.linkOpen,{},{timeout:30000})));
 await b.evaluate(async()=>{const {idle}=await import('/game/src/rules.js');window.testInput={...idle(),seq:42,jump:true,pulse:true,ready:true};});
 for(let i=0;i<5;i++){await b.evaluate(()=>window.peer.send('input',window.testInput));await new Promise(r=>setTimeout(r,50));}
 await a.waitForFunction(()=>window.received.some(m=>m.type==='input'&&m.data.seq===42&&m.data.jump&&m.data.ready),{},{timeout:10000});
 await a.evaluate(async()=>{const {newMatch}=await import('/game/src/rules.js');window.testState=newMatch(4);window.testState.players.alpha.hp=75;});
 for(let i=0;i<5;i++){await a.evaluate(()=>window.peer.send('state',window.testState));await new Promise(r=>setTimeout(r,50));}
 await b.waitForFunction(()=>window.received.some(m=>m.type==='state'&&m.data.epoch===4&&m.data.players.alpha.hp===75),{},{timeout:10000});
 assert.equal(await b.evaluate(()=>window.peer.send('rematch')),true);
 await a.waitForFunction(()=>window.received.some(m=>m.type==='rematch'),{},{timeout:10000});
 await b.evaluate(()=>window.peer.close());
 await a.waitForFunction(()=>window.linkClosed,{},{timeout:15000});
 console.log('Cross-browser WebRTC: Chromium ↔ Firefox, two v3 data channels, input, snapshot, reliable control and disconnect passed (local host ICE).');
}finally{await Promise.allSettled([chrome?.close(),fox?.close()]);server.kill();}
