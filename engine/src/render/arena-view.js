import {makeMaterials} from './materials.js';
import {buildModels} from './models.js';
import {loadRelay} from './asset-loader.js';
// Babylon is injected by the browser entry. This layer consumes geometry and snapshots only.
export class ArenaView{
 constructor(B,canvas,arena){
  this.B=B;this.canvas=canvas;this.arena=arena;
  this.engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:false});
  this.engine.setHardwareScalingLevel(Math.max(1,window.devicePixelRatio/1.5));
  const scene=this.scene=new B.Scene(this.engine);
  scene.clearColor=new B.Color4(.11,.18,.23,1);
  scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.012;scene.fogColor=new B.Color3(.20,.31,.36);
  this.camera=new B.FreeCamera('operator',new B.Vector3(-18,8,-11),scene);
  this.camera.minZ=.025;this.camera.maxZ=120;this.baseFov=1.16;this.camera.fov=this.baseFov;this.camera.inputs.clear();
  const ambient=new B.HemisphericLight('sky',new B.Vector3(.2,1,-.3),scene);
  ambient.intensity=.82;ambient.diffuse=new B.Color3(.56,.76,1);ambient.groundColor=new B.Color3(.26,.22,.15);
  const sun=new B.DirectionalLight('sun',new B.Vector3(-.5,-1,.38),scene);
  sun.position=new B.Vector3(18,30,-15);sun.intensity=2.2;sun.diffuse=new B.Color3(.94,.80,.62);
  this.shadow=new B.ShadowGenerator(1024,sun);this.sun=sun;this.shadow.usePercentageCloserFiltering=true;this.shadow.bias=.003;this.shadow.normalBias=.065;
  this.materials=makeMaterials(B,scene);
  this.floor();
  for(const [i,b] of arena.blocks.entries())this.block(b,i);
  this.details();this.signage();this.makeRelay();this.landmarks();this.serviceHalls();this.sky();
  this.batchStatic();
  this.actors={};this.traces=[];this.particles=[];this.recoil=0;this.flash=0;this.impactPool=[];this.casingPool=[];
  this.models=buildModels(B,scene,this.materials);
  this.weapons=Object.fromEntries(['carbine','breaker','pistol'].map(type=>[type,this.models.viewWeapon(type,this.camera)]));
  this.weaponType='carbine';this.ads=0;this.sway=0;this.pipeline=null;
  this.quality('medium');
  this.muzzleLight=new B.PointLight('local flash',new B.Vector3(0,0,0),scene);this.muzzleLight.range=3;this.muzzleLight.intensity=0;this.muzzleLight.diffuse=new B.Color3(1,.60,.25);
  this.resize=()=>this.engine.resize();window.addEventListener('resize',this.resize);
 }
 async loadArt(){
  try{const asset=await loadRelay(this.B,this.scene,new URL('./assets/relay.gltf',import.meta.url));this.relayAsset=asset;this.relayFallback.setEnabled(false);this.scene.metadata={...this.scene.metadata,relayAsset:'gltf'};}
  catch(e){console.warn('Relay art fallback:',e.message);this.scene.metadata={...this.scene.metadata,relayAsset:'fallback'};}
 }
 color(hex){return this.B.Color3.FromHexString(hex);}
 box(name,x,y,z,w,h,d,mat,shadow=true,parent=null){
  const B=this.B,m=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},this.scene);
  if(parent)m.parent=parent;
  m.position.set(x,y,z);m.material=this.materials[mat];m.receiveShadows=true;
  if(shadow&&!parent){m.metadata={caster:true};this.shadow.addShadowCaster(m);}
  return m;
 }
 cylinder(name,x,y,z,r,h,mat,parent=null){
  const B=this.B,m=B.MeshBuilder.CreateCylinder(name,{diameter:r*2,height:h,tessellation:12},this.scene);
  if(parent)m.parent=parent;m.position.set(x,y,z);m.material=this.materials[mat];m.receiveShadows=true;
  if(!parent){m.metadata={caster:true};this.shadow.addShadowCaster(m);}return m;
 }
 floor(){
  const B=this.B,ground=B.MeshBuilder.CreateGround('yard',{width:44,height:34},this.scene);
  ground.material=this.materials.floor;ground.receiveShadows=true;
  // Rail lines, drainage and painted service lanes establish scale.
  for(const z of [-14.5,14.5])for(let i=-20;i<=20;i+=2.8)this.box('lane-dash',i,.012,z,1.35,.025,.11,'paint',false);
  for(const x of [-19.5,19.5])for(const z of [-5,5])this.box('spawn-mark',x,.014,z,2,.028,.13,'paint',false);
  for(const z of [-6.6,6.6]){
   this.box('embedded rail',0,.013,z,43,.026,.11,'dark',false);
   for(let x=-20;x<=20;x+=2.4)this.box('rail joint',x,.018,z,.28,.035,.32,'trim',false);
  }
  for(const x of [-20,20])for(let z=-15;z<=15;z+=2.5){
   this.box('drain plate',x,.017,z,.72,.034,.64,'dark',false);
   for(let i=0;i<4;i++)this.box('drain grate',x-.24+i*.16,.038,z,.055,.025,.58,'steel',false);
  }
 }
 block(b,i){
  const {x,z,w,d,h,kind}=b;
  if(kind==='overhead')return; // represented by the service-hall mesh
  const material=kind==='wall'?'concrete':kind==='crate'?'rust':kind==='barrier'?'concrete':kind==='platform'?'dark':kind==='bulkhead'?'dark':'steel';
  this.box('cover-'+i,x,h/2,z,w,h,d,material);
  if(kind==='bulkhead'){
   for(const zSide of [-1,1]){
    const face=z+zSide*(d/2+.014);
    this.box('bulkhead inset',x,h*.5,face,w*.91,h*.80,.045,'steel',false);
    for(const xx of [-.42,.42])this.box('door frame',x+w*xx,h*.5,face,.12,h*.96,.065,'trim',false);
    this.box('header light',x,h*.88,face,w*.55,.08,.08,'cold',false);
    this.box('service stripe',x,h*.25,face,w*.80,.09,.055,'paint',false);
   }
   return;
  }
  if(kind==='platform'){
   this.box('platform deck',x,h-.035,z,w,.07,d,'trim',false);
   for(let n=0;n<Math.floor(w/.32);n++)this.box('tread',x-w/2+.18+n*.32,h+.008,z,.05,.016,d*.86,'dark',false);
   for(const side of [-1,1])this.box('platform caution',x,h-.12,z+side*d/2,w,.15,.035,'paint',false);
   return;
  }
  if(kind==='wall'){
   this.box('wall-plinth',x,.38,z,w+.035,.76,d+.035,'dark',false);
   this.box('wall-cap',x,h-.14,z,w+.06,.28,d+.06,'trim',false);
   if(w>d)for(let k=-20;k<=20;k+=4){this.box('concrete seam',k,3.8,z+(z>0?-1:1)*.52,.045,5.3,.035,'dark',false);this.box('wall panel',k,1.6,z+(z>0?-1:1)*.53,3.4,.15,.04,'trim',false);}
   return;
  }
  this.box('cover-base',x,.12,z,w+.035,.24,d+.035,'black',false);
  this.box('cover-cap',x,h-.09,z,w+.035,.18,d+.035,'trim',false);
  if(kind==='transformer'){
   for(const sign of [-1,1]){
    for(const xx of [-.38,.38]){this.box('vertical frame',x+w*xx,h*.49,z+sign*(d/2+.035),.13,h*.87,.07,'trim',false);}
    for(let n=0;n<6;n++)this.box('cooling-fin',x-w*.36+n*w*.144,h*.48,z+sign*(d/2+.011),w*.065,h*.52,.025,'dark',false);
    this.box('plate',x,h*.82,z+sign*(d/2+.022),w*.47,.28,.035,'rust',false);
    this.box('pilot-light',x+w*.15,h*.82,z+sign*(d/2+.045),.13,.12,.045,'amber',false);
   }
   for(const sx of [-.25,.25])for(const sz of [-.24,.24]){
    this.cylinder('insulator',x+w*sx,h+.16,z+d*sz,.16,.32,'rust');
    this.cylinder('insulator-cap',x+w*sx,h+.33,z+d*sz,.13,.06,'trim');
   }
  }else if(kind==='crate'){
   for(const sign of [-1,1]){for(const sx of [-.35,-.12,.12,.35])this.box('crate-rib',x+w*sx,h*.48,z+sign*(d/2+.018),.095,h*.78,.036,'dark',false);for(const sy of [.2,.78])this.box('crate brace',x,h*sy,z+sign*(d/2+.035),w*.94,.10,.045,'trim',false);}
  }else{
   this.box('hazard-band',x,h*.8,z+d/2+.018,w*.76,.13,.036,'paint',false);
   this.box('hazard-band',x,h*.8,z-d/2-.018,w*.76,.13,.036,'paint',false);
  }
 }
 details(){
  // High wall trusses, cable conduits and distant antenna silhouettes.
  for(const z of [-16.85,16.85]){
   for(let x=-20;x<=20;x+=5){
    this.box('wall-pillar',x,3.55,z,.24,7.1,.20,'dark',false);
    this.box('lamp',x,5.7,z,.82,.16,.15,'amber',false);
   }
   this.box('wall-bus',0,4.7,z,43,.13,.16,'rust',false);
   this.box('roof-beam',0,7.3,z,44,.3,.45,'steel');
  }
  for(const x of [-21.82,21.82]){
   for(let z=-14;z<=14;z+=7)this.box('wall-pillar',x,3.55,z,.2,7.1,.3,'dark',false);
   this.box('wall-bus',x,4.7,0,.16,.13,33,'rust',false);
  }
  for(const x of [-18,18]){
   this.box('mast',x,10,19,.3,20,.3,'dark',false);
   for(const y of [10,14,18])this.box('antenna',x,y,19,4,.09,.13,'dark',false);
  }
  for(const x of [-11,11]){
   this.box('overhead',x,8.2,0,.3,.4,34,'steel',false);
   for(const z of [-10,0,10])this.box('overhead-lamp',x,8,z,.85,.1,1.4,'amber',false);
  }
 }
 signage(){
  const B=this.B;
  const sign=(text,sub,x,z,rotation)=>{
   const tex=new B.DynamicTexture('station-sign-'+text,{width:512,height:160},this.scene,false);
   const c=tex.getContext();c.fillStyle='#28372f';c.fillRect(0,0,512,160);
   c.strokeStyle='#a5a58e';c.lineWidth=4;c.strokeRect(4,4,504,152);
   c.fillStyle='#d9ab57';c.fillRect(18,18,8,124);c.fillStyle='#dedbc5';c.font='bold 62px Arial';c.fillText(text,42,82);
   c.font='24px monospace';c.fillStyle='#b9bca6';c.fillText(sub,45,124);tex.update();
   const mat=new B.StandardMaterial('sign-material-'+text,this.scene);mat.diffuseTexture=tex;mat.emissiveColor=new B.Color3(.16,.18,.13);mat.specularColor=B.Color3.Black();
   const mesh=B.MeshBuilder.CreatePlane('station sign',{width:4.6,height:1.44},this.scene);mesh.position.set(x,4.0,z);mesh.rotation.y=rotation;mesh.material=mat;
  };
  sign('STATION 09','TRANSMISSION / YARD',0,16.79,0);
  sign('STATION 09','TRANSMISSION / YARD',0,-16.79,Math.PI);
  sign('SECTOR A','MAINTENANCE ACCESS',-13,16.79,0);
  sign('SECTOR B','MAINTENANCE ACCESS',13,-16.79,Math.PI);
 }
 makeRelay(){
  const B=this.B,r=this.arena.relay.r;
  const ring=(name,radius,y,thick,mat)=>{
   const m=B.MeshBuilder.CreateTorus(name,{diameter:radius*2,thickness:thick,tessellation:64},this.scene);
   m.position.y=y;m.material=this.materials[mat];return m;
  };
  this.ring=ring('relay perimeter',r,.035,.055,'relay');
  ring('relay inner',r-.28,.027,.035,'trim');
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   const m=this.box('relay tick',Math.sin(a)*(r-.12),.027,Math.cos(a)*(r-.12),.14,.035,.39,'paint',false);m.rotation.y=a;
  }
  const disk=B.MeshBuilder.CreateDisc('relay seal',{radius:.78,tessellation:48},this.scene);
  disk.rotation.x=Math.PI/2;disk.position.y=.018;disk.material=this.materials.dark;
  for(const x of [-.3,0,.3])this.box('relay symbol',x,.035,0,.09,.025,.65,'amber',false);
 }
 landmarks(){
  const B=this.B;
  // Peripheral silhouettes and roof truss sit above gameplay collision height.
  for(const z of [-21,21])for(let x=-25;x<=25;x+=10){
   const h=7+(Math.abs(x)%7);
   this.box('distant factory',x,h/2,z,7,h,4,'dark',false);
   this.box('roof cap',x,h,z,7.3,.18,4.2,'steel',false);
   for(let k=0;k<3;k++)this.box('factory window',x-2+k*2,h-1.6,z+(z>0?-2.02:2.02),.7,1.1,.035,'amber',false);
  }
  for(const z of [-10.5,10.5]){
   this.box('cross gantry',0,8.7,z,43,.36,.48,'steel',false);
   for(let x=-19;x<=19;x+=3.8){
    const beam=this.box('truss diagonal',x,8.05,z,2.1,.13,.15,'trim',false);beam.rotation.z=(Math.round(x/3.8)%2?1:-1)*.6;
   }
  }
  for(const sign of [-1,1]){
   const lamp=new B.PointLight('service-light',new B.Vector3(sign*9,4.8,sign*10),this.scene);
   lamp.diffuse=new B.Color3(1,.66,.30);lamp.intensity=17;lamp.range=12;
  }
  // Suspended transmission assembly, above all reachable player positions.
  this.relayFallback=new B.TransformNode('relay-fallback',this.scene);
  const ring=B.MeshBuilder.CreateTorus('suspended antenna',{diameter:5.0,thickness:.15,tessellation:48},this.scene);ring.parent=this.relayFallback;ring.position.y=5.8;ring.material=this.materials.steel;
  const ring2=B.MeshBuilder.CreateTorus('signal corona',{diameter:4.7,thickness:.065,tessellation:48},this.scene);ring2.parent=this.relayFallback;ring2.position.y=5.73;ring2.material=this.materials.relay;
  for(const x of [-2.4,2.4]){this.box('suspension rod',x,7.2,0,.10,2.65,.10,'trim',false);this.box('bus strut',x,8.5,0,.25,.23,13.2,'steel',false);}
  for(const z of [-2.4,2.4])this.box('receiver module',0,5.75,z,.6,.35,.42,'amber',false,this.relayFallback);
  this.relayLight=new B.PointLight('relay light',new B.Vector3(0,1.2,0),this.scene);
  this.relayLight.diffuse=new B.Color3(1,.66,.24);this.relayLight.range=8;this.relayLight.intensity=0;
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,r=this.arena.relay.r;
   const q=this.box('signal edge',Math.sin(a)*r,.065,Math.cos(a)*r,.25,.13,.13,'relay',false);q.rotation.y=a;
  }
 }
 serviceHalls(){
  // All low structural parts are represented by collision boxes in arena.js.
  const B=this.B;
  for(const sign of [-1,1]){
   const x=sign*9,z=sign*14;
   this.box('service hall roof',x,5.0,z,9.2,.25,4.7,'dark');
   this.box('service hall lip',x,4.83,z-sign*2.35,9.2,.18,.18,'trim',false);
   for(let k=0;k<8;k++){
    const dx=-3.9+k*1.1;
    this.box('ceiling rib',x+dx,4.78,z,.12,.19,4.6,'steel',false);
    this.box('ceiling strip',x+dx,4.65,z-sign*.8,.055,.06,2.2,'cold',false);
   }
   for(const q of [-1,1]){
    this.box('gantry conduit',x+q*4.45,4.61,z,.12,.12,4.6,'rust',false);
    this.box('hall header',x+q*3.1,4.75,z-sign*2.39,1.3,.16,.08,'amber',false);
   }
   const light=new B.PointLight('hall fluorescent',new B.Vector3(x,4.4,z-sign*.8),this.scene);
   light.diffuse=new B.Color3(.48,.78,1);light.range=9;light.intensity=13;
   // Painted lane boundaries and an inset cable raceway at floor height.
   for(const dx of [-3.6,3.6])this.box('service lane',x+dx,.015,z,.08,.028,5.2,'paint',false);
   this.box('maintenance strip',x,.025,z-sign*2.85,8.5,.05,.22,'dark',false);
   for(let k=0;k<18;k++)this.box('strip inset',x-4+k*.45,.052,z-sign*2.85,.19,.012,.16,'trim',false);
  }
  // Strong silhouette against the sky, with upper machinery beyond the arena wall.
  for(const sign of [-1,1]){
   const x=sign*18,z=sign*20;
   const stack=this.cylinder('exhaust stack',x,9,z,.72,18,'dark');
   this.cylinder('exhaust cap',x,18,z,.88,.36,'trim');
   for(const y of [6,11,15])this.cylinder('stack band',x,y,z,.77,.16,'steel');
   const lamp=this.cylinder('warning beacon',x,18.3,z,.18,.25,'amber');
  }
 }
 sky(){
  const B=this.B,tex=new B.DynamicTexture('overcast sky',{width:1024,height:512},this.scene,true),c=tex.getContext();
  const grad=c.createLinearGradient(0,0,0,512);grad.addColorStop(0,'#142433');grad.addColorStop(.42,'#365460');grad.addColorStop(.68,'#819894');grad.addColorStop(1,'#63746d');
  c.fillStyle=grad;c.fillRect(0,0,1024,512);
  for(let i=0;i<22;i++){
   const x=210+(i*173)%604,y=80+(i*29)%200,r=80+(i*31)%120;
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(215,218,191,.13)');g.addColorStop(1,'rgba(215,218,191,0)');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  tex.update();const mat=new B.StandardMaterial('sky material',this.scene);mat.emissiveTexture=tex;mat.disableLighting=true;mat.backFaceCulling=false;mat.fogEnabled=false;
  const dome=B.MeshBuilder.CreateSphere('sky dome',{diameter:190,segments:24,sideOrientation:B.Mesh.BACKSIDE},this.scene);dome.material=mat;dome.isPickable=false;dome.applyFog=false;dome.infiniteDistance=true;
 }
 batchStatic(){
  const groups=new Map();
  for(const mesh of this.scene.meshes){
   if(mesh.parent||!mesh.material||mesh.name==='yard'||mesh.name==='sky dome')continue;
   const key=mesh.material.uniqueId+'-'+Boolean(mesh.metadata?.caster);
   if(!groups.has(key))groups.set(key,[]);groups.get(key).push(mesh);
  }
  for(const meshes of groups.values()){
   if(meshes.length<2)continue;
   const caster=!!meshes[0].metadata?.caster;
   for(const m of meshes)if(caster)this.shadow.removeShadowCaster(m);
   const merged=this.B.Mesh.MergeMeshes(meshes,true,true,undefined,false,false);
   if(merged){merged.receiveShadows=true;if(caster)this.shadow.addShadowCaster(merged);merged.freezeWorldMatrix();}
  }
 }
 quality(level){
  const B=this.B;
  this.engine.setHardwareScalingLevel(level==='low'?2:level==='high'?Math.max(1,window.devicePixelRatio/1.8):Math.max(1.15,window.devicePixelRatio/1.4));
  this.sun.shadowEnabled=level!=='low';
  if(level==='high'&&!this.pipeline){
   this.pipeline=new B.DefaultRenderingPipeline('film',true,this.scene,[this.camera]);
   this.pipeline.fxaaEnabled=true;this.pipeline.bloomEnabled=true;this.pipeline.bloomThreshold=.85;this.pipeline.bloomWeight=.15;this.pipeline.bloomKernel=32;
  }else if(level!=='high'&&this.pipeline){this.pipeline.dispose();this.pipeline=null;}
 }
 makeActor(id){
  const a=this.models.actor(id);
  for(const mesh of a.root.getChildMeshes())this.shadow.addShadowCaster(mesh);
  return this.actors[id]=a;
 }
 shot(e,local){
  const B=this.B;
  const line=B.MeshBuilder.CreateLines('trace',{points:[B.Vector3.FromArray(e.from),B.Vector3.FromArray(e.to)]},this.scene);
  line.color=this.color(e.player===local?'#eec78a':'#d4825c');line.alpha=.75;
  this.traces.push({line,ttl:.065});
  const impact=B.MeshBuilder.CreateSphere('impact',{diameter:.075,segments:5},this.scene);impact.position.copyFromFloats(...e.to);impact.material=this.materials.flash;
  this.traces.push({line:impact,ttl:.13});
  for(let i=0;i<5;i++){
   const spark=B.MeshBuilder.CreateBox('impact spark',{size:.025},this.scene);spark.material=this.materials.flash;spark.position.copyFromFloats(...e.to);
   const vx=(Math.random()-.5)*3,vy=.7+Math.random()*2,vz=(Math.random()-.5)*3;
   this.particles.push({mesh:spark,v:new B.Vector3(vx,vy,vz),ttl:.18+Math.random()*.15});
  }
  if(e.player===local){this.recoil=1;this.flash=.055;const c=B.MeshBuilder.CreateCylinder('ejected casing',{diameter:.028,height:.075,tessellation:8},this.scene);c.material=this.materials.brass;c.position.copyFromFloats(...e.from);c.position.addInPlace(this.camera.getDirection(B.Axis.X).scale(.22));c.position.y-=.16;const v=this.camera.getDirection(B.Axis.X).scale(2.1);v.y=1.5;this.particles.push({mesh:c,v,ttl:.7});}
 }
 menu(t){
  for(const w of Object.values(this.weapons))w.root.setEnabled(false);
  for(const a of Object.values(this.actors))a.root.setEnabled(false);
  this.muzzleLight.intensity=0;this.camera.fov=this.baseFov;
  this.camera.position.set(-17+Math.sin(t*.14)*1.8,7.3,-11+Math.cos(t*.11)*1.8);
  this.camera.setTarget(new this.B.Vector3(2,3.3,1));
  this.materials.relay.emissiveColor=this.color('#835422').scale(.75+.25*Math.sin(t*2));
  this.relayLight.intensity=3;
 }
 match(s,id,aim,dt){
  const p=s.players[id];if(!p)return;
  const v=Math.hypot(p.vx||0,p.vz||0),moving=v>.2;
  this.ads+=(Number(!!aim.aim)-this.ads)*Math.min(1,dt*12);
  this.sway+=dt*(2+v*1.6);
  const bob=moving?Math.sin(this.sway*2)*.012*(1-this.ads*.8):Math.sin(this.sway)*.003;
  this.camera.position.set(p.x,(p.y||0)+1.65-(p.crouch||0)*.56,p.z);
  this.camera.rotation.set(-aim.pitch-(p.recoil||0),aim.yaw,(p.slide||0)*.10);
  this.camera.fov=this.baseFov*(1-this.ads*.25);
  this.weaponType=p.weapon||'carbine';
  const w=this.weapons[this.weaponType];
  for(const [key,model] of Object.entries(this.weapons))model.root.setEnabled(key===this.weaponType&&p.hp>0);
  this.recoil=Math.max(0,this.recoil-dt*7);this.flash=Math.max(0,this.flash-dt);
  const reload=p.reload>0?Math.sin(Math.min(1,p.reload/1.9)*Math.PI):0;
  w.root.position.set(.26*(1-this.ads)+bob,-.27+.105*this.ads+bob-reload*.18,.79-this.recoil*.09);
  w.root.rotation.x=-this.recoil*.13-reload*.32+(p.slide||0)*.10;w.root.rotation.z=reload*.14+(p.slide||0)*.25;
  this.muzzleLight.position.copyFrom(this.camera.position.add(this.camera.getDirection(this.B.Axis.Z).scale(.7)));this.muzzleLight.intensity=this.flash>0?16:0;
  w.left.position.y=-reload*.15;w.left.position.z=-reload*.11;if(w.mag)w.mag.position.y=w.magY-reload*.21;w.flash.setEnabled(this.flash>0);
  for(const [pid,a] of Object.entries(s.players)){
   if(pid===id)continue;
   const model=this.actors[pid]||this.makeActor(pid);
   model.root.setEnabled(a.hp>0);model.root.position.set(a.x,a.y||0,a.z);model.root.rotation.y=a.yaw;
   model.root.scaling.y=1-(a.crouch||0)*.29;model.chest.rotation.z=(a.slide||0)*.20;
   const swing=Math.sin(s.tick*.19)*Math.min(1,Math.hypot(a.vx||0,a.vz||0)/4)*.50;
   model.legs[0].rotation.x=swing;model.legs[1].rotation.x=-swing;model.chest.rotation.x=-a.pitch*.28;model.head.rotation.x=-a.pitch*.48;
   for(const [key,g] of Object.entries(model.guns))g.setEnabled(key===a.weapon);
  }
  const active=s.time<=48&&s.phase==='live';
  this.materials.relay.emissiveColor=this.color(active?'#e4ad43':'#5c421f').scale(active?1+.18*Math.sin(s.tick*.1):.7);
  this.relayLight.intensity=active?8+Math.sin(s.tick*.12)*2:1;
  if(this.relayAsset){const material=this.relayAsset.materials.find(m=>m.name.endsWith('-signal'));if(material)material.emissiveColor=this.color(active?'#e7aa3d':'#4a3622');}
 }
 start(frame){
  this.engine.runRenderLoop(()=>{
   const dt=Math.min(.1,this.engine.getDeltaTime()/1000);
   frame(dt,performance.now()/1000);
   this.traces=this.traces.filter(t=>{t.ttl-=dt;if(t.ttl<=0){t.line.dispose();return false;}return true;});
   this.particles=this.particles.filter(p=>{p.ttl-=dt;if(p.ttl<=0){p.mesh.dispose();return false;}p.v.y-=9*dt;p.mesh.position.addInPlace(p.v.scale(dt));p.mesh.rotation.x+=dt*8;p.mesh.rotation.z+=dt*5;return true;});
   while(this.particles.length>80)this.particles.shift().mesh.dispose();
   this.scene.render();
  });
 }
 dispose(){
  window.removeEventListener('resize',this.resize);this.engine.stopRenderLoop();this.scene.dispose();this.engine.dispose();
 }
}
