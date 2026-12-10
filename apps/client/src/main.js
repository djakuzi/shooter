import {ArenaView} from '../../../engine/src/render/arena-view.js';
import {BLOCKS,BOUNDS,RELAY} from '../../../game/src/arena.js';
import {newMatch,step,idle,RULES} from '../../../game/src/rules.js';
import {botInput} from '../../../game/src/bot.js';
import {Peer} from './core/peer.js';
import {describeGather} from './core/ice.js';
import {Input} from './core/input.js';
import {WEAPONS,weaponOf} from '../../../game/src/weapons.js';
import {FixedClock} from './core/clock.js';
import {Prediction} from './core/prediction.js';
import {GameAudio} from './core/audio.js';

const $=id=>document.getElementById(id);
const show=(id,v)=>$(id).hidden=!v;
const label=(id,v)=>{$(id).textContent=v;};
const canvas=$('arena');
const setting=(key,fallback)=>{try{return localStorage.getItem('dead-relay-'+key)??fallback;}catch{return fallback;}};
const save=(key,value)=>{try{localStorage.setItem('dead-relay-'+key,String(value));}catch{}};
const prediction=new Prediction();
let view,input,audio,peer=null,mode='menu',role='alpha',state=null,remoteInput=null,remoteAt=0,acc=0,sendAt=0,prevTick=-1,lastEvent=0,lastHp=100,aimRound=-1,aimPhase='',lastPhase='',started=false,signalStage='',signalAttempt=0,linkFailed=false,noticeTimer,linkTimer,hitUntil=0,damageUntil=0,pulseUntil=0,pulseText='',lastRelay=false,lastShotAt=0,lastFootstep=0,lastReload=0,enemyFootstep=0,combatUntil=0,combatText='',ledgerSize=-1;
function notice(message){
 label('notice',message);show('notice',true);clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>show('notice',false),4500);
}
function clearPeer(){
 signalAttempt++;clearTimeout(linkTimer);const old=peer;peer=null;old?.close();
}
function menu(message){
 clearPeer();$('turn-secret').value='';$('turn-user').value='';$('turn-url').value='';input?.release();mode='menu';state=null;
 show('menu',true);show('connect',false);show('hud',false);show('pause',false);
 if(message)notice(message);
}
function resetTracking(){
 prediction.reset();started=false;acc=0;sendAt=0;prevTick=-1;lastEvent=0;lastHp=100;aimRound=-1;aimPhase='';lastPhase='';remoteInput=null;remoteAt=0;hitUntil=0;damageUntil=0;pulseUntil=0;pulseText='';lastRelay=false;lastShotAt=0;lastFootstep=0;lastReload=0;enemyFootstep=0;combatUntil=0;combatText='';ledgerSize=-1;
}
function startMatch(nextMode){
 clearTimeout(linkTimer);$('turn-secret').value='';$('turn-user').value='';$('turn-url').value='';mode=nextMode;role=mode==='guest'?'bravo':'alpha';resetTracking();
 state=mode==='guest'?null:newMatch();
 show('menu',false);show('connect',false);show('hud',true);show('pause',true);
 if(state)input.setAim(state.players[role].yaw);
 refreshPause();
}
function refreshPause(){
 if(!['training','host','guest'].includes(mode))return;
 const finished=state?.phase==='finished',waiting=!state;
 show('pause',!input.locked||finished||waiting);
 show('announcement',input.locked&&!finished&&!waiting);
 show('match-report',finished);if(finished){
  const stats=state.stats[role];label('accuracy',stats.shots?Math.round(stats.hits/stats.shots*100)+'%':'—');label('total-damage',stats.damage);label('wins-detail',stats.kills+' / '+stats.captures);
  const won=state.winner===role;
  label('pause-kicker','TRANSMISSION COMPLETE');label('pause-title',won?'Station secured.':'Signal lost.');
  const other=role==='alpha'?'bravo':'alpha';
  label('pause-info','Final score '+state.score[role]+' : '+state.score[other]+'.');
 }else{
  label('pause-kicker',mode==='training'?'LOCAL TRAINING':'DIRECT DUEL');
  label('pause-title',waiting?'Link established.':'Engage.');
  label('pause-info',waiting?'Waiting for the host snapshot.':mode==='training'?'Capture the mouse. Escape pauses training.':'Capture the mouse. The round continues while the cursor is released.');
 }
 show('resume',!finished&&!waiting);show('rematch',finished);
}
function resetMatch(){
 if(mode==='guest'){if(!peer?.send('rematch'))notice('Unable to request rematch.');return;}
 if(!state||state.phase!=='finished')return;
 state=newMatch(state.epoch+1);resetTracking();input.setAim(state.players[role].yaw);refreshPause();
}
function iceOptions(){return {mode:$('ice-mode').value,url:$('turn-url').value,username:$('turn-user').value,credential:$('turn-secret').value};}
function showLinkFailure(reason){
 linkFailed=true;clearTimeout(linkTimer);show('restart-link',true);
 const hasCode=!!$('outgoing').value;
 if(hasCode){show('outgoing-group',true);show('signal-action',false);$('incoming').readOnly=true;
  label('connect-info',signalStage.startsWith('guest')?'Your answer is preserved. If the host has not applied it yet, send it now. If the link cannot recover, both players must exchange fresh codes.':'Your codes are preserved. If the link cannot recover, start a fresh exchange on both devices.');
 }
 label('connection-status',reason+(hasCode?' · CODES KEPT':' · RETRY OR START FRESH'));
}
function showIceDiagnostics(d){
 const counts=c=>'host '+c.host+' / public '+(c.srflx+c.prflx)+' / relay '+c.relay;
 label('ice-diagnostics','RTC '+d.connection+' · ICE '+d.ice+' · GATHER '+d.gathering+' · SIGNAL '+d.signaling+' | LOCAL '+counts(d.local)+' | REMOTE '+counts(d.remote));
 show('ice-diagnostics',true);
}
function createPeer(which){
 let p;
 p=new Peer({
  ice:iceOptions(),
  onStatus:status=>{
   if(peer!==p)return;
   if(mode==='connect'){
    if(status==='failed'){showLinkFailure('ICE CHECK FAILED');return;}
    if(status==='disconnected'){if(!linkFailed&&signalStage==='host-wait')label('connection-status','LINK INTERRUPTED / WAITING FOR RECOVERY');return;}
    if(status==='connecting'&&signalStage==='host-wait'&&!linkFailed)label('connection-status','NEGOTIATING DIRECT LINK…');
   }else if(status==='disconnected')notice('Connection interrupted. Waiting for recovery.');
  },
  onDiagnostics:d=>{if(peer===p&&mode==='connect')showIceDiagnostics(d);},
  onOpen:()=>{if(peer===p&&mode==='connect')startMatch(which);},
  onClose:reason=>{if(peer!==p)return;if(mode==='connect'){peer=null;showLinkFailure(reason);}else menu(reason);},
  onMessage:m=>{
   if(peer!==p)return;
   if(mode==='host'&&m.type==='input'&&m.data.epoch===state?.epoch&&(!remoteInput||m.data.seq>=remoteInput.seq)){remoteInput=m.data;remoteAt=performance.now();}
   if(mode==='host'&&m.type==='rematch'&&state?.phase==='finished')resetMatch();
   if(mode==='guest'&&m.type==='state'){
    if(state&&m.data.epoch<state.epoch)return;
    if(state&&m.data.epoch>state.epoch)resetTracking();
    else if(state&&(m.data.tick<state.tick||(m.data.tick===state.tick&&m.data.eventId<state.eventId)))return;
    const initial=!state||m.data.epoch!==state.epoch;
    state=m.data;prediction.receive(state,role,performance.now());if(initial)refreshPause();
   }
  }
 });
 peer=p;return p;
}
function connection(which){
 if(!window.RTCPeerConnection){notice('WebRTC is not available in this browser.');return;}
 clearPeer();linkFailed=false;audio.unlock();mode='connect';signalStage=which==='host'?'host-offer':'guest-answer';
 show('menu',false);show('connect',true);show('signal-action',true);show('outgoing-group',false);show('incoming-group',which==='guest');
 $('incoming').value='';$('incoming').readOnly=false;$('outgoing').value='';$('signal-action').disabled=false;show('ice-diagnostics',false);show('restart-link',false);show('ice-settings',true);$('ice-settings').open=false;$('ice-mode').disabled=false;
 label('connect-title',which==='host'?'Host duel':'Join duel');
 label('connect-info',which==='host'?'Generate an offer and send it privately to your opponent.':'Paste the offer received from the host, then generate your answer.');
 label('incoming-label','Host offer');label('signal-action',which==='host'?'Generate offer':'Generate answer');
 label('connection-status','AWAITING INPUT');
}
$('ice-mode').onchange=()=>show('turn-fields',$('ice-mode').value==='turn');
$('restart-link').onclick=()=>connection(signalStage.startsWith('host')?'host':'guest');
$('host').onclick=()=>connection('host');$('join').onclick=()=>connection('guest');$('back').onclick=()=>menu();
$('training').onclick=()=>{audio.unlock();startMatch('training');};
$('signal-action').onclick=async()=>{
 const button=$('signal-action');if(button.disabled)return;button.disabled=true;const stage=signalStage;let p,attempt=signalAttempt;
 try{
  label('connection-status','DISCOVERING ICE ROUTES…');$('ice-mode').disabled=true;
  if(stage==='host-offer'){
   linkFailed=false;clearPeer();attempt=signalAttempt;p=createPeer('host');const code=await p.offer();if(peer!==p||mode!=='connect')return;
   $('outgoing').value=code;show('outgoing-group',true);label('outgoing-label','Your offer · send to opponent');
   show('incoming-group',true);label('incoming-label','Opponent answer');label('signal-action','Connect');
   label('connect-info','Send the offer. Paste the answer you receive, then connect.');
   signalStage='host-accept';show('ice-settings',false);show('restart-link',true);
   if(linkFailed)showLinkFailure('ICE CHECK FAILED');else label('connection-status','OFFER READY · '+describeGather(p.gatherInfo));
  }else if(stage==='guest-answer'){
   linkFailed=false;clearPeer();attempt=signalAttempt;p=createPeer('guest');const code=await p.answer($('incoming').value);if(peer!==p||mode!=='connect')return;
   $('outgoing').value=code;show('outgoing-group',true);label('outgoing-label','Your answer · send to host');
   show('incoming-group',true);$('incoming').readOnly=true;show('signal-action',false);signalStage='guest-wait';
   label('connect-info','Copy your answer and send it to the host. Keep this tab open while the host applies it.');
   show('ice-settings',false);show('restart-link',true);
   if(linkFailed)showLinkFailure('ICE CHECK FAILED');else label('connection-status','ANSWER READY / WAITING FOR HOST · '+describeGather(p.gatherInfo));
  }else if(stage==='host-accept'){
   p=peer;if(!p)throw Error('Connection closed. Start a fresh exchange.');await p.accept($('incoming').value);if(peer!==p||mode!=='connect')return;
   signalStage='host-wait';$('incoming').readOnly=true;show('signal-action',false);
   if(linkFailed)showLinkFailure('ICE CHECK FAILED');else{
    label('connection-status','NEGOTIATING DIRECT LINK…');
    linkTimer=setTimeout(()=>{if(mode==='connect'&&peer===p)showLinkFailure('LINK NOT ESTABLISHED AFTER 45S');},45000);
   }
  }
 }catch(e){
  if(mode==='connect'&&attempt===signalAttempt&&(!p||peer===p)){label('connection-status',e.message||'Connection failed.');if(stage!=='host-accept'){clearPeer();attempt=signalAttempt;}}
 }finally{if(mode==='connect'&&attempt===signalAttempt){button.disabled=false;$('ice-mode').disabled=false;}}
};
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('outgoing').value);notice('Connection code copied.');}
 catch{$('outgoing').focus();$('outgoing').select();notice('Press Ctrl+C to copy the selected code.');}
};
$('resume').onclick=()=>{
 if(!state||state.phase==='finished')return;
 audio.unlock();try{const result=input.request();result?.catch(()=>notice('Mouse capture was denied. Click Enter arena again.'));}catch{notice('Mouse capture unavailable.');}
};
$('leave').onclick=()=>menu();$('rematch').onclick=()=>resetMatch();
$('sensitivity').oninput=e=>{if(input)input.sensitivity=.0006+Number(e.target.value)*.0004;save('sensitivity',e.target.value);};
$('sound').onchange=e=>{if(audio)audio.enabled=e.target.checked;save('sound',e.target.checked);};
$('volume').oninput=e=>{if(audio)audio.volume=Number(e.target.value)/100;save('volume',e.target.value);};
document.addEventListener('pointerlockchange',()=>refreshPause());
document.addEventListener('pointerlockerror',()=>notice('Mouse capture failed. Use a desktop browser.'));
function updateHud(s,t){
 const p=s.players[role],other=s.players[role==='alpha'?'bravo':'alpha'];
 label('own-score',s.score[role]);label('enemy-score',s.score[other.id]);label('round-no','ROUND '+String(s.round).padStart(2,'0'));
 const seconds=Math.ceil(s.time);label('clock',String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));
 label('network',mode==='training'?'LOCAL / BOT':'P2P / '+(mode==='host'?'HOST':'GUEST')+(peer?.rtt!=null?' · '+peer.rtt+' ms':''));
 label('hp',p.hp);$('health-bar').style.width=p.hp+'%';label('ammo',String(p.ammo).padStart(2,'0'));
 label('movement-status',p.slide>0?'SLIDING':p.slideCooldown>0?'SLIDE / RECOVERY':p.crouch>.5?'CROUCHED':'FIELD READY');
 show('combat-feedback',t<combatUntil);label('combat-feedback',combatText);
 const ledgerKey=s.ledger.length+':'+s.ledger.map(e=>e.round+e.winner+e.reason).join('|');
 if(ledgerSize!==ledgerKey||$('round-feed').dataset.epoch!==String(s.epoch)){
  $('round-feed').replaceChildren(...s.ledger.map(e=>{const el=document.createElement('i');el.className=e.winner===role?'win':e.winner?'loss':'';el.textContent=e.winner===null?'D':e.winner===role?(e.reason==='relay secured'?'R':'W'):'L';el.title=e.reason;return el;}));$('round-feed').dataset.epoch=s.epoch;ledgerSize=ledgerKey;
 }
 const w=weaponOf(p);label('weapon-name',w.name);label('mag-size',' / '+String(w.mag).padStart(2,'0'));
 for(let i=0;i<12;i++){const pip=$('ammo-pips').children[i];pip.hidden=i>=w.mag;pip.classList.toggle('loaded',i<p.ammo);}
 label('heading',['N','NE','E','SE','S','SW','W','NW'][((Math.round(input.yaw/(Math.PI/4))+8)%8)]+' / '+String(Math.round((input.yaw*180/Math.PI+360)%360)).padStart(3,'0')+'°');
 label('pulse-status',t<pulseUntil?pulseText:p.pulse>0?'PULSE / '+Math.ceil(p.pulse)+'S':'Q / PULSE READY');
 $('pulse-status').classList.toggle('active',t<pulseUntil);
 label('reload-status',p.reload>0?'RELOADING':p.ammo===0?'EMPTY / R':'READY');
 const active=s.time<=48,inside=q=>Math.hypot(q.x,q.z)<=RELAY.r&&q.y<.5;
 label('relay-label',!active?'RELAY ONLINE IN '+Math.max(0,Math.ceil(s.time-48))+'S':inside(p)&&inside(other)?'RELAY CONTESTED':inside(p)?'SECURING RELAY':inside(other)?'ENEMY CAPTURING':'RELAY ACTIVE');
 $('own-relay').style.width=(p.relay/5*49)+'%';$('enemy-relay').style.width=(other.relay/5*49)+'%';
 label('announcement',s.phase==='countdown'?(s.phaseLeft===2.5?'WAITING FOR OPERATORS':'READY / '+Math.max(1,Math.ceil(s.phaseLeft))):s.phase==='intermission'?(s.winner===null?'DRAW':s.winner===role?'ROUND SECURED':'ROUND LOST'):'');
 if(p.hp<lastHp)damageUntil=t+.22;lastHp=p.hp;
 $('reticle').classList.toggle('ads',input.aim);$('damage').classList.toggle('flash',t<damageUntil);$('reticle').classList.toggle('hit',t<hitUntil);
}
function syncAim(){
 if(!state)return;
 if(state.tick<prevTick){lastEvent=0;aimRound=-1;}
 if(aimRound!==state.round||(state.phase==='countdown'&&aimPhase!=='countdown')){
  input.setAim(state.players[role].yaw);aimRound=state.round;lastHp=100;
 }
 aimPhase=state.phase;
}
function tick(dt){
 if(!state||!['host','guest','training'].includes(mode))return;
 syncAim();input.seq++;
 const current={...input.read(),ready:input.locked,epoch:state.epoch,viewTick:mode==='guest'?prediction.viewTick:-1};
 const t=performance.now()/1000;
 if(mode==='host'||mode==='training'){
  if(!started&&input.locked&&(mode==='training'||(remoteInput?.ready&&performance.now()-remoteAt<650)))started=true;
  if(started&&(mode!=='training'||input.locked)){
   const b=mode==='training'?botInput(state,'bravo',$('difficulty').value):performance.now()-remoteAt<650&&remoteInput?remoteInput:{...idle(state.players.bravo.yaw,state.players.bravo.pitch),loadout:state.players.bravo.primary};
   step(state,{alpha:current,bravo:b},dt);
  }
 }else prediction.predict(current,dt);
 if((mode==='host'||mode==='guest')&&t-sendAt>=.033){
  peer?.send(mode==='host'?'state':'input',mode==='host'?state:current);sendAt=t;
 }
}
function frame(dt,t){
 if(mode==='menu'||mode==='connect'||!state){view.menu(t);if(mode==='guest')refreshPause();return;}
 syncAim();const current=input.read();
 for(const e of state.events){
  if(e.id<=lastEvent)continue;lastEvent=e.id;
  if(e.type==='shot'){view.shot(e,role);audio.shot(e.player===role,e.weapon,e.from,state.players[role]);if(e.player===role&&e.target){hitUntil=t+.17;combatUntil=t+.55;combatText='HIT / '+e.damage;audio.hit();}}
  if(e.type==='round'){audio.round(e.winner===role);combatUntil=t+1.3;combatText=e.reason.toUpperCase();}
  if(e.type==='pulse'){audio.pulse(e.player===role);pulseUntil=t+1.6;pulseText=e.player===role?(e.sector<0?'NO CONTACT':'CONTACT / '+['N','NE','E','SE','S','SW','W','NW'][e.sector]):'ENEMY SIGNAL DETECTED';}
 }
 if(state.phase==='finished'&&input.locked)input.release();
 if(state.phase!==lastPhase)refreshPause();
 prevTick=state.tick;lastPhase=state.phase;
 const own=state.players[role];if(state.phase==='live'&&own.hp>0&&Math.hypot(own.vx,own.vz)>1.4&&Math.abs(own.vy)<.12&&t-lastFootstep>(own.crouch>.5?.52:.32)){audio.footstep();lastFootstep=t;}
 const enemy=state.players[role==='alpha'?'bravo':'alpha'];if(state.phase==='live'&&enemy.hp>0&&Math.hypot(enemy.vx,enemy.vz)>1.4&&Math.abs(enemy.vy)<.12&&t-enemyFootstep>(enemy.crouch>.5?.54:.34)){audio.remoteStep(enemy,own);enemyFootstep=t;}
 if(own.reload>0&&lastReload===0)audio.reload();lastReload=own.reload;
 if(state.time<=48&&state.phase==='live'&&!lastRelay){audio.pulse(true);lastRelay=true;}if(state.phase==='countdown')lastRelay=false;
 view.match(mode==='guest'?prediction.render(state,role,performance.now()):state,role,current,dt);updateHud(state,t);
}
try{
 if(!window.BABYLON)throw Error('Arena runtime could not load. Check your internet connection and reload.');
 if(matchMedia('(pointer:coarse)').matches&&window.innerWidth<1100)throw Error('DEAD RELAY requires a desktop browser with a mouse and keyboard.');
 if(!window.BABYLON.Engine.isSupported())throw Error('WebGL is not available. Enable hardware acceleration or use another desktop browser.');
 view=new ArenaView(window.BABYLON,canvas,{blocks:BLOCKS,bounds:BOUNDS,relay:RELAY});
 await view.loadArt();
 input=new Input(canvas);audio=new GameAudio();
 for(let i=0;i<12;i++)$('ammo-pips').append(document.createElement('i'));
 for(const key of ['loadout','difficulty','sensitivity','fov','quality','volume']){
  const el=$(key),value=setting(key,el.value);
  if(el.tagName==='SELECT'&&!Array.from(el.options).some(o=>o.value===value))continue;
  if(el.type==='range'&&(!Number.isFinite(Number(value))||Number(value)<Number(el.min)||Number(value)>Number(el.max)))continue;
  el.value=value;
 }
 $('sound').checked=setting('sound','true')==='true';
 input.loadout=$('loadout').value;input.sensitivity=.0006+Number($('sensitivity').value)*.0004;
 audio.volume=Number($('volume').value)/100;audio.enabled=$('sound').checked;view.baseFov=Number($('fov').value)*Math.PI/180;view.quality($('quality').value);
 $('loadout').onchange=e=>{input.loadout=e.target.value;save('loadout',e.target.value);};$('difficulty').onchange=e=>save('difficulty',e.target.value);
 $('fov').oninput=e=>{view.baseFov=Number(e.target.value)*Math.PI/180;save('fov',e.target.value);};
 $('quality').onchange=e=>{view.quality(e.target.value);save('quality',e.target.value);};
 show('boot',false);menu();new FixedClock(tick).start();view.start(frame);
}catch(e){label('boot-detail',e.message);console.error(e);}
