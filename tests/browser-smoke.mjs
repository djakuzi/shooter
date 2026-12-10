import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['scripts/serve.mjs'],{stdio:'inherit'});
const url='http://127.0.0.1:8080';
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const errors=[];
 async function page(){
  const c=await browser.newContext({viewport:{width:1280,height:720}});
  await c.route('https://cdnjs.cloudflare.com/ajax/libs/babylonjs/7.54.3/babylon.js',r=>r.fulfill({path:'/tmp/babylon.js',contentType:'text/javascript'}));
  await c.addInitScript(()=>{
   const Native=window.RTCPeerConnection;
   window.RTCPeerConnection=class extends Native{constructor(config){super({...config,iceServers:[]});}};
  });
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.locator('#menu:not([hidden])').waitFor({timeout:30000});return p;
 }
 const a=await page();await a.screenshot({path:'/tmp/dead-relay-menu.png'});
 await a.locator('#training').click();await a.locator('#hud:not([hidden])').waitFor();
 await a.locator('#pause:not([hidden])').waitFor();await a.screenshot({path:'/tmp/dead-relay-training.png'});
 await a.locator('#leave').click();await a.locator('#menu:not([hidden])').waitFor();
 const b=await page();
 await a.locator('#host').click();await a.locator('#signal-action').click();
 await a.waitForFunction(()=>document.querySelector('#outgoing').value.length>100,{},{timeout:20000});
 const offer=await a.locator('#outgoing').inputValue();
 await b.locator('#join').click();await b.locator('#incoming').fill(offer);await b.locator('#signal-action').click();
 await b.waitForFunction(()=>document.querySelector('#outgoing').value.length>100,{},{timeout:20000});
 await a.locator('#incoming').fill(await b.locator('#outgoing').inputValue());await a.locator('#signal-action').click();
 await a.locator('#hud:not([hidden])').waitFor({timeout:30000});await b.locator('#hud:not([hidden])').waitFor({timeout:30000});
 await b.waitForFunction(()=>document.querySelector('#network').textContent==='P2P / GUEST',{},{timeout:30000});
 assert.equal(await a.locator('#network').textContent(),'P2P / HOST');
 await b.screenshot({path:'/tmp/dead-relay-peer.png'});
 await b.locator('#leave').click();await a.locator('#menu:not([hidden])').waitFor({timeout:15000});
 assert.deepEqual(errors,[]);
 console.log('Browser smoke: Babylon rendering, training, two local WebRTC peers, snapshot and disconnect passed.');
}finally{await browser?.close();server.kill();}
