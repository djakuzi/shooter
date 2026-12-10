import {ArenaView} from '../../../engine/src/render/arena-view.js';
import {BLOCKS,BOUNDS,RELAY} from '../../../game/src/arena.js';
import {newMatch,step,idle,RULES} from '../../../game/src/rules.js';
import {botInput} from '../../../game/src/bot.js';
import {Peer} from './core/peer.js';
import {Input} from './core/input.js';
import {GameAudio} from './core/audio.js';
import {FixedClock} from './core/clock.js';
import {ClientSync} from './core/sync.js';
import {WEAPONS,weaponFor} from '../../../game/src/weapons.js';
import {angle} from '../../../engine/src/geometry.js';

const $=id=>document.getElementById(id);
const show=(id,v)=>$(id).hidden=!v;
const label=(id,v)=>{$(id).textContent=v;};
const canvas=$('arena');
let view,input,audio,clock,peer=null,mode='menu',role='alpha',state=null,remoteInput=null,remoteAt=0,remoteQueue=[],remoteSeq=0,sendAt=0,lastEvent=0,lastHp=100,aimRound=-1,aimPhase='',lastPhase='',started=false,signalStage='',noticeTimer,linkTimer,hitUntil=0,damageUntil=0,pulseWarningUntil=0,rtt=null,lastStats=0,lastSnapshotAt=0;
const sync=new ClientSync();
function notice(message){
 label('notice',message);show('notice',true);clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>show('notice',false),4500);
}
function clearPeer(){
 clearTimeout(linkTimer);const old=peer;peer=null;old?.close();
}
function menu(message){
 clearPeer();input?.release();mode='menu';state=null;
 show('menu',true);show('connect',false);show('hud',false);show('pause',false);
 if(message)notice(message);
}
function resetTracking(){
 started=false;sendAt=0;lastEvent=0;lastHp=100;aimRound=-1;aimPhase='';lastPhase='';remoteInput=null;remoteQueue=[];remoteSeq=0;remoteAt=0;hitUntil=0;damageUntil=0;pulseWarningUntil=0;rtt=null;lastSnapshotAt=0;sync.reset();
}
function startMatch(nextMode){
 clearTimeout(linkTimer);mode=nextMode;role=mode==='guest'?'bravo':'alpha';resetTracking();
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
 if(finished){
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
function createPeer(which){
 clearPeer();
 let p;
 p=new Peer({
  onStatus:status=>{
   if(peer!==p)return;
   if(mode==='connect')label('connection-status','LINK / '+status.toUpperCase());
   if(status==='disconnected')notice('Connection interrupted. Waiting for recovery.');
  },
  onOpen:()=>{if(peer===p&&mode==='connect')startMatch(which);},
  onClose:reason=>{if(peer===p)menu(reason);},
  onMessage:m=>{
   if(peer!==p)return;
   if(mode==='host'&&m.type==='input'&&state&&m.data.epoch===state.epoch&&m.data.round===state.round&&m.data.seq>remoteSeq){
    remoteSeq=m.data.seq;remoteAt=performance.now();remoteQueue.push(m.data);
    if(remoteQueue.length>12)remoteQueue.splice(0,remoteQueue.length-3);
   }
   if(mode==='host'&&m.type==='rematch'&&state?.phase==='finished')resetMatch();
   if(mode==='guest'&&m.type==='state'){
    if(state&&(m.data.epoch<state.epoch||m.data.epoch===state.epoch&&m.data.tick<state.tick))return;
    if(state&&m.data.epoch>state.epoch){resetTracking();input.release();}
    const first=!state;state=m.data;lastSnapshotAt=performance.now();sync.receive(state,lastSnapshotAt);
    if(first)refreshPause();
   }
  }
 });
 peer=p;return p;
}
function connection(which){
 if(!window.RTCPeerConnection){notice('WebRTC is not available in this browser.');return;}
 audio.unlock();mode='connect';signalStage=which==='host'?'host-offer':'guest-answer';
 show('menu',false);show('connect',true);show('signal-action',true);show('outgoing-group',false);show('incoming-group',which==='guest');
 $('incoming').value='';$('outgoing').value='';$('signal-action').disabled=false;
 label('connect-title',which==='host'?'Host duel':'Join duel');
 label('connect-info',which==='host'?'Generate an offer and send it privately to your opponent.':'Paste the offer received from the host, then generate your answer.');
 label('incoming-label','Host offer');label('signal-action',which==='host'?'Generate offer':'Generate answer');
 label('connection-status','AWAITING INPUT');
}
$('host').onclick=()=>connection('host');$('join').onclick=()=>connection('guest');$('back').onclick=()=>menu();
$('training').onclick=()=>{audio.unlock();startMatch('training');};
$('loadout').onchange=e=>{if(input)input.loadout=e.target.value;};
$('quality').onchange=e=>view?.setQuality?.(e.target.value);
$('fov').oninput=e=>{if(view)view.baseFov=Number(e.target.value)*Math.PI/180;label('fov-value',e.target.value+'°');};
$('signal-action').onclick=async()=>{
 const button=$('signal-action');button.disabled=true;const stage=signalStage;let p;
 try{
  label('connection-status','DISCOVERING ICE ROUTES…');
  if(stage==='host-offer'){
   p=createPeer('host');const code=await p.offer();if(peer!==p||mode!=='connect')return;
   $('outgoing').value=code;show('outgoing-group',true);label('outgoing-label','Your offer · send to opponent');
   show('incoming-group',true);label('incoming-label','Opponent answer');label('signal-action','Connect');
   label('connect-info','Send the offer. Paste the answer you receive, then connect.');
   label('connection-status','OFFER READY');signalStage='host-accept';
  }else if(stage==='guest-answer'){
   p=createPeer('guest');const code=await p.answer($('incoming').value);if(peer!==p||mode!=='connect')return;
   $('outgoing').value=code;show('outgoing-group',true);label('outgoing-label','Your answer · send to host');
   show('incoming-group',false);show('signal-action',false);signalStage='guest-wait';
   label('connect-info','Send your answer to the host. The duel starts when they connect.');
   label('connection-status','ANSWER READY / WAITING FOR HOST');
  }else if(stage==='host-accept'){
   p=peer;await p.accept($('incoming').value);if(peer!==p||mode!=='connect')return;
   label('connection-status','NEGOTIATING DIRECT LINK…');signalStage='host-wait';show('signal-action',false);
   linkTimer=setTimeout(()=>{if(mode==='connect'&&peer===p)menu('Direct connection timed out. A restrictive NAT or firewall may require TURN.');},25000);
  }
 }catch(e){
  if(mode==='connect'&&(!p||peer===p)){label('connection-status',e.message||'Connection failed.');if(stage!=='host-accept')clearPeer();}
 }finally{if(mode==='connect')button.disabled=false;}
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
$('sensitivity').oninput=e=>{if(input)input.sensitivity=.0006+Number(e.target.value)*.0004;};
$('sound').onchange=e=>{if(audio)audio.enabled=e.target.checked;};
document.addEventListener('pointerlockchange',()=>refreshPause());
document.addEventListener('pointerlockerror',()=>notice('Mouse capture failed. Use a desktop browser.'));
function updateHud(s,t){
 const p=s.players[role],other=s.players[role==='alpha'?'bravo':'alpha'];
 label('own-score',s.score[role]);label('enemy-score',s.score[other.id]);label('round-no','ROUND '+String(s.round).padStart(2,'0'));
 const seconds=Math.ceil(s.time);label('clock',String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));
 label('network',mode==='training'?'LOCAL / BOT':'P2P / '+(mode==='host'?'HOST':'GUEST')+(rtt===null?'':' · '+rtt+' MS'));
 const w=weaponFor(p);
 label('hp',p.hp);$('health-bar').style.width=p.hp+'%';label('ammo',String(p.ammo).padStart(2,'0'));
 label('mag-cap',' / '+String(w.mag).padStart(2,'0'));label('weapon-name',w.name);
 for(let i=0;i<18;i++){$('ammo-pips').children[i].hidden=i>=w.mag;$('ammo-pips').children[i].classList.toggle('loaded',i<p.ammo);}
 label('reload-status',p.switchLeft>0?'SWAPPING':p.reload>0?'RELOADING '+p.reload.toFixed(1)+'S':p.ammo===0?'EMPTY / R':'READY');
 const signal=p.pulseLeft>0?(p.pulseBearing===null?'NO CONTACT':'CONTACT '+['AHEAD','FRONT RIGHT','RIGHT','REAR RIGHT','BEHIND','REAR LEFT','LEFT','FRONT LEFT'][(Math.round(angle(p.pulseBearing*Math.PI/4-input.yaw)/(Math.PI/4))+8)%8]):p.pulseCooldown>0?'RECHARGE '+Math.ceil(p.pulseCooldown)+'S':'PULSE READY';
 label('pulse-state',signal);$('pulse-fill').style.width=(1-p.pulseCooldown/RULES.pulseCooldown)*100+'%';
 $('pulse-state').classList.toggle('contact',p.pulseLeft>0);show('pulse-warning',t<pulseWarningUntil);
 $('reticle').classList.toggle('ads',input.aim);
 const active=s.time<=48,inside=q=>q.y<1&&Math.hypot(q.x,q.z)<=RELAY.r;
 label('relay-label',!active?'RELAY ONLINE IN '+Math.max(0,Math.ceil(s.time-48))+'S':inside(p)&&inside(other)?'RELAY CONTESTED':inside(p)?'SECURING RELAY':inside(other)?'ENEMY CAPTURING':'RELAY ACTIVE');
 $('own-relay').style.width=(p.relay/5*49)+'%';$('enemy-relay').style.width=(other.relay/5*49)+'%';
 label('announcement',s.phase==='countdown'?(s.phaseLeft===2.5?'WAITING FOR OPERATORS':'READY / '+Math.max(1,Math.ceil(s.phaseLeft))):s.phase==='intermission'?(s.winner===null?'DRAW':s.winner===role?'ROUND SECURED':'ROUND LOST'):'');
 if(p.hp<lastHp)damageUntil=t+.22;lastHp=p.hp;
 $('damage').classList.toggle('flash',t<damageUntil);$('reticle').classList.toggle('hit',t<hitUntil);
}
function alignAim(){
 if(!state)return;
 if(aimRound!==state.round||(state.phase==='countdown'&&aimPhase!=='countdown')){
  input.setAim(state.players[role].yaw);aimRound=state.round;lastHp=100;
  if(mode==='host')remoteQueue=remoteQueue.filter(p=>p.round===state.round);
 }
 aimPhase=state.phase;
}
function fixedTick(dt){
 if(!state||!['host','guest','training'].includes(mode))return;
 alignAim();
 const current={...input.read(),ready:input.locked};
 const now=performance.now();
 if(mode==='guest'){
  sync.input(current,state,packet=>peer?.send('input',packet));
  return;
 }
 if(mode==='host'){
  const next=remoteQueue.shift();
  if(next){remoteInput=next;state.ack=next.seq;}
  if(!started&&input.locked&&remoteInput?.ready&&now-remoteAt<650)started=true;
 }else if(!started&&input.locked)started=true;
 if(started&&(mode!=='training'||input.locked)){
  const b=mode==='training'?botInput(state):now-remoteAt<650&&remoteInput&&remoteInput.round===state.round?remoteInput:idle(state.players.bravo.yaw,state.players.bravo.pitch);
  step(state,{alpha:current,bravo:b},dt);
 }
 if(mode==='host'&&now-sendAt>=48){peer?.send('state',state);sendAt=now;}
}
async function pollStats(){
 const p=peer;if(!p)return;
 try{
  const stats=await p.pc.getStats();
  if(peer!==p)return;
  stats.forEach(v=>{if(v.type==='candidate-pair'&&v.state==='succeeded'&&typeof v.currentRoundTripTime==='number')rtt=Math.round(v.currentRoundTripTime*1000);});
 }catch{}
}
function frame(dt,t){
 if(mode==='menu'||mode==='connect'||!state){
  view.menu(t);if(mode==='guest')refreshPause();return;
 }
 if(t-lastStats>1){lastStats=t;pollStats();}
 const current=input.read();
 for(const e of state.events){
  if(e.id<=lastEvent)continue;lastEvent=e.id;
  if(e.type==='shot'){view.shot(e,role);audio.shot(e.player===role,e.weapon,e.from,state.players[role]);if(e.player===role&&e.target){hitUntil=t+.17;audio.hit(e.headshot);}}
  if(e.type==='pulse'){audio.pulse?.(e.player===role);view.pulse?.(state.players[e.player]);if(e.player!==role)pulseWarningUntil=t+1.8;}
  if(e.type==='round')audio.round(e.winner===role);
 }
 if(state.phase==='finished'&&input.locked)input.release();
 if(state.phase!==lastPhase)refreshPause();
 lastPhase=state.phase;
 const display=mode==='guest'?sync.present(state,performance.now(),dt):state;
 view.match(display,role,current,dt);
 audio.motion?.(display.players[role],current,dt);
 updateHud(state,t);
 if(mode==='guest'&&lastSnapshotAt&&performance.now()-lastSnapshotAt>2000)label('network','P2P / LINK STALLED');
}
try{
 if(!window.BABYLON)throw Error('Arena runtime could not load. Check your internet connection and reload.');
 if(matchMedia('(pointer:coarse)').matches&&window.innerWidth<1100)throw Error('DEAD RELAY requires a desktop browser with a mouse and keyboard.');
 if(!window.BABYLON.Engine.isSupported())throw Error('WebGL is not available. Enable hardware acceleration or use another desktop browser.');
 view=new ArenaView(window.BABYLON,canvas,{blocks:BLOCKS,bounds:BOUNDS,relay:RELAY});
 input=new Input(canvas);audio=new GameAudio();
 for(let i=0;i<18;i++)$('ammo-pips').append(document.createElement('i'));
 clock=new FixedClock(fixedTick,RULES.tick);clock.start();
 show('boot',false);menu();view.start(frame);
 window.addEventListener('pagehide',()=>{clock.stop();clearPeer();input.dispose();view.dispose();},{once:true});
}catch(e){label('boot-detail',e.message);console.error(e);}
