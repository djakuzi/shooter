import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn(process.execPath,['scripts/serve.mjs'],{stdio:'inherit'});
const url='http://127.0.0.1:8080';
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const errors=[];
 async function page(quality='medium'){
  const c=await browser.newContext({viewport:{width:1280,height:720}});
  await c.route('https://cdnjs.cloudflare.com/ajax/libs/babylonjs/7.54.3/babylon.js',r=>r.fulfill({path:'/tmp/babylon.js',contentType:'text/javascript'}));
  await c.addInitScript(q=>{
   try{localStorage.setItem('dead-relay-quality',q);}catch{}
   // Native RTC is used; select LAN explicitly in the lobby.
  },quality);
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.locator('#menu:not([hidden])').waitFor({timeout:90000});return p;
 }
 let a=await page();await a.screenshot({path:'/tmp/dead-relay-menu.png'});
 assert.equal(await a.evaluate(()=>BABYLON.EngineStore.LastCreatedScene.metadata.relayAsset),'gltf');
 await a.locator('#training').click();await a.locator('#hud:not([hidden])').waitFor();
 await a.locator('#pause:not([hidden])').waitFor();await a.screenshot({path:'/tmp/dead-relay-training.png'});
 await a.locator('#resume').click();
 await a.waitForFunction(()=>document.pointerLockElement===document.querySelector('#arena'),{},{timeout:45000});
 await a.waitForFunction(()=>document.querySelector('#clock').textContent!=='01:00',{},{timeout:60000});
 assert.ok(await a.evaluate(()=>Math.abs(BABYLON.EngineStore.LastCreatedScene.activeCamera.rotation.x)<.15),'camera remains level on initial pointer capture');
 await a.screenshot({path:'/tmp/dead-relay-active.png'});
 const start=await a.evaluate(()=>BABYLON.EngineStore.LastCreatedScene.activeCamera.position.asArray());
 await a.keyboard.down('w');await a.waitForFunction(pos=>{const c=BABYLON.EngineStore.LastCreatedScene.activeCamera.position;return Math.hypot(c.x-pos[0],c.z-pos[2])>.25;},start,{timeout:30000});await a.keyboard.up('w');
 const fov=await a.evaluate(()=>BABYLON.EngineStore.LastCreatedScene.activeCamera.fov);
 await a.mouse.down({button:'right'});await a.waitForFunction(f=>BABYLON.EngineStore.LastCreatedScene.activeCamera.fov<f*.9,fov,{timeout:30000});await a.mouse.up({button:'right'});
 await a.keyboard.down('q');await a.waitForFunction(()=>document.querySelector('#pulse-status').classList.contains('active'),{},{timeout:45000});await a.keyboard.up('q');
 await a.keyboard.down('2');await a.waitForFunction(()=>document.querySelector('#weapon-name').textContent==='SIGNAL-7',{},{timeout:45000});await a.keyboard.up('2');
 await a.keyboard.down('1');await a.waitForFunction(()=>document.querySelector('#weapon-name').textContent==='M-09 CARBINE',{},{timeout:45000});await a.keyboard.up('1');
 await a.mouse.down();
 await a.waitForFunction(()=>Number(document.querySelector('#ammo').textContent)<12,{},{timeout:45000});
 await a.mouse.up();
 await a.keyboard.down('r');
 await a.waitForFunction(()=>document.querySelector('#reload-status').textContent==='RELOADING',{},{timeout:30000});
 await a.keyboard.up('r');
 await a.waitForFunction(()=>document.querySelector('#ammo').textContent==='12',{},{timeout:45000});
 await a.evaluate(()=>document.exitPointerLock());
 await a.locator('#pause:not([hidden])').waitFor();
 await a.locator('#leave').click();await a.locator('#menu:not([hidden])').waitFor();
 await a.context().close();a=await page('low');const b=await page('low');
 await a.locator('#host').click();await a.locator('#ice-settings summary').click();await a.locator('#ice-mode').selectOption('lan');await a.locator('#signal-action').click();
 await a.waitForFunction(()=>document.querySelector('#outgoing').value.length>100,{},{timeout:60000});
 assert.match(await a.locator('#connection-status').textContent(),/LAN ONLY/);
 await a.locator('#restart-link').click();await a.locator('#signal-action').click();
 await a.waitForFunction(()=>document.querySelector('#outgoing').value.length>100,{},{timeout:60000});
 const offer=await a.locator('#outgoing').inputValue();
 await b.locator('#join').click();await b.locator('#ice-settings summary').click();await b.locator('#ice-mode').selectOption('lan');await b.locator('#incoming').fill(offer);await b.locator('#signal-action').click();
 await b.waitForFunction(()=>document.querySelector('#outgoing').value.length>100,{},{timeout:60000});
 await a.locator('#incoming').fill(await b.locator('#outgoing').inputValue());await a.locator('#signal-action').click();
 await a.locator('#hud:not([hidden])').waitFor({timeout:30000});await b.locator('#hud:not([hidden])').waitFor({timeout:30000});
 await b.waitForFunction(()=>document.querySelector('#network').textContent.startsWith('P2P / GUEST'),{},{timeout:60000});
 await b.locator('#resume:not([hidden])').waitFor({timeout:30000});
 assert.equal(await b.locator('#pause-title').textContent(),'Engage.');
 assert.ok((await a.locator('#network').textContent()).startsWith('P2P / HOST'));
 await b.screenshot({path:'/tmp/dead-relay-peer.png'});
 await b.locator('#resume').click();
 await b.waitForFunction(()=>document.pointerLockElement===document.querySelector('#arena'),{},{timeout:45000});
 await b.evaluate(()=>document.exitPointerLock());await b.locator('#pause:not([hidden])').waitFor();
 // Both remote operators cannot hold OS pointer lock in one headless browser.
 // Emulate readiness only; the training path above exercises real pointer lock.
 for(const p of [a,b])await p.evaluate(()=>{
  Object.defineProperty(document,'pointerLockElement',{configurable:true,get:()=>document.querySelector('#arena')});
  document.dispatchEvent(new Event('pointerlockchange'));
 });
 await a.waitForFunction(()=>document.querySelector('#clock').textContent!=='01:00',{},{timeout:90000});
 await b.waitForFunction(()=>document.querySelector('#clock').textContent!=='01:00',{},{timeout:90000});
 await b.evaluate(()=>document.dispatchEvent(new MouseEvent('mousedown',{button:0})));
 await b.waitForFunction(()=>Number(document.querySelector('#ammo').textContent)<12,{},{timeout:45000});
 await b.evaluate(()=>document.dispatchEvent(new MouseEvent('mouseup',{button:0})));
 for(const p of [a,b])await p.evaluate(()=>{
  delete document.pointerLockElement;document.dispatchEvent(new Event('pointerlockchange'));
 });
 await b.locator('#leave').click();await a.locator('#menu:not([hidden])').waitFor({timeout:45000});
 assert.deepEqual(errors,[]);
 console.log('Browser smoke: Babylon rendering, actual training pointer lock, movement/ADS, pulse/weapon switch, fire/reload, two local WebRTC peers, simulated dual readiness, guest fire, snapshot and disconnect passed.');
}finally{await browser?.close();server.kill();}
